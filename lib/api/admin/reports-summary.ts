import type { Prisma } from "@/lib/generated/prisma/client";
import { EmploymentType, JobStatus } from "@/lib/generated/prisma/enums";

import { fetchEngagementMetrics } from "@/lib/api/admin/reports-metrics";
import {
  buildDailySeries,
  countUsersCreatedBetween,
  fetchApplicationStatusCounts,
  fetchEmployerVerificationCounts,
  fetchJobStatusCounts,
  fetchNewUserCountsByDaySince,
  fetchUserAggregateCounts,
} from "@/lib/api/admin/stats-shared";
import { prisma } from "@/lib/db/prisma";

const EMPLOYMENT_TYPES = Object.values(EmploymentType) as EmploymentType[];

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function zeroEmploymentTypeCounts(): Record<EmploymentType, number> {
  return EMPLOYMENT_TYPES.reduce((acc, t) => {
    acc[t] = 0;
    return acc;
  }, {} as Record<EmploymentType, number>);
}

export type ReportsTaxonomyCounts = {
  categoriesActive: number;
  districts: number;
  upazilas: number;
  skills: number;
  specializations: number;
};

export type ReportsSummaryPayload = {
  generatedAt: string;
  users: {
    total: number;
    byType: Awaited<ReturnType<typeof fetchUserAggregateCounts>>["byType"];
    byStatus: Awaited<ReturnType<typeof fetchUserAggregateCounts>>["byStatus"];
    newUsers: { last7Days: number; last30Days: number };
    registrationsLast30Days: { date: string; count: number }[];
  };
  jobs: {
    total: number;
    byStatus: Awaited<ReturnType<typeof fetchJobStatusCounts>>["byStatus"];
    byEmploymentType: Record<EmploymentType, number>;
    featured: number;
    emergency: number;
    savedJobs: number;
  };
  applications: {
    total: number;
    byStatus: Awaited<ReturnType<typeof fetchApplicationStatusCounts>>["byStatus"];
  };
  employers: {
    verification: Awaited<ReturnType<typeof fetchEmployerVerificationCounts>>;
  };
  engagement: Awaited<ReturnType<typeof fetchEngagementMetrics>>;
  taxonomy: ReportsTaxonomyCounts;
};

async function fetchJobsListingBlock(): Promise<ReportsSummaryPayload["jobs"]> {
  const baseWhere: Prisma.JobWhereInput = { deletedAt: null };
  const [statusBlock, employmentRows, featuredCount, emergencyCount, savedJobs] =
    await Promise.all([
      fetchJobStatusCounts(),
      prisma.job.groupBy({
        by: ["employmentType"],
        where: baseWhere,
        _count: { _all: true },
      }),
      prisma.job.count({ where: { ...baseWhere, isFeatured: true } }),
      prisma.job.count({ where: { ...baseWhere, isEmergency: true } }),
      prisma.savedJob.count(),
    ]);

  const byEmploymentType = zeroEmploymentTypeCounts();
  for (const r of employmentRows) {
    byEmploymentType[r.employmentType] = r._count._all;
  }

  return {
    total: statusBlock.total,
    byStatus: statusBlock.byStatus,
    byEmploymentType,
    featured: featuredCount,
    emergency: emergencyCount,
    savedJobs,
  };
}

async function fetchTaxonomyCounts(): Promise<ReportsTaxonomyCounts> {
  const [categoriesActive, districts, upazilas, skills, specializations] = await Promise.all([
    prisma.category.count({ where: { archivedAt: null } }),
    prisma.district.count(),
    prisma.upazila.count(),
    prisma.skill.count(),
    prisma.specialization.count(),
  ]);
  return { categoriesActive, districts, upazilas, skills, specializations };
}

/** Single payload for the admin Reports page and `GET /api/admin/reports/summary`. */
export async function fetchReportsSummaryData(): Promise<ReportsSummaryPayload> {
  const now = new Date();
  const todayStart = startOfUtcDay(now);
  const day30Start = new Date(todayStart);
  day30Start.setUTCDate(day30Start.getUTCDate() - 29);
  const day7Start = new Date(todayStart);
  day7Start.setUTCDate(day7Start.getUTCDate() - 6);
  const nextDay = new Date(todayStart);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  const [
    userSummary,
    last30DaysMap,
    newLast7Days,
    newLast30Days,
    jobsBlock,
    applicationBlock,
    employerVerification,
    taxonomy,
  ] = await Promise.all([
    fetchUserAggregateCounts(),
    fetchNewUserCountsByDaySince(day30Start),
    countUsersCreatedBetween(day7Start, nextDay),
    countUsersCreatedBetween(day30Start, nextDay),
    fetchJobsListingBlock(),
    fetchApplicationStatusCounts(),
    fetchEmployerVerificationCounts(),
    fetchTaxonomyCounts(),
  ]);

  const approvedJobCount = jobsBlock.byStatus[JobStatus.APPROVED] ?? 0;
  const engagement = await fetchEngagementMetrics(
    approvedJobCount,
    applicationBlock.total,
  );

  return {
    generatedAt: now.toISOString(),
    users: {
      total: userSummary.total,
      byType: userSummary.byType,
      byStatus: userSummary.byStatus,
      newUsers: { last7Days: newLast7Days, last30Days: newLast30Days },
      registrationsLast30Days: buildDailySeries(30, last30DaysMap),
    },
    jobs: jobsBlock,
    applications: {
      total: applicationBlock.total,
      byStatus: applicationBlock.byStatus,
    },
    employers: { verification: employerVerification },
    engagement,
    taxonomy,
  };
}
