import { UserRole, type User } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getDashboardService: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/services/dashboard", () => ({ getDashboardService: mocks.getDashboardService }));

import { GET } from "@/app/api/dashboard/route";
import { unauthenticatedError } from "@/lib/errors";

const employee = { id: "employee-1", role: UserRole.EMPLOYEE } as User;
const dashboard = {
  totalTickets: 2,
  countsByStatus: { NEW: 2 },
  countsByPriority: { LOW: 2 },
  assignedToMe: 0,
  unassignedCount: 2,
  overdueCount: 0,
  escalatedCount: 0,
  averageResolutionHours: null,
  mostOverdueTickets: [],
};

describe("dashboard API route", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns 401 when the dashboard has no authenticated session", async () => {
    mocks.requireUser.mockRejectedValue(unauthenticatedError());

    const response = await GET();

    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("UNAUTHENTICATED");
  });

  it("passes the authenticated employee to the scoped dashboard service", async () => {
    mocks.requireUser.mockResolvedValue(employee);
    mocks.getDashboardService.mockResolvedValue(dashboard);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(mocks.getDashboardService).toHaveBeenCalledWith(employee);
    expect(await response.json()).toEqual(dashboard);
  });
});
