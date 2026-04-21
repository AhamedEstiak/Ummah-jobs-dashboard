import { headers } from "next/headers";

import type { ApplicationStatus, UserStatus, UserType } from "@/lib/generated/prisma/enums";
import type { EmployerVerificationCounts, JobStatusCounts } from "@/lib/api/admin/stats-shared";

export type StatsOverviewPayload = {
  users: {
    total: number;
    byType: Record<UserType, number>;
    byStatus: Record<UserStatus, number>;
  };
  jobs: {
    total: number;
    byStatus: JobStatusCounts;
  };
  applications: {
    total: number;
    byStatus: Record<ApplicationStatus, number>;
  };
  employers: {
    verification: EmployerVerificationCounts;
  };
};

export type StatsJobsPayload = {
  total: number;
  byStatus: JobStatusCounts;
  byEmploymentType: Record<string, number>;
  featured: number;
  emergency: number;
  savedJobs: number;
};

export type StatsApplicationsPayload = {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
};

export type StatsUsersPayload = {
  summary: StatsOverviewPayload["users"];
  newUsers: { last7Days: number; last30Days: number };
  registrationsLast30Days: { date: string; count: number }[];
};

export type StatsEndpointError = { path: string; status: number };

function originFromHeaders(headerList: Headers): string {
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  if (host) {
    const proto = headerList.get("x-forwarded-proto") ?? "http";
    return `${proto}://${host}`;
  }
  return process.env.NEXTAUTH_URL ?? "http://localhost:3000";
}

async function getJsonData<T>(origin: string, path: string, cookie: string) {
  const res = await fetch(`${origin}${path}`, {
    headers: { cookie },
    cache: "no-store",
  });
  if (!res.ok) {
    return { ok: false as const, status: res.status, data: null };
  }
  const body = (await res.json()) as { data: T };
  return { ok: true as const, status: res.status, data: body.data };
}

export async function fetchAdminStatsFromApi(): Promise<{
  overview: StatsOverviewPayload | null;
  jobs: StatsJobsPayload | null;
  applications: StatsApplicationsPayload | null;
  users: StatsUsersPayload | null;
  errors: StatsEndpointError[];
}> {
  const headerList = await headers();
  const cookie = headerList.get("cookie") ?? "";
  const origin = originFromHeaders(headerList);

  const paths = {
    overview: "/api/admin/stats/overview",
    jobs: "/api/admin/stats/jobs",
    applications: "/api/admin/stats/applications",
    users: "/api/admin/stats/users",
  } as const;

  const [overviewRes, jobsRes, applicationsRes, usersRes] = await Promise.all([
    getJsonData<StatsOverviewPayload>(origin, paths.overview, cookie),
    getJsonData<StatsJobsPayload>(origin, paths.jobs, cookie),
    getJsonData<StatsApplicationsPayload>(origin, paths.applications, cookie),
    getJsonData<StatsUsersPayload>(origin, paths.users, cookie),
  ]);

  const errors: StatsEndpointError[] = [];
  if (!overviewRes.ok) errors.push({ path: paths.overview, status: overviewRes.status });
  if (!jobsRes.ok) errors.push({ path: paths.jobs, status: jobsRes.status });
  if (!applicationsRes.ok) errors.push({ path: paths.applications, status: applicationsRes.status });
  if (!usersRes.ok) errors.push({ path: paths.users, status: usersRes.status });

  return {
    overview: overviewRes.ok ? overviewRes.data : null,
    jobs: jobsRes.ok ? jobsRes.data : null,
    applications: applicationsRes.ok ? applicationsRes.data : null,
    users: usersRes.ok ? usersRes.data : null,
    errors,
  };
}
