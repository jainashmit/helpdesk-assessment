import { TicketPriority, TicketStatus, UserRole, type User } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createTicket: vi.fn(),
  createTicketActivity: vi.fn(),
  findLatestTicketNumber: vi.fn(),
  findTicketById: vi.fn(),
  findTicketByIdInTransaction: vi.fn(),
  findTickets: vi.fn(),
  runInTransaction: vi.fn(),
  transactionUpdate: vi.fn(),
  updateTicketById: vi.fn(),
  findCategoryById: vi.fn(),
  findUserById: vi.fn(),
}));

vi.mock("@/data/ticket-repository", () => ({
  createTicket: mocks.createTicket,
  createTicketActivity: mocks.createTicketActivity,
  findLatestTicketNumber: mocks.findLatestTicketNumber,
  findTicketById: mocks.findTicketById,
  findTicketByIdInTransaction: mocks.findTicketByIdInTransaction,
  findTickets: mocks.findTickets,
  runInTransaction: mocks.runInTransaction,
  ticketRelations: {},
  updateTicketById: mocks.updateTicketById,
}));
vi.mock("@/data/category-repository", () => ({ findCategoryById: mocks.findCategoryById }));
vi.mock("@/data/user-repository", () => ({ findUserById: mocks.findUserById }));

import {
  assignTicketService,
  createTicketService,
  escalateTicketService,
  getTicketService,
  listTicketsService,
  takeTicketService,
  transitionTicketService,
  updateTicketService,
} from "@/services/ticket-service";

const employee = { id: "employee-1", role: UserRole.EMPLOYEE } as User;
const agent = { id: "agent-1", role: UserRole.AGENT } as User;
const manager = { id: "manager-1", role: UserRole.MANAGER } as User;

const baseTicket = {
  id: "ticket-1",
  ticketNumber: "HD-0001",
  title: "Laptop cannot connect",
  description: "The laptop cannot connect to the office network.",
  categoryId: "category-1",
  priority: TicketPriority.HIGH,
  status: TicketStatus.OPEN,
  createdById: employee.id,
  assignedToId: agent.id,
  assignedTo: { id: agent.id, name: "agent", email: "agent@example.com" },
  isEscalated: false,
  updatedAt: new Date("2026-12-09T10:00:00.000Z"),
  dueDate: new Date("2026-12-10T10:00:00.000Z"),
};

const transaction = { ticket: { update: mocks.transactionUpdate } };

