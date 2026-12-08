import { Prisma, TicketStatus, UserRole, type Ticket, type User } from "@prisma/client";

export const PERMISSION_TABLE = [
  {
    role: UserRole.EMPLOYEE,
    create: "Yes",
    view: "Tickets created by the user",
    edit: "Own tickets while NEW or OPEN",
    assign: "No",
  },
  {
    role: UserRole.AGENT,
    create: "Yes",
    view: "Assigned tickets and unassigned tickets",
    edit: "Assigned tickets and unassigned tickets",
    assign: "No",
  },
  {
    role: UserRole.MANAGER,
    create: "Yes",
    view: "All tickets",
    edit: "All tickets",
    assign: "Any ticket",
  },
  {
    role: UserRole.ADMIN,
    create: "Yes",
    view: "All tickets",
    edit: "All tickets",
    assign: "Any ticket",
  },
] as const;

export function canViewTicket(user: User, ticket: Pick<Ticket, "createdById" | "assignedToId">) {
  if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
    return true;
  }

  if (user.role === UserRole.EMPLOYEE) {
    return ticket.createdById === user.id;
  }

  return ticket.assignedToId === user.id || ticket.assignedToId === null;
}

export function canEditTicket(
  user: User,
  ticket: Pick<Ticket, "createdById" | "assignedToId" | "status">,
) {
  if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
    return true;
  }

  if (user.role === UserRole.EMPLOYEE) {
    return (
      ticket.createdById === user.id &&
      (ticket.status === TicketStatus.NEW || ticket.status === TicketStatus.OPEN)
    );
  }

  return ticket.assignedToId === user.id || ticket.assignedToId === null;
}

export function canAssignTickets(user: User) {
  return user.role === UserRole.ADMIN || user.role === UserRole.MANAGER;
}

export function ticketVisibilityWhere(user: User): Prisma.TicketWhereInput {
  if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
    return {};
  }

  if (user.role === UserRole.EMPLOYEE) {
    return { createdById: user.id };
  }

  return {
    OR: [{ assignedToId: user.id }, { assignedToId: null }],
  };
}

// This is the SQL equivalent of ticketVisibilityWhere, used only for the
// database-side average duration expression in the dashboard service.
export function ticketVisibilitySql(user: Pick<User, "id" | "role">) {
  if (user.role === UserRole.ADMIN || user.role === UserRole.MANAGER) {
    return Prisma.sql`TRUE`;
  }

  if (user.role === UserRole.EMPLOYEE) {
    return Prisma.sql`"createdById" = ${user.id}`;
  }

  return Prisma.sql`("assignedToId" = ${user.id} OR "assignedToId" IS NULL)`;
}
