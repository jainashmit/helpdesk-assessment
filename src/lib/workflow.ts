import { TicketStatus, UserRole } from "@prisma/client";

export type StatusTransitionContext = {
  role: UserRole;
  isTicketCreator: boolean;
  isAssignedAgent: boolean;
};

export type StatusTransitionRule = {
  from: TicketStatus;
  to: TicketStatus;
  roles: readonly UserRole[];
  assignedAgentOnly?: boolean;
  ticketCreatorOnly?: boolean;
  requiresResolutionSummary?: boolean;
  requiresComment?: boolean;
};

export const STATUS_TRANSITIONS: readonly StatusTransitionRule[] = [
  { from: TicketStatus.NEW, to: TicketStatus.OPEN, roles: [UserRole.AGENT, UserRole.MANAGER, UserRole.ADMIN] },
  {
    from: TicketStatus.OPEN,
    to: TicketStatus.IN_PROGRESS,
    roles: [UserRole.AGENT, UserRole.MANAGER, UserRole.ADMIN],
    assignedAgentOnly: true,
  },
  {
    from: TicketStatus.IN_PROGRESS,
    to: TicketStatus.ON_HOLD,
    roles: [UserRole.AGENT, UserRole.MANAGER, UserRole.ADMIN],
    assignedAgentOnly: true,
  },
  {
    from: TicketStatus.ON_HOLD,
    to: TicketStatus.IN_PROGRESS,
    roles: [UserRole.AGENT, UserRole.MANAGER, UserRole.ADMIN],
    assignedAgentOnly: true,
  },
  {
    from: TicketStatus.IN_PROGRESS,
    to: TicketStatus.RESOLVED,
    roles: [UserRole.AGENT, UserRole.MANAGER, UserRole.ADMIN],
    assignedAgentOnly: true,
    requiresResolutionSummary: true,
  },
  {
    from: TicketStatus.RESOLVED,
    to: TicketStatus.CLOSED,
    roles: [UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.ADMIN],
    ticketCreatorOnly: true,
  },
  {
    from: TicketStatus.RESOLVED,
    to: TicketStatus.OPEN,
    roles: [UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.ADMIN],
    ticketCreatorOnly: true,
    requiresComment: true,
  },
] as const;

export function getStatusTransition(from: TicketStatus, to: TicketStatus) {
  return STATUS_TRANSITIONS.find((transition) => transition.from === from && transition.to === to) ?? null;
}

export function canPerformStatusTransition(
  transition: StatusTransitionRule,
  context: StatusTransitionContext,
) {
  if (!transition.roles.includes(context.role)) return false;
  if (transition.assignedAgentOnly && context.role === UserRole.AGENT && !context.isAssignedAgent) return false;
  if (transition.ticketCreatorOnly && context.role === UserRole.EMPLOYEE && !context.isTicketCreator) return false;
  return true;
}
