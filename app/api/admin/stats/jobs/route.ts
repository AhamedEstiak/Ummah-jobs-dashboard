import { NextResponse } from "next/server";
import type { Prisma } from "@/lib/generated/prisma/client";

import { EmploymentType } from "@/lib/generated/prisma/enums";

import { fetchJobStatusCounts } from "@/lib/api/admin/stats-shared";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

const EMPLOYMENT_TYPES = Object.values(EmploymentType) as EmploymentType[];

function zeroEmploymentTypeCounts(): Record<EmploymentType, number> {
  return EMPLOYMENT_TYPES.reduce((acc, t) => {
    acc[t] = 0;
    return acc;
  }, {} as Record<EmploymentType, number>);
}

export const GET = withAuth(
  async () => {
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

    return NextResponse.json({
      data: {
        total: statusBlock.total,
        byStatus: statusBlock.byStatus,
        byEmploymentType,
        featured: featuredCount,
        emergency: emergencyCount,
        savedJobs,
      },
    });
  },
  { permissions: ["job:read"] },
);
