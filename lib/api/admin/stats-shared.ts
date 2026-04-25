import { Prisma } from "@/lib/generated/prisma/client";
import {
  ApplicationStatus,
  EmployerVerificationStatus,
  JobStatus,
  UserStatus,
  UserType,
} from "@/lib/generated/prisma/enums";

import { prisma } from "@/lib/db/prisma";

/** Plan §3.11 viewer+ — all admin roles that can open analytics include these. */
export const STATS_OVERVIEW_PERMISSIONS = ["user:read", "job:read", "application:read"] as const;

const JOB_STATUSES = Object.values(JobStatus) as JobStatus[];
const APPLICATION_STATUSES = Object.values(ApplicationStatus) as ApplicationStatus[];
const USER_TYPES = Object.values(UserType) as UserType[];
const USER_STATUSES = Object.values(UserStatus) as UserStatus[];
const EMPLOYER_VERIFICATION_STATUSES = Object.values(
  EmployerVerificationStatus,
) as EmployerVerificationStatus[];

export type JobStatusCounts = Record<JobStatus, number>;
export type ApplicationStatusCounts = Record<ApplicationStatus, number>;
export type UserTypeCounts = Record<UserType, number>;
export type UserStatusCounts = Record<UserStatus, number>;
export type EmployerVerificationCounts = Record<EmployerVerificationStatus, number>;

export function zeroJobStatusCounts(): JobStatusCounts {
  return JOB_STATUSES.reduce((acc, s) => {
    acc[s] = 0;
    return acc;
  }, {} as JobStatusCounts);
}

export function zeroApplicationStatusCounts(): ApplicationStatusCounts {
  return APPLICATION_STATUSES.reduce((acc, s) => {
    acc[s] = 0;
    return acc;
  }, {} as ApplicationStatusCounts);
}

export function zeroUserTypeCounts(): UserTypeCounts {
  return USER_TYPES.reduce((acc, s) => {
    acc[s] = 0;
    return acc;
  }, {} as UserTypeCounts);
}

export function zeroUserStatusCounts(): UserStatusCounts {
  return USER_STATUSES.reduce((acc, s) => {
    acc[s] = 0;
    return acc;
  }, {} as UserStatusCounts);
}

export function zeroEmployerVerificationCounts(): EmployerVerificationCounts {
  return EMPLOYER_VERIFICATION_STATUSES.reduce((acc, s) => {
    acc[s] = 0;
    return acc;
  }, {} as EmployerVerificationCounts);
}

function utcDayString(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addUtcDays(base: Date, days: number): Date {
  const next = new Date(base.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

/** Last `dayCount` UTC calendar days including today; each entry has stable `date` + `count`. */
export function buildDailySeries(
  dayCount: number,
  countsByDay: Map<string, number>,
): { date: string; count: number }[] {
  const today = new Date();
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - (dayCount - 1));

  const out: { date: string; count: number }[] = [];
  for (let i = 0; i < dayCount; i += 1) {
    const d = addUtcDays(start, i);
    const key = utcDayString(d);
    out.push({ date: key, count: countsByDay.get(key) ?? 0 });
  }
  return out;
}

export async function fetchJobStatusCounts(): Promise<{ total: number; byStatus: JobStatusCounts }> {
  const byStatus = zeroJobStatusCounts();
  const rows = await prisma.job.groupBy({
    by: ["status"],
    where: { deletedAt: null },
    _count: { _all: true },
  });
  let total = 0;
  for (const r of rows) {
    const c = r._count._all;
    byStatus[r.status] = c;
    total += c;
  }
  return { total, byStatus };
}

export async function fetchApplicationStatusCounts(): Promise<{
  total: number;
  byStatus: ApplicationStatusCounts;
}> {
  const byStatus = zeroApplicationStatusCounts();
  const rows = await prisma.application.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  let total = 0;
  for (const r of rows) {
    const c = r._count._all;
    byStatus[r.status] = c;
    total += c;
  }
  return { total, byStatus };
}

export async function fetchUserAggregateCounts(): Promise<{
  total: number;
  byType: UserTypeCounts;
  byStatus: UserStatusCounts;
}> {
  const byType = zeroUserTypeCounts();
  const byStatus = zeroUserStatusCounts();

  const [typeRows, statusRows, total] = await Promise.all([
    prisma.$queryRaw<Array<{ role: UserType; count: bigint }>>(
      Prisma.sql`
        SELECT r AS role, COUNT(*)::bigint AS count
        FROM "user" u, unnest(u.roles) AS r
        WHERE u.deleted_at IS NULL
        GROUP BY r
      `,
    ),
    prisma.user.groupBy({
      by: ["status"],
      where: { deletedAt: null },
      _count: { _all: true },
    }),
    prisma.user.count({ where: { deletedAt: null } }),
  ]);

  for (const r of typeRows) {
    byType[r.role] = Number(r.count);
  }
  for (const r of statusRows) {
    byStatus[r.status] = r._count._all;
  }

  return { total, byType, byStatus };
}

export async function fetchEmployerVerificationCounts(): Promise<EmployerVerificationCounts> {
  const byStatus = zeroEmployerVerificationCounts();
  const rows = await prisma.employerProfile.groupBy({
    by: ["verificationStatus"],
    _count: { _all: true },
  });
  for (const r of rows) {
    byStatus[r.verificationStatus] = r._count._all;
  }
  return byStatus;
}

export async function fetchNewUserCountsByDaySince(sinceUtc: Date): Promise<Map<string, number>> {
  const rows = await prisma.$queryRaw<Array<{ d: Date; c: bigint }>>(
    Prisma.sql`
      SELECT (u.created_at AT TIME ZONE 'UTC')::date AS d, COUNT(*)::bigint AS c
      FROM "user" u
      WHERE u.deleted_at IS NULL AND u.created_at >= ${sinceUtc}
      GROUP BY 1
      ORDER BY 1
    `,
  );
  const map = new Map<string, number>();
  for (const row of rows) {
    const key = utcDayString(row.d);
    map.set(key, Number(row.c));
  }
  return map;
}

export async function countUsersCreatedBetween(start: Date, end: Date): Promise<number> {
  return prisma.user.count({
    where: {
      deletedAt: null,
      createdAt: { gte: start, lt: end },
    },
  });
}
