export const TICKET_STATUSES = ["NEW", "OPEN", "IN_PROGRESS", "ON_HOLD", "RESOLVED", "CLOSED"] as const;
export type TicketStatusValue = (typeof TICKET_STATUSES)[number];

export const USER_ROLES = ["ADMIN", "AGENT", "EMPLOYEE", "MANAGER"] as const;
export type UserRoleValue = (typeof USER_ROLES)[number];

export type StatusTransitionContext = {
  role: UserRoleValue;
  isTicketCreator: boolean;
  isAssignedAgent: boolean;
};

export type StatusTransitionRule = {
  from: TicketStatusValue;
  to: TicketStatusValue;
  roles: readonly UserRoleValue[];
  assignedAgentOnly?: boolean;
  ticketCreatorOnly?: boolean;
  requiresResolutionSummary?: boolean;
  requiresComment?: boolean;
};

export const STATUS_TRANSITIONS: readonly StatusTransitionRule[] = [
  { from: "NEW", to: "OPEN", roles: ["AGENT", "MANAGER", "ADMIN"], assignedAgentOnly: true },
  {
    from: "OPEN",
    to: "IN_PROGRESS",
    roles: ["AGENT", "MANAGER", "ADMIN"],
    assignedAgentOnly: true,
  },
  {
    from: "IN_PROGRESS",
    to: "ON_HOLD",
    roles: ["AGENT", "MANAGER", "ADMIN"],
    assignedAgentOnly: true,
  },
  {
    from: "ON_HOLD",
    to: "IN_PROGRESS",
    roles: ["AGENT", "MANAGER", "ADMIN"],
    assignedAgentOnly: true,
  },
  {
    from: "IN_PROGRESS",
    to: "RESOLVED",
    roles: ["AGENT", "MANAGER", "ADMIN"],
    assignedAgentOnly: true,
    requiresResolutionSummary: true,
  },
  {
    from: "RESOLVED",
    to: "CLOSED",
    roles: ["EMPLOYEE", "MANAGER", "ADMIN"],
    ticketCreatorOnly: true,
  },
  {
    from: "RESOLVED",
    to: "OPEN",
    roles: ["EMPLOYEE", "MANAGER", "ADMIN"],
    ticketCreatorOnly: true,
    requiresComment: true,
  },
] as const;

export function getStatusTransition(from: TicketStatusValue, to: TicketStatusValue) {
  return STATUS_TRANSITIONS.find((transition) => transition.from === from && transition.to === to) ?? null;
}

export function canPerformStatusTransition(
  transition: StatusTransitionRule,
  context: StatusTransitionContext,
) {
  if (!transition.roles.includes(context.role)) return false;
  if (transition.assignedAgentOnly && context.role === "AGENT" && !context.isAssignedAgent) return false;
  if (transition.ticketCreatorOnly && context.role === "EMPLOYEE" && !context.isTicketCreator) return false;
  return true;
}

export function getStatusTransitionRequirementError(
  transition: StatusTransitionRule,
  input: { resolutionSummary?: string | null; comment?: string | null },
) {
  if (transition.requiresResolutionSummary && !input.resolutionSummary?.trim()) {
    return "Resolution summary is required to resolve a ticket.";
  }

  if (transition.requiresComment && !input.comment?.trim()) {
    return "A comment is required to reopen a ticket.";
  }

  return null;
}
