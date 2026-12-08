import { UserRole, type User } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createComment: vi.fn(),
  findComments: vi.fn(),
  findActivities: vi.fn(),
  createTicketActivity: vi.fn(),
  findTicketById: vi.fn(),
  runInTransaction: vi.fn(),
}));

vi.mock("@/data/comment-repository", () => ({
  createComment: mocks.createComment,
  findComments: mocks.findComments,
}));
vi.mock("@/data/activity-repository", () => ({ findActivities: mocks.findActivities }));
vi.mock("@/data/ticket-repository", () => ({
  createTicketActivity: mocks.createTicketActivity,
  findTicketById: mocks.findTicketById,
  runInTransaction: mocks.runInTransaction,
}));

import {
  addTicketCommentService,
  listTicketCommentsService,
} from "@/services/ticket-history-service";

const employee = { id: "employee-1", role: UserRole.EMPLOYEE } as User;
const agent = { id: "agent-1", role: UserRole.AGENT } as User;
const visibleTicket = { createdById: employee.id, assignedToId: null };

describe("ticket history service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findTicketById.mockResolvedValue(visibleTicket);
    mocks.runInTransaction.mockImplementation(async (callback: (transaction: unknown) => unknown) => callback({}));
  });

  it("filters internal notes out for employees and includes them for staff", async () => {
    const publicComment = { id: "public", isInternal: false };
    const internalComment = { id: "internal", isInternal: true };
    mocks.findComments.mockImplementation(async (_id: string, includeInternal: boolean) =>
      includeInternal ? [publicComment, internalComment] : [publicComment],
    );

    expect(await listTicketCommentsService(employee, "ticket-1")).toEqual([publicComment]);
    expect(mocks.findComments).toHaveBeenLastCalledWith("ticket-1", false);
    expect(await listTicketCommentsService(agent, "ticket-1")).toEqual([publicComment, internalComment]);
    expect(mocks.findComments).toHaveBeenLastCalledWith("ticket-1", true);
  });

  it("rejects employee internal notes", async () => {
    await expect(
      addTicketCommentService(employee, "ticket-1", { body: "Staff only", isInternal: true }),
    ).rejects.toMatchObject({ status: 403 });
    expect(mocks.createComment).not.toHaveBeenCalled();
  });

  it("creates an activity row in the same transaction as a comment", async () => {
    const comment = { id: "comment-1", body: "Public update", isInternal: false };
    mocks.createComment.mockResolvedValue(comment);

    await addTicketCommentService(employee, "ticket-1", { body: "Public update", isInternal: false });

    expect(mocks.runInTransaction).toHaveBeenCalledOnce();
    expect(mocks.createComment).toHaveBeenCalledWith({}, {
      ticketId: "ticket-1",
      authorId: employee.id,
      body: "Public update",
      isInternal: false,
    });
    expect(mocks.createTicketActivity).toHaveBeenCalledWith({}, {
      ticketId: "ticket-1",
      actorId: employee.id,
      action: "COMMENT_ADDED",
      comment: "Public update",
    });
  });
});
