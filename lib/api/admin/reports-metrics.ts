import { Prisma } from "@/lib/generated/prisma/client";

import { prisma } from "@/lib/db/prisma";

export type EngagementMetrics = {
  /** Distinct jobs that have at least one application. */
  jobsWithApplications: number;
  /** Distinct seekers who have submitted at least one application. */
  seekersWhoApplied: number;
  /** Distinct employers (profiles) with at least one non-deleted job. */
  employersWithJobs: number;
  /** Total application rows (same as applications total; useful beside distinct counts). */
  totalApplications: number;
  /**
   * Applications per approved non-deleted job. Null when there are no approved jobs
   * (avoid misleading infinity).
   */
  applicationsPerApprovedJob: number | null;
  /** Distinct users with at least one push device token registered. */
  pushUsersDistinct: number;
  /** Total push device token rows (one user may have multiple devices). */
  pushDeviceTokensTotal: number;
};

export async function fetchEngagementMetrics(
  approvedJobCount: number,
  totalApplications: number,
): Promise<EngagementMetrics> {
  const jobWhere: Prisma.JobWhereInput = { deletedAt: null };

  const [jobIdsWithApps, seekerIdsWithApps, employerIdsWithJobs, pushAgg] = await Promise.all([
    prisma.application.findMany({
      select: { jobId: true },
      distinct: ["jobId"],
    }),
    prisma.application.findMany({
      select: { seekerUserId: true },
      distinct: ["seekerUserId"],
    }),
    prisma.job.findMany({
      where: jobWhere,
      select: { employerUserId: true },
      distinct: ["employerUserId"],
    }),
    prisma.$queryRaw<Array<{ users: bigint; tokens: bigint }>>(
      Prisma.sql`
        SELECT
          COUNT(DISTINCT user_id)::bigint AS users,
          COUNT(*)::bigint AS tokens
        FROM push_device_token
      `,
    ),
  ]);

  const pushRow = pushAgg[0];
  const pushUsersDistinct = pushRow ? Number(pushRow.users) : 0;
  const pushDeviceTokensTotal = pushRow ? Number(pushRow.tokens) : 0;

  const applicationsPerApprovedJob =
    approvedJobCount > 0 ? totalApplications / approvedJobCount : null;

  return {
    jobsWithApplications: jobIdsWithApps.length,
    seekersWhoApplied: seekerIdsWithApps.length,
    employersWithJobs: employerIdsWithJobs.length,
    totalApplications,
    applicationsPerApprovedJob,
    pushUsersDistinct,
    pushDeviceTokensTotal,
  };
}
