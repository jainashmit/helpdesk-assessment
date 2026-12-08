import { TicketPriority, TicketStatus, type Prisma, type User } from "@prisma/client";

import {
  averageResolutionHours,
  countTickets,
  countTicketsByPriority,
  countTicketsByStatus,
  findMostOverdueTickets,
} from "@/data/dashboard-repository";
import { overdueTicketWhere } from "@/lib/overdue";
import { ticketVisibilitySql, ticketVisibilityWhere } from "@/lib/permissions";

function withAdditionalFilter(
  visibilityWhere: Prisma.TicketWhereInput,
  additionalWhere: Prisma.TicketWhereInput,
): Prisma.TicketWhereInput {
  return { AND: [visibilityWhere, additionalWhere] };
}

function fillStatusCounts(groups: Awaited<ReturnType<typeof countTicketsByStatus>>) {
  const counts = Object.fromEntries(Object.values(TicketStatus).map((status) => [status, 0])) as Record<TicketStatus, number>;
  for (const group of groups) counts[group.status] = group._count._all;
  return counts;
}

function fillPriorityCounts(groups: Awaited<ReturnType<typeof countTicketsByPriority>>) {
  const counts = Object.fromEntries(Object.values(TicketPriority).map((priority) => [priority, 0])) as Record<TicketPriority, number>;
  for (const group of groups) counts[group.priority] = group._count._all;
  return counts;
}

export async function getDashboardService(user: User) {
  const visibilityWhere = ticketVisibilityWhere(user);
  const overdueWhere = withAdditionalFilter(visibilityWhere, overdueTicketWhere());
  const unassignedWhere = withAdditionalFilter(visibilityWhere, { assignedToId: null });
  const escalatedWhere = withAdditionalFilter(visibilityWhere, { isEscalated: true });
  const assignedToMeWhere = withAdditionalFilter(visibilityWhere, { assignedToId: user.id });

  const [totalTickets, statusGroups, priorityGroups, assignedToMe, unassignedCount, overdueCount, escalatedCount, averageRows, mostOverdueTickets] = await Promise.all([
    countTickets(visibilityWhere),
    countTicketsByStatus(visibilityWhere),
    countTicketsByPriority(visibilityWhere),
    user.role === "AGENT" ? countTickets(assignedToMeWhere) : Promise.resolve(0),
    countTickets(unassignedWhere),
    countTickets(overdueWhere),
    countTickets(escalatedWhere),
    averageResolutionHours(ticketVisibilitySql(user)),
    findMostOverdueTickets(overdueWhere),
  ]);

  const average = averageRows[0]?.averageResolutionHours;

  return {
    totalTickets,
    countsByStatus: fillStatusCounts(statusGroups),
    countsByPriority: fillPriorityCounts(priorityGroups),
    assignedToMe,
    unassignedCount,
    overdueCount,
    escalatedCount,
    averageResolutionHours: average === null || average === undefined ? null : Math.round(Number(average) * 100) / 100,
    mostOverdueTickets,
  };
}
