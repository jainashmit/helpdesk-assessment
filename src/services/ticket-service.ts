import {
  Prisma,
  TicketPriority,
  TicketStatus,
  UserRole,
  type User,
} from "@prisma/client";
import type { z } from "zod";

import {
  createTicket,
  createTicketActivity,
  findLatestTicketNumber,
  findTicketById,
  findTicketByIdInTransaction,
  findTickets,
  runInTransaction,
  ticketRelations,
  updateTicketById,
} from "@/data/ticket-repository";
import { findCategoryById } from "@/data/category-repository";
import { findUserById } from "@/data/user-repository";
import { canAssignTickets, canEditTicket, canViewTicket, ticketVisibilityWhere } from "@/lib/permissions";
import { conflictError, forbiddenError, notFoundError, validationError } from "@/lib/errors";
import { overdueTicketWhere, isTicketOverdue } from "@/lib/overdue";
import { canPerformStatusTransition, getStatusTransition } from "@/lib/workflow";
import {
  assignTicketSchema,
  createTicketSchema,
  escalationSchema,
  statusTransitionSchema,
  ticketListQuerySchema,
  updateTicketSchema,
} from "@/lib/validation";

type CreateTicketInput = z.infer<typeof createTicketSchema>;
type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
type AssignTicketInput = z.infer<typeof assignTicketSchema>;
type TicketListQuery = z.infer<typeof ticketListQuerySchema>;
type StatusTransitionInput = z.infer<typeof statusTransitionSchema>;
type EscalationInput = z.infer<typeof escalationSchema>;

const dueDateHours: Record<TicketPriority, number> = {
  [TicketPriority.CRITICAL]: 4,
  [TicketPriority.HIGH]: 24,
  [TicketPriority.MEDIUM]: 72,
  [TicketPriority.LOW]: 168,
};

function nextTicketNumber(latestTicketNumber: string | null) {
  const latestNumber = latestTicketNumber?.match(/^HD-(\d+)$/)?.[1];
  const nextNumber = latestNumber ? Number.parseInt(latestNumber, 10) + 1 : 1;
  return `HD-${String(nextNumber).padStart(4, "0")}`;
}

function decorateTicket<T extends { dueDate: Date; status: TicketStatus }>(ticket: T) {
  return { ...ticket, isOverdue: isTicketOverdue(ticket) };
}

async function requireActiveCategory(categoryId: string) {
  const category = await findCategoryById(categoryId);

  if (!category) {
    throw notFoundError("Category not found.");
  }

  if (!category.isActive) {
    throw conflictError("The selected category is inactive.");
  }

  return category;
}

export async function createTicketService(user: User, input: CreateTicketInput) {
  await requireActiveCategory(input.categoryId);

  const dueDate = new Date(Date.now() + dueDateHours[input.priority as TicketPriority] * 60 * 60 * 1000);
  const ticketId = await runInTransaction(async (transaction) => {
    const ticketNumber = nextTicketNumber(await findLatestTicketNumber(transaction));
    const ticket = await createTicket(transaction, {
      ticketNumber,
      title: input.title,
      description: input.description,
      categoryId: input.categoryId,
      priority: input.priority as TicketPriority,
      status: TicketStatus.NEW,
      createdById: user.id,
      dueDate,
    });

    await createTicketActivity(transaction, {
      ticketId: ticket.id,
      actorId: user.id,
      action: "CREATED",
      toStatus: TicketStatus.NEW,
      comment: "Ticket created.",
    });

    return ticket.id;
  });

  const ticket = await findTicketById(ticketId);
  return ticket ? decorateTicket(ticket) : ticket;
}

