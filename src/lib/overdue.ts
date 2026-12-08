import { TicketStatus, type Prisma, type Ticket } from "@prisma/client";

const completedStatuses: readonly TicketStatus[] = [TicketStatus.RESOLVED, TicketStatus.CLOSED];

export function isTicketOverdue(
  ticket: Pick<Ticket, "dueDate" | "status">,
  now = new Date(),
) {
  return ticket.dueDate < now && !completedStatuses.includes(ticket.status);
}

export function overdueTicketWhere(now = new Date()): Prisma.TicketWhereInput {
  return {
    dueDate: { lt: now },
    status: { notIn: [...completedStatuses] },
  };
}
