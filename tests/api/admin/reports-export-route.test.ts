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

const minimalReport = {
  generatedAt: "2026-01-01T00:00:00.000Z",
  users: {
    total: 1,
    byType: { SEEKER: 1, EMPLOYER: 0, ADMIN: 0 },
    byStatus: { ACTIVE: 1, SUSPENDED: 0, BANNED: 0, PENDING: 0 },
    newUsers: { last7Days: 0, last30Days: 0 },
    registrationsLast30Days: [],
  },
  jobs: {
    total: 1,
    byStatus: {
      DRAFT: 0,
      PENDING: 0,
      APPROVED: 1,
      REJECTED: 0,
      CLOSED: 0,
      EXPIRED: 0,
    },
    byEmploymentType: { FULL_TIME: 1, PART_TIME: 0, SHIFT: 0 },
    featured: 0,
    emergency: 0,
    savedJobs: 0,
  },
  applications: {
    total: 0,
    byStatus: {
      APPLIED: 0,
      UNDER_REVIEW: 0,
      SHORTLISTED: 0,
      SELECTED: 0,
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
    jobsWithApplications: 0,
    seekersWhoApplied: 0,
    employersWithJobs: 1,
    totalApplications: 0,
    applicationsPerApprovedJob: 0,
    pushUsersDistinct: 0,
    pushDeviceTokensTotal: 0,
  },
  taxonomy: {
    categoriesActive: 1,
    districts: 1,
    upazilas: 1,
    skills: 0,
    specializations: 0,
  },
};

describe("GET /api/admin/reports/export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchReportsSummaryDataMock.mockResolvedValue(minimalReport);
  });

  it("returns 401 when there is no session", async () => {
    getServerSessionMock.mockResolvedValue(null);

    const { GET } = await import("@/app/api/admin/reports/export/route");
    const res = await GET(new Request("http://localhost/api/admin/reports/export?format=csv"));

    expect(res.status).toBe(401);
    expect(fetchReportsSummaryDataMock).not.toHaveBeenCalled();
  });

  it("returns 403 when the user lacks report:export", async () => {
    getServerSessionMock.mockResolvedValue({
      user: { id: "user_1", roles: ["moderator"] },
    });
    hasPermissionMock.mockResolvedValue(false);

    const { GET } = await import("@/app/api/admin/reports/export/route");
    const res = await GET(new Request("http://localhost/api/admin/reports/export?format=csv"));

    expect(res.status).toBe(403);
    expect(fetchReportsSummaryDataMock).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid format", async () => {
    getServerSessionMock.mockResolvedValue({
      user: { id: "user_2", roles: ["viewer"] },
    });
    hasPermissionMock.mockResolvedValue(true);

    const { GET } = await import("@/app/api/admin/reports/export/route");
    const res = await GET(new Request("http://localhost/api/admin/reports/export?format=xml"));

    expect(res.status).toBe(400);
    expect(fetchReportsSummaryDataMock).not.toHaveBeenCalled();
  });

  it("returns CSV attachment when format=csv and scope=engagement", async () => {
    getServerSessionMock.mockResolvedValue({
      user: { id: "user_2", roles: ["viewer"] },
    });
    hasPermissionMock.mockResolvedValue(true);

    const { GET } = await import("@/app/api/admin/reports/export/route");
    const res = await GET(
      new Request("http://localhost/api/admin/reports/export?format=csv&scope=engagement"),
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(res.headers.get("Content-Disposition")).toContain("attachment");
    expect(res.headers.get("Content-Disposition")).toContain("engagement");
    const text = await res.text();
    expect(text).toContain("key,value");
    expect(text).toContain("engagement.jobsWithApplications");
    expect(text).not.toContain("users.total");
    expect(fetchReportsSummaryDataMock).toHaveBeenCalledOnce();
  });

  it("returns JSON attachment when format=json", async () => {
    getServerSessionMock.mockResolvedValue({
      user: { id: "user_2", roles: ["viewer"] },
    });
    hasPermissionMock.mockResolvedValue(true);

    const { GET } = await import("@/app/api/admin/reports/export/route");
    const res = await GET(new Request("http://localhost/api/admin/reports/export?format=json&scope=full"));

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("application/json");
    const body = (await res.json()) as { users: { total: number } };
    expect(body.users.total).toBe(1);
  });
});
