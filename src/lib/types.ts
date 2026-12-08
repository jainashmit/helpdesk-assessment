import type { TicketStatusValue, UserRoleValue } from "@/lib/workflow";

export type TicketPriorityValue = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type Person = {
  id: string;
  name: string;
  email: string;
  role: UserRoleValue;
};

export type CategoryRecord = { id: string; name: string; isActive: boolean };

export type TicketRecord = {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  priority: TicketPriorityValue;
  status: TicketStatusValue;
  assignedToId: string | null;
  dueDate: string;
  resolutionSummary: string | null;
  resolvedAt: string | null;
  isEscalated: boolean;
  createdAt: string;
  updatedAt: string;
  isOverdue?: boolean;
  category: CategoryRecord;
  createdBy: Person;
  assignedTo: Person | null;
};

export type TicketListResponse = {
  data: TicketRecord[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type CommentRecord = {
  id: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
  author: Person;
};

export type ActivityRecord = {
  id: string;
  action: string;
  fromStatus: TicketStatusValue | null;
  toStatus: TicketStatusValue | null;
  comment: string | null;
  createdAt: string;
  actor: Person;
};

export type DashboardMetrics = {
  totalTickets: number;
  countsByStatus: Record<TicketStatusValue, number>;
  countsByPriority: Record<TicketPriorityValue, number>;
  assignedToMe: number;
  unassignedCount: number;
  overdueCount: number;
  escalatedCount: number;
  averageResolutionHours: number | null;
  mostOverdueTickets: Array<Pick<TicketRecord, "id" | "ticketNumber" | "title" | "priority" | "status" | "dueDate" | "isEscalated"> & { assignedTo: Pick<Person, "id" | "name" | "email"> | null }>;
};

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  role: UserRoleValue;
  isActive: boolean;
  createdAt: string;
};
