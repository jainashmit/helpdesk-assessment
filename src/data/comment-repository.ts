import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";

export type CommentTransaction = Prisma.TransactionClient;

const commentRelations = {
  author: { select: { id: true, name: true, email: true, role: true } },
} as const;

export function createComment(transaction: CommentTransaction, data: Prisma.CommentUncheckedCreateInput) {
  return transaction.comment.create({ data, include: commentRelations });
}

export function findComments(ticketId: string, includeInternal: boolean) {
  return db.comment.findMany({
    where: { ticketId, ...(includeInternal ? {} : { isInternal: false }) },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: commentRelations,
  });
}
