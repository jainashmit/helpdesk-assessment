import { UserRole, type User } from "@prisma/client";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  assignTicketService: vi.fn(),
  getTicketService: vi.fn(),
  updateTicketService: vi.fn(),
  listUsersService: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/services/ticket-service", () => ({
  assignTicketService: mocks.assignTicketService,
  getTicketService: mocks.getTicketService,
  updateTicketService: mocks.updateTicketService,
}));
vi.mock("@/services/user-service", () => ({ listUsersService: mocks.listUsersService }));

import { GET as getTicket, PATCH as updateTicket } from "@/app/api/tickets/[id]/route";
import { POST as assignTicket } from "@/app/api/tickets/[id]/assign/route";
import { GET as listUsers } from "@/app/api/users/route";
import { forbiddenError, notFoundError, unauthenticatedError } from "@/lib/errors";

const employee = { id: "employee-1", role: UserRole.EMPLOYEE } as User;
const manager = { id: "manager-1", role: UserRole.MANAGER } as User;
const params = { params: Promise.resolve({ id: "ticket-1" }) };

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/tickets/ticket-1/assign", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("API authentication and permission boundaries", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 401 when an unauthenticated user calls an API route", async () => {
    mocks.requireUser.mockRejectedValue(unauthenticatedError());

    const response = await assignTicket(jsonRequest({ assigneeId: "agent-1" }), params);

    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("UNAUTHENTICATED");
  });

  it("returns 403 when an employee tries to assign a ticket", async () => {
    mocks.requireUser.mockResolvedValue(employee);
    mocks.assignTicketService.mockRejectedValue(
      forbiddenError("Only managers and administrators can assign tickets."),
    );

    const response = await assignTicket(jsonRequest({ assigneeId: "agent-1" }), params);

    expect(response.status).toBe(403);
    expect((await response.json()).error.message).toContain("managers");
  });

  it("returns 400 for an invalid assignment body before calling business logic", async () => {
    mocks.requireUser.mockResolvedValue(manager);

    const response = await assignTicket(jsonRequest({}), params);

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    expect(mocks.assignTicketService).not.toHaveBeenCalled();
  });

  it("hides another employee's ticket as 404", async () => {
    mocks.requireUser.mockResolvedValue(employee);
    mocks.getTicketService.mockRejectedValue(notFoundError("Ticket not found."));

    const response = await getTicket(new Request("http://localhost/api/tickets/ticket-1"), params);

    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("NOT_FOUND");
  });

  it("returns ticket details and accepts an allowed edit", async () => {
    const ticket = { id: "ticket-1", title: "Laptop issue" };
    mocks.requireUser.mockResolvedValue(employee);
    mocks.getTicketService.mockResolvedValue(ticket);
    mocks.updateTicketService.mockResolvedValue({ ...ticket, title: "Updated issue" });

    const detailsResponse = await getTicket(
      new Request("http://localhost/api/tickets/ticket-1"),
      params,
    );
    const updateResponse = await updateTicket(
      new Request("http://localhost/api/tickets/ticket-1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "Updated issue" }),
      }),
      params,
    );

    expect(detailsResponse.status).toBe(200);
    expect(updateResponse.status).toBe(200);
    expect(mocks.updateTicketService).toHaveBeenCalledWith(employee, "ticket-1", {
      title: "Updated issue",
    });
  });

  it("returns 403 when an employee calls the users administration endpoint", async () => {
    mocks.requireUser.mockResolvedValue(employee);
    mocks.listUsersService.mockRejectedValue(
      forbiddenError("Only managers and administrators can view users."),
    );

    const response = await listUsers(new NextRequest("http://localhost/api/users"));

    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe("FORBIDDEN");
  });
});
