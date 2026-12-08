import { TicketStatus, UserRole, type Ticket, type User } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  canAssignTickets,
  canEditTicket,
  canViewTicket,
  ticketVisibilityWhere,
} from "@/lib/permissions";

const user = (id: string, role: UserRole) => ({ id, role } as User);
const ticket = (
  createdById: string,
  assignedToId: string | null,
  status: TicketStatus = TicketStatus.OPEN,
) =>
  ({ createdById, assignedToId, status } as Ticket);

describe("ticket permissions and visibility", () => {
  it("lets employees see and edit only their own NEW or OPEN tickets", () => {
    const employee = user("employee-1", UserRole.EMPLOYEE);
    expect(canViewTicket(employee, ticket(employee.id, null))).toBe(true);
    expect(canViewTicket(employee, ticket("employee-2", null))).toBe(false);
    expect(canEditTicket(employee, ticket(employee.id, null, TicketStatus.NEW))).toBe(true);
    expect(canEditTicket(employee, ticket(employee.id, null, TicketStatus.RESOLVED))).toBe(false);
    expect(ticketVisibilityWhere(employee)).toEqual({ createdById: employee.id });
  });

  it("lets agents see assigned and unassigned tickets, but not another agent's ticket", () => {
    const agent = user("agent-1", UserRole.AGENT);
    expect(canViewTicket(agent, ticket("employee-1", agent.id))).toBe(true);
    expect(canViewTicket(agent, ticket("employee-1", null))).toBe(true);
    expect(canViewTicket(agent, ticket("employee-1", "agent-2"))).toBe(false);
    expect(canEditTicket(agent, ticket("employee-1", agent.id))).toBe(true);
    expect(canEditTicket(agent, ticket("employee-1", null))).toBe(true);
    expect(ticketVisibilityWhere(agent)).toEqual({
      OR: [{ assignedToId: agent.id }, { assignedToId: null }],
    });
  });

  it.each([UserRole.MANAGER, UserRole.ADMIN])("lets %s see and edit every ticket", (role) => {
    const manager = user(`${role.toLowerCase()}-1`, role);
    expect(canViewTicket(manager, ticket("another-user", "another-agent"))).toBe(true);
    expect(canEditTicket(manager, ticket("another-user", "another-agent", TicketStatus.CLOSED))).toBe(true);
    expect(ticketVisibilityWhere(manager)).toEqual({});
  });

  it("only lets managers and admins assign tickets", () => {
    expect(canAssignTickets(user("employee-1", UserRole.EMPLOYEE))).toBe(false);
    expect(canAssignTickets(user("agent-1", UserRole.AGENT))).toBe(false);
    expect(canAssignTickets(user("manager-1", UserRole.MANAGER))).toBe(true);
    expect(canAssignTickets(user("admin-1", UserRole.ADMIN))).toBe(true);
  });
});
