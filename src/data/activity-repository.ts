import { Prisma } from "@prisma/client";

import { db } from "@/lib/db";

export type ActivityTransaction = Prisma.TransactionClient;

const activityRelations = {
  actor: { select: { id: true, name: true, email: true, role: true } },
} as const;

export function findActivities(ticketId: string) {
  return db.ticketActivity.findMany({
    where: { ticketId },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: activityRelations,
  });
}