export async function listTicketsService(user: User, query: TicketListQuery) {
  const filters: Prisma.TicketWhereInput[] = [ticketVisibilityWhere(user)];

  if (query.search) {
    filters.push({
      OR: [
        { ticketNumber: { contains: query.search, mode: "insensitive" } },
        { title: { contains: query.search, mode: "insensitive" } },
      ],
    });
  }
  if (query.status) filters.push({ status: query.status as TicketStatus });
  if (query.priority) filters.push({ priority: query.priority as TicketPriority });
  if (query.categoryId) filters.push({ categoryId: query.categoryId });
  if (query.assignedToId === "unassigned") {
    filters.push({ assignedToId: null });
  } else if (query.assignedToId) {
    filters.push({ assignedToId: query.assignedToId });
  }
  if (query.overdue) filters.push(overdueTicketWhere());

  const where: Prisma.TicketWhereInput = filters.length === 1 ? filters[0] : { AND: filters };
  const sortBy = query.sort ?? query.sortBy ?? "createdAt";
  const sortField: Record<NonNullable<TicketListQuery["sortBy"]>, keyof Prisma.TicketOrderByWithRelationInput> = {
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    priority: "priority",
    dueDate: "dueDate",
    status: "status",
  };
  const orderBy = {
    [sortField[sortBy]]: query.sortDir,
  } as Prisma.TicketOrderByWithRelationInput;
  const skip = (query.page - 1) * query.pageSize;
  const { data, total } = await findTickets({ where, orderBy, skip, take: query.pageSize });

  return {
    data: data.map(decorateTicket),
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.ceil(total / query.pageSize),
  };
}

export async function getTicketService(user: User, id: string) {
  const ticket = await findTicketById(id);

  if (!ticket || !canViewTicket(user, ticket)) {
    throw notFoundError("Ticket not found.");
  }

  return decorateTicket(ticket);
}

export async function updateTicketService(user: User, id: string, input: UpdateTicketInput) {
  const ticket = await findTicketById(id);

  if (!ticket || !canViewTicket(user, ticket)) {
    throw notFoundError("Ticket not found.");
  }
  if (!canEditTicket(user, ticket)) {
    throw forbiddenError("You cannot edit this ticket in its current state.");
  }

  if (input.categoryId) {
    await requireActiveCategory(input.categoryId);
  }

  const data: Prisma.TicketUncheckedUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.categoryId !== undefined) data.categoryId = input.categoryId;
  if (input.priority !== undefined) data.priority = input.priority as TicketPriority;

  const updated = await updateTicketById(id, data);
  return decorateTicket(updated);
}

export async function assignTicketService(user: User, id: string, input: AssignTicketInput) {
  if (!canAssignTickets(user)) {
    throw forbiddenError("Only managers and administrators can assign tickets.");
  }

  const ticket = await findTicketById(id);
  if (!ticket) {
    throw notFoundError("Ticket not found.");
  }

  const assignee = input.assigneeId ? await findUserById(input.assigneeId) : null;
  if (input.assigneeId && (!assignee || !assignee.isActive || assignee.role !== UserRole.AGENT)) {
    throw conflictError("The assignee must be an active AGENT.");
  }

  const previousAssignee = ticket.assignedTo;
  const nextAssignee = assignee;
  const action = input.assigneeId ? "ASSIGNED" : "UNASSIGNED";
  const comment = [
    `Previous assignee: ${previousAssignee?.name ?? "Unassigned"} (${previousAssignee?.id ?? "none"}).`,
    `New assignee: ${nextAssignee?.name ?? "Unassigned"} (${nextAssignee?.id ?? "none"}).`,
  ].join(" ");

  await runInTransaction(async (transaction) => {
    await transaction.ticket.update({
      where: { id },
      data: { assignedToId: input.assigneeId },
    });
    await createTicketActivity(transaction, {
      ticketId: id,
      actorId: user.id,
      action,
      comment,
    });
  });

  const updated = await findTicketById(id);
  return updated ? decorateTicket(updated) : updated;
}

