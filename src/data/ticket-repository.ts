import { db } from "@/lib/db";
import { Prisma, type TicketPriority, type TicketStatus } from "@prisma/client";

export type DbTransaction = Prisma.TransactionClient;

const personSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
} as const;

export const ticketRelations = {
  category: true,
  createdBy: { select: personSelect },
  assignedTo: { select: personSelect },
} as const;

export function runInTransaction<T>(callback: (transaction: DbTransaction) => Promise<T>) {
  return db.$transaction(callback);
}

export async function findLatestTicketNumber(transaction: DbTransaction) {
  const ticket = await transaction.ticket.findFirst({
    select: { ticketNumber: true },
    orderBy: { ticketNumber: "desc" },
  });

  return ticket?.ticketNumber ?? null;
}

export function createTicket(
  transaction: DbTransaction,
  data: Prisma.TicketUncheckedCreateInput,
) {
  return transaction.ticket.create({ data });
}

export function createTicketActivity(
  transaction: DbTransaction,
  data: Prisma.TicketActivityUncheckedCreateInput,
) {
  return transaction.ticketActivity.create({ data });
}

export async function findTickets(input: {
  where: Prisma.TicketWhereInput;
  orderBy: Prisma.TicketOrderByWithRelationInput;
  skip: number;
  take: number;
}) {
  const [data, total] = await Promise.all([
    db.ticket.findMany({
      where: input.where,
      orderBy: input.orderBy,
      skip: input.skip,
      take: input.take,
      include: ticketRelations,
    }),
    db.ticket.count({ where: input.where }),
  ]);

  return { data, total };
}

export function findTicketById(id: string) {
  return db.ticket.findUnique({
    where: { id },
    include: ticketRelations,
  });
}

export function findTicketByIdInTransaction(transaction: DbTransaction, id: string) {
  return transaction.ticket.findUnique({
    where: { id },
    include: ticketRelations,
  });
}

export function updateTicketById(
  id: string,
  data: Prisma.TicketUncheckedUpdateInput,
) {
  return db.ticket.update({
    where: { id },
    data,
    include: ticketRelations,
  });
}

export type TicketListPriority = TicketPriority;
export type TicketListStatus = TicketStatus;
