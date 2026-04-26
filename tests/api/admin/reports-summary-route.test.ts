import { describe, expect, it, vi, beforeEach } from "vitest";

const getServerSessionMock = vi.fn();
const hasPermissionMock = vi.fn();
const fetchReportsSummaryDataMock = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => getServerSessionMock(...args),
}));

vi.mock("@/lib/auth/options", () => ({
  authOptions: {},
}));

vi.mock("@/lib/auth/permissions", () => ({
  hasPermission: (...args: unknown[]) => hasPermissionMock(...args),
}));

vi.mock("@/lib/api/admin/reports-summary", () => ({
  fetchReportsSummaryData: (...args: unknown[]) => fetchReportsSummaryDataMock(...args),
}));

describe("GET /api/admin/reports/summary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when there is no session", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const { GET } = await import("@/app/api/admin/reports/summary/route");
    const res = await GET(new Request("http://localhost/api/admin/reports/summary"));

    expect(res.status).toBe(401);
    expect(fetchReportsSummaryDataMock).not.toHaveBeenCalled();
  });

  it("returns 403 when the user lacks report:read", async () => {
    getServerSessionMock.mockResolvedValue({
      user: { id: "user_1", roles: ["support"] },
    });
    hasPermissionMock.mockResolvedValue(false);

    const { GET } = await import("@/app/api/admin/reports/summary/route");
    const res = await GET(new Request("http://localhost/api/admin/reports/summary"));

    expect(res.status).toBe(403);
    expect(hasPermissionMock).toHaveBeenCalledWith(
      { id: "user_1", roles: ["support"] },
      "report:read",
    );
    expect(fetchReportsSummaryDataMock).not.toHaveBeenCalled();
  });

  it("returns 200 with data when report:read is granted", async () => {
    getServerSessionMock.mockResolvedValue({
      user: { id: "user_2", roles: ["viewer"] },
    });
    hasPermissionMock.mockResolvedValue(true);
    fetchReportsSummaryDataMock.mockResolvedValue({
      generatedAt: "2026-01-01T00:00:00.000Z",
      users: {
        total: 3,
        byType: { SEEKER: 2, EMPLOYER: 1, ADMIN: 0 },
        byStatus: { ACTIVE: 3, SUSPENDED: 0, BANNED: 0, PENDING: 0 },
        newUsers: { last7Days: 1, last30Days: 2 },
        registrationsLast30Days: [{ date: "2026-01-01", count: 1 }],
      },
      jobs: {
        total: 5,
        byStatus: {
          DRAFT: 0,
          PENDING: 1,
          APPROVED: 4,
          REJECTED: 0,
          CLOSED: 0,
          EXPIRED: 0,
        },
        byEmploymentType: {
          FULL_TIME: 5,
          PART_TIME: 0,
          SHIFT: 0,
        },
        featured: 0,
        emergency: 0,
        savedJobs: 2,
      },
      applications: {
        total: 10,
        byStatus: {
          APPLIED: 8,
          UNDER_REVIEW: 1,
          SHORTLISTED: 0,
          SELECTED: 1,
          REJECTED: 0,
        },
      },
      employers: {
        verification: {
          UNVERIFIED: 1,
          PENDING: 0,
          VERIFIED: 0,
          REJECTED: 0,
        },
      },
      engagement: {
        jobsWithApplications: 3,
        seekersWhoApplied: 4,
        employersWithJobs: 2,
        totalApplications: 10,
        applicationsPerApprovedJob: 2.5,
        pushUsersDistinct: 1,
        pushDeviceTokensTotal: 2,
      },
      taxonomy: {
        categoriesActive: 12,
        districts: 64,
        upazilas: 500,
        skills: 20,
        specializations: 15,
      },
    });

    const { GET } = await import("@/app/api/admin/reports/summary/route");
    const res = await GET(new Request("http://localhost/api/admin/reports/summary"));

    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: { generatedAt: string; users: { total: number } } };
    expect(body.data.generatedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(body.data.users.total).toBe(3);
    expect(fetchReportsSummaryDataMock).toHaveBeenCalledOnce();
  });
});