export async function transitionTicketService(user: User, id: string, input: StatusTransitionInput) {
  const ticket = await findTicketById(id);

  if (!ticket || !canViewTicket(user, ticket)) {
    throw notFoundError("Ticket not found.");
  }

  const toStatus = input.toStatus as TicketStatus;
  const transition = getStatusTransition(ticket.status, toStatus);
  if (!transition) {
    throw conflictError(`The ticket cannot move from ${ticket.status} to ${toStatus}.`);
  }

  const allowed = canPerformStatusTransition(transition, {
    role: user.role,
    isTicketCreator: ticket.createdById === user.id,
    isAssignedAgent: ticket.assignedToId === user.id,
  });
  if (!allowed) {
    throw forbiddenError("Your role or ticket assignment does not allow this status change.");
  }

  if (transition.requiresResolutionSummary && !input.resolutionSummary) {
    throw validationError({
      issues: [{ code: "required", message: "Resolution summary is required to resolve a ticket.", path: ["resolutionSummary"] }],
    });
  }
  if (transition.requiresComment && !input.comment) {
    throw validationError({
      issues: [{ code: "required", message: "A comment is required to reopen a ticket.", path: ["comment"] }],
    });
  }

  await runInTransaction(async (transaction) => {
    const current = await findTicketByIdInTransaction(transaction, id);
    if (!current || current.updatedAt.getTime() !== ticket.updatedAt.getTime()) {
      throw conflictError("The ticket changed while you were updating it. Please try again.");
    }

    const data: Prisma.TicketUncheckedUpdateInput = { status: toStatus };
    if (toStatus === TicketStatus.RESOLVED) {
      data.resolutionSummary = input.resolutionSummary;
      data.resolvedAt = new Date();
    }
    if (ticket.status === TicketStatus.RESOLVED && toStatus === TicketStatus.OPEN) {
      data.resolvedAt = null;
    }

    await transaction.ticket.update({ where: { id }, data });
    await createTicketActivity(transaction, {
      ticketId: id,
      actorId: user.id,
      action: "STATUS_CHANGED",
      fromStatus: ticket.status,
      toStatus,
      comment: input.comment ?? input.resolutionSummary ?? null,
    });
  });

  const updated = await findTicketById(id);
  return updated ? decorateTicket(updated) : updated;
}

export async function takeTicketService(user: User, id: string) {
  if (user.role !== UserRole.AGENT) {
    throw forbiddenError("Only agents can take ownership of a ticket.");
  }

  const ticket = await findTicketById(id);
  if (!ticket || !canViewTicket(user, ticket)) {
    throw notFoundError("Ticket not found.");
  }
  if (ticket.assignedToId) {
    throw conflictError("This ticket is already assigned to an agent.");
  }
  if (ticket.status === TicketStatus.RESOLVED || ticket.status === TicketStatus.CLOSED) {
    throw conflictError("Resolved or closed tickets cannot be taken.");
  }

  const nextStatus = ticket.status === TicketStatus.NEW ? TicketStatus.OPEN : ticket.status;
  await runInTransaction(async (transaction) => {
    const current = await findTicketByIdInTransaction(transaction, id);
    if (!current || current.assignedToId) {
      throw conflictError("This ticket was already assigned. Please refresh and try again.");
    }
    await transaction.ticket.update({
      where: { id },
      data: { assignedToId: user.id, status: nextStatus },
    });
    await createTicketActivity(transaction, {
      ticketId: id,
      actorId: user.id,
      action: "TAKEN",
      fromStatus: ticket.status,
      toStatus: nextStatus === ticket.status ? null : nextStatus,
      comment: "Ticket taken by the assigned agent.",
    });
  });

  const updated = await findTicketById(id);
  return updated ? decorateTicket(updated) : updated;
}

export async function escalateTicketService(user: User, id: string, input: EscalationInput) {
  const escalationRoles: UserRole[] = [UserRole.AGENT, UserRole.MANAGER, UserRole.ADMIN];
  const managementRoles: UserRole[] = [UserRole.MANAGER, UserRole.ADMIN];
  if (!escalationRoles.includes(user.role)) {
    throw forbiddenError("Only agents, managers, and administrators can escalate tickets.");
  }

  const ticket = await findTicketById(id);
  if (!ticket || !canViewTicket(user, ticket)) {
    throw notFoundError("Ticket not found.");
  }
  if (input.clear && !managementRoles.includes(user.role)) {
    throw forbiddenError("Only managers and administrators can clear an escalation.");
  }
  if (input.clear && !ticket.isEscalated) {
    throw conflictError("This ticket is not currently escalated.");
  }
  if (!input.clear && ticket.isEscalated) {
    throw conflictError("This ticket is already escalated.");
  }

  await runInTransaction(async (transaction) => {
    await transaction.ticket.update({ where: { id }, data: { isEscalated: !input.clear } });
    await createTicketActivity(transaction, {
      ticketId: id,
      actorId: user.id,
      action: input.clear ? "ESCALATION_CLEARED" : "ESCALATED",
      comment: input.clear ? "Escalation cleared." : input.reason,
    });
  });

  const updated = await findTicketById(id);
  return updated ? decorateTicket(updated) : updated;
}

export { ticketRelations };
