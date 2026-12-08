import { Prisma, type TicketPriority, type TicketStatus } from "@prisma/client";

import { db } from "@/lib/db";

export function countTickets(where: Prisma.TicketWhereInput) {
  return db.ticket.count({ where });
}

export function countTicketsByStatus(where: Prisma.TicketWhereInput) {
  return db.ticket.groupBy({
    by: ["status"],
    where,
    _count: { _all: true },
  });
}

export function countTicketsByPriority(where: Prisma.TicketWhereInput) {
  return db.ticket.groupBy({
    by: ["priority"],
    where,
    _count: { _all: true },
  });
}

export function averageResolutionHours(visibilitySql: Prisma.Sql) {
  return db.$queryRaw<Array<{ averageResolutionHours: number | null }>>(Prisma.sql`
    SELECT AVG(EXTRACT(EPOCH FROM ("resolvedAt" - "createdAt")) / 3600.0) AS "averageResolutionHours"
    FROM "Ticket"
    WHERE ${visibilitySql}
      AND "status" IN ('RESOLVED', 'CLOSED')
      AND "resolvedAt" IS NOT NULL
  `);
}

export function findMostOverdueTickets(where: Prisma.TicketWhereInput) {
  return db.ticket.findMany({
    where,
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
    take: 5,
    select: {
      id: true,
      ticketNumber: true,
      title: true,
      priority: true,
      status: true,
      dueDate: true,
      isEscalated: true,
      assignedTo: { select: { id: true, name: true, email: true } },
    },
  });
}

export type DashboardStatusGroup = { status: TicketStatus; _count: { _all: number } };
export type DashboardPriorityGroup = { priority: TicketPriority; _count: { _all: number } };