describe("ticket service business rules", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findCategoryById.mockResolvedValue({ id: "category-1", isActive: true });
    mocks.findUserById.mockResolvedValue({
      id: "agent-2",
      name: "agent-2",
      email: "agent2@example.com",
      role: UserRole.AGENT,
      isActive: true,
    });
    mocks.findLatestTicketNumber.mockResolvedValue(null);
    mocks.findTicketByIdInTransaction.mockResolvedValue(baseTicket);
    mocks.runInTransaction.mockImplementation(async (callback: (value: unknown) => unknown) => callback(transaction));
    mocks.findTickets.mockResolvedValue({ data: [baseTicket], total: 1 });
    mocks.updateTicketById.mockResolvedValue(baseTicket);
  });

  it("creates a numbered ticket with a due date and CREATED activity", async () => {
    mocks.createTicket.mockResolvedValue(baseTicket);
    mocks.findTicketById.mockResolvedValue(baseTicket);

    await createTicketService(employee, {
      title: "Laptop cannot connect",
      description: "The laptop cannot connect to the office network.",
      categoryId: "category-1",
      priority: "HIGH",
    });

    expect(mocks.createTicket).toHaveBeenCalledWith(
      transaction,
      expect.objectContaining({
        ticketNumber: "HD-0001",
        status: TicketStatus.NEW,
        createdById: employee.id,
        priority: TicketPriority.HIGH,
      }),
    );
    expect(mocks.createTicketActivity).toHaveBeenCalledWith(transaction, expect.objectContaining({
      action: "CREATED",
      toStatus: TicketStatus.NEW,
      actorId: employee.id,
    }));
  });

  it("lists visible tickets with pagination and overdue decoration", async () => {
    const result = await listTicketsService(employee, {
      page: 2,
      pageSize: 10,
      sortBy: "dueDate",
      sortDir: "asc",
      overdue: true,
    });

    expect(mocks.findTickets).toHaveBeenCalledWith(expect.objectContaining({
      skip: 10,
      take: 10,
      orderBy: { dueDate: "asc" },
      where: expect.objectContaining({ AND: expect.any(Array) }),
    }));
    expect(result).toMatchObject({ page: 2, pageSize: 10, total: 1, totalPages: 1 });
    expect(result.data[0]).toHaveProperty("isOverdue", false);
  });

  it("returns a visible ticket and hides another employee's ticket", async () => {
    mocks.findTicketById.mockResolvedValueOnce(baseTicket);
    await expect(getTicketService(employee, baseTicket.id)).resolves.toMatchObject({ id: baseTicket.id });

    mocks.findTicketById.mockResolvedValueOnce({ ...baseTicket, createdById: "employee-2" });
    await expect(getTicketService(employee, baseTicket.id)).rejects.toMatchObject({ status: 404 });
  });

  it("updates editable fields for an employee's open ticket", async () => {
    mocks.findTicketById.mockResolvedValue(baseTicket);

    await updateTicketService(employee, baseTicket.id, {
      title: "Updated laptop issue",
      priority: "CRITICAL",
    });

    expect(mocks.updateTicketById).toHaveBeenCalledWith(baseTicket.id, {
      title: "Updated laptop issue",
      priority: TicketPriority.CRITICAL,
    });
  });

  it("rejects editing an employee ticket after it is resolved", async () => {
    mocks.findTicketById.mockResolvedValue({ ...baseTicket, status: TicketStatus.RESOLVED });

    await expect(
      updateTicketService(employee, baseTicket.id, { title: "Not allowed now" }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("allows managers to assign active agents and records the assignment", async () => {
    mocks.findTicketById.mockResolvedValueOnce(baseTicket).mockResolvedValueOnce({
      ...baseTicket,
      assignedToId: "agent-2",
    });

    await assignTicketService(manager, baseTicket.id, { assigneeId: "agent-2" });

    expect(mocks.transactionUpdate).toHaveBeenCalledWith({
      where: { id: baseTicket.id },
      data: { assignedToId: "agent-2" },
    });
    expect(mocks.createTicketActivity).toHaveBeenCalledWith(transaction, expect.objectContaining({
      action: "ASSIGNED",
      actorId: manager.id,
    }));
  });

  it("rejects agents from assigning tickets", async () => {
    await expect(
      assignTicketService(agent, baseTicket.id, { assigneeId: "agent-2" }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("takes an unassigned NEW ticket and moves it to OPEN", async () => {
    const unassigned = { ...baseTicket, assignedToId: null, assignedTo: null, status: TicketStatus.NEW };
    mocks.findTicketById.mockResolvedValueOnce(unassigned).mockResolvedValueOnce({
      ...unassigned,
      assignedToId: agent.id,
      status: TicketStatus.OPEN,
    });
    mocks.findTicketByIdInTransaction.mockResolvedValue(unassigned);

    await takeTicketService(agent, unassigned.id);

    expect(mocks.transactionUpdate).toHaveBeenCalledWith({
      where: { id: unassigned.id },
      data: { assignedToId: agent.id, status: TicketStatus.OPEN },
    });
    expect(mocks.createTicketActivity).toHaveBeenCalledWith(transaction, expect.objectContaining({ action: "TAKEN" }));
  });

  it("rejects taking a ticket that is already assigned", async () => {
    mocks.findTicketById.mockResolvedValue(baseTicket);

    await expect(takeTicketService(agent, baseTicket.id)).rejects.toMatchObject({ status: 409 });
  });

  it("escalates a visible ticket with a reason", async () => {
    mocks.findTicketById.mockResolvedValueOnce(baseTicket).mockResolvedValueOnce({
      ...baseTicket,
      isEscalated: true,
    });

    await escalateTicketService(agent, baseTicket.id, { reason: "Business impact is increasing", clear: false });

    expect(mocks.transactionUpdate).toHaveBeenCalledWith({
      where: { id: baseTicket.id },
      data: { isEscalated: true },
    });
    expect(mocks.createTicketActivity).toHaveBeenCalledWith(transaction, expect.objectContaining({
      action: "ESCALATED",
      comment: "Business impact is increasing",
    }));
  });

  it("updates status and writes a status activity row in one transaction", async () => {
    mocks.findTicketById.mockResolvedValueOnce(baseTicket).mockResolvedValueOnce({
      ...baseTicket,
      status: TicketStatus.IN_PROGRESS,
    });

    await transitionTicketService(agent, baseTicket.id, { toStatus: "IN_PROGRESS" });

    expect(mocks.runInTransaction).toHaveBeenCalled();
    expect(mocks.transactionUpdate).toHaveBeenCalledWith({
      where: { id: baseTicket.id },
      data: { status: TicketStatus.IN_PROGRESS },
    });
    expect(mocks.createTicketActivity).toHaveBeenCalledWith(transaction, expect.objectContaining({
      action: "STATUS_CHANGED",
      fromStatus: TicketStatus.OPEN,
      toStatus: TicketStatus.IN_PROGRESS,
    }));
  });
});
