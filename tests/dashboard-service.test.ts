import { TicketPriority, TicketStatus, UserRole, type User } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  countTickets: vi.fn(),
  countTicketsByStatus: vi.fn(),
  countTicketsByPriority: vi.fn(),
  averageResolutionHours: vi.fn(),
  findMostOverdueTickets: vi.fn(),
}));

vi.mock("@/data/dashboard-repository", () => mocks);

import { getDashboardService } from "@/services/dashboard";

const employee = { id: "employee-1", role: UserRole.EMPLOYEE } as User;
const manager = { id: "manager-1", role: UserRole.MANAGER } as User;

describe("dashboard visibility and aggregation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.countTickets.mockResolvedValue(4);
    mocks.countTicketsByStatus.mockResolvedValue([
      { status: TicketStatus.OPEN, _count: { _all: 2 } },
    ]);
    mocks.countTicketsByPriority.mockResolvedValue([
      { priority: TicketPriority.HIGH, _count: { _all: 3 } },
    ]);
    mocks.averageResolutionHours.mockResolvedValue([{ averageResolutionHours: 12.345 }]);
    mocks.findMostOverdueTickets.mockResolvedValue([]);
  });

  it("scopes employee metrics to tickets created by that employee", async () => {
    const dashboard = await getDashboardService(employee);

    expect(mocks.countTickets).toHaveBeenCalledWith({ createdById: employee.id });
    expect(mocks.countTicketsByStatus).toHaveBeenCalledWith({ createdById: employee.id });
    expect(dashboard.totalTickets).toBe(4);
    expect(dashboard.countsByStatus.OPEN).toBe(2);
    expect(dashboard.countsByPriority.HIGH).toBe(3);
    expect(dashboard.assignedToMe).toBe(0);
    expect(dashboard.averageResolutionHours).toBe(12.35);
  });

  it("uses an unrestricted visibility scope for managers", async () => {
    await getDashboardService(manager);

    expect(mocks.countTickets).toHaveBeenCalledWith({});
    expect(mocks.countTicketsByStatus).toHaveBeenCalledWith({});
    expect(mocks.countTicketsByPriority).toHaveBeenCalledWith({});
  });
});
