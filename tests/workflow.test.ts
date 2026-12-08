import { describe, expect, it } from "vitest";

import {
  STATUS_TRANSITIONS,
  canPerformStatusTransition,
  getStatusTransition,
  getStatusTransitionRequirementError,
} from "@/lib/workflow";

describe("ticket workflow", () => {
  it.each([
    ["NEW", "OPEN"],
    ["OPEN", "IN_PROGRESS"],
    ["IN_PROGRESS", "ON_HOLD"],
    ["ON_HOLD", "IN_PROGRESS"],
    ["IN_PROGRESS", "RESOLVED"],
    ["RESOLVED", "CLOSED"],
    ["RESOLVED", "OPEN"],
  ])("defines the valid %s -> %s transition", (from, to) => {
    expect(getStatusTransition(from as never, to as never)).not.toBeNull();
  });

  it.each([
    ["NEW", "CLOSED"],
    ["NEW", "IN_PROGRESS"],
    ["OPEN", "RESOLVED"],
    ["CLOSED", "OPEN"],
    ["RESOLVED", "IN_PROGRESS"],
  ])("rejects the invalid %s -> %s transition", (from, to) => {
    expect(getStatusTransition(from as never, to as never)).toBeNull();
  });

  it("allows each valid transition only for the intended roles and context", () => {
    for (const transition of STATUS_TRANSITIONS) {
      expect(
        canPerformStatusTransition(transition, {
          role: "MANAGER",
          isTicketCreator: false,
          isAssignedAgent: false,
        }),
      ).toBe(true);
      expect(
        canPerformStatusTransition(transition, {
          role: "ADMIN",
          isTicketCreator: false,
          isAssignedAgent: false,
        }),
      ).toBe(true);

      if (transition.roles.includes("AGENT")) {
        expect(
          canPerformStatusTransition(transition, {
            role: "AGENT",
            isTicketCreator: false,
            isAssignedAgent: true,
          }),
        ).toBe(true);
        expect(
          canPerformStatusTransition(transition, {
            role: "AGENT",
            isTicketCreator: false,
            isAssignedAgent: false,
          }),
        ).toBe(false);
      }

      if (transition.roles.includes("EMPLOYEE")) {
        expect(
          canPerformStatusTransition(transition, {
            role: "EMPLOYEE",
            isTicketCreator: true,
            isAssignedAgent: false,
          }),
        ).toBe(true);
        expect(
          canPerformStatusTransition(transition, {
            role: "EMPLOYEE",
            isTicketCreator: false,
            isAssignedAgent: false,
          }),
        ).toBe(false);
      }
    }
  });

  it("requires a resolution summary and rejects an empty one", () => {
    const transition = getStatusTransition("IN_PROGRESS", "RESOLVED");
    expect(transition?.requiresResolutionSummary).toBe(true);
    expect(getStatusTransitionRequirementError(transition!, {})).toBe(
      "Resolution summary is required to resolve a ticket.",
    );
    expect(
      getStatusTransitionRequirementError(transition!, { resolutionSummary: "Fixed the issue" }),
    ).toBeNull();
  });

  it("requires a comment to reopen a resolved ticket", () => {
    const transition = getStatusTransition("RESOLVED", "OPEN");
    expect(transition?.requiresComment).toBe(true);
    expect(getStatusTransitionRequirementError(transition!, {})).toBe(
      "A comment is required to reopen a ticket.",
    );
    expect(getStatusTransitionRequirementError(transition!, { comment: "Please investigate again" })).toBeNull();
  });
});
