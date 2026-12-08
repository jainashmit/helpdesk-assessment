import { UserRole, type User } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  transitionTicketService: vi.fn(),
  addTicketCommentService: vi.fn(),
  listTicketCommentsService: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/services/ticket-service", () => ({ transitionTicketService: mocks.transitionTicketService }));
vi.mock("@/services/ticket-history-service", () => ({
  addTicketCommentService: mocks.addTicketCommentService,
  listTicketCommentsService: mocks.listTicketCommentsService,
}));

import { POST as changeStatus } from "@/app/api/tickets/[id]/status/route";
import { GET as getComments, POST as addComment } from "@/app/api/tickets/[id]/comments/route";
import { conflictError, forbiddenError } from "@/lib/errors";

const employee = { id: "employee-1", role: UserRole.EMPLOYEE } as User;
const params = { params: Promise.resolve({ id: "ticket-1" }) };

function request(body: unknown) {
  return new Request("http://localhost/api/tickets/ticket-1", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("status and comment API contracts", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 409 for an invalid status transition", async () => {
    mocks.requireUser.mockResolvedValue(employee);
    mocks.transitionTicketService.mockRejectedValue(
      conflictError("The ticket cannot move from NEW to CLOSED."),
    );

    const response = await changeStatus(
      request({ toStatus: "CLOSED" }),
      params,
    );

    expect(response.status).toBe(409);
    expect((await response.json()).error.message).toContain("cannot move");
  });

  it("returns 403 when an employee posts an internal note", async () => {
    mocks.requireUser.mockResolvedValue(employee);
    mocks.addTicketCommentService.mockRejectedValue(
      forbiddenError("Employees cannot create internal notes."),
    );

    const response = await addComment(
      request({ body: "Private staff note", isInternal: true }),
      params,
    );

    expect(response.status).toBe(403);
    expect((await response.json()).error.message).toContain("internal notes");
  });

  it("returns the comments supplied by the service for an employee", async () => {
    mocks.requireUser.mockResolvedValue(employee);
    const publicComment = { id: "comment-1", body: "Public update", isInternal: false };
    mocks.listTicketCommentsService.mockResolvedValue([publicComment]);

    const response = await getComments(new Request("http://localhost/api/tickets/ticket-1"), params);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([publicComment]);
    expect(mocks.listTicketCommentsService).toHaveBeenCalledWith(employee, "ticket-1");
  });
});
