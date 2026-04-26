import { NextResponse } from "next/server";

import { ApplicationStatus, JobStatus } from "@/lib/generated/prisma/enums";
import { requireEmployerAuth } from "@/lib/api/mobile/require-employer";
import { prisma } from "@/lib/db/prisma";

const jobOwnedByEmployer = (employerUserId: string) => ({
  employerUserId,
  deletedAt: null,
});

export async function GET(request: Request) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  const employerId = auth.ctx.user.id;
  const jobWhere = jobOwnedByEmployer(employerId);

  const [totalJobs, activeJobs, totalApplications, shortlistedApplications] = await Promise.all([
    prisma.job.count({ where: jobWhere }),
    prisma.job.count({
      where: { ...jobWhere, status: JobStatus.APPROVED },
    }),
    prisma.application.count({
      where: { job: jobWhere },
    }),
    prisma.application.count({
      where: {
        status: ApplicationStatus.SHORTLISTED,
        job: jobWhere,
      },
    }),
  ]);

  return NextResponse.json({
    data: {
      total_jobs: totalJobs,
      active_jobs: activeJobs,
      total_applications: totalApplications,
      shortlisted_applications: shortlistedApplications,
    },
  });
}
