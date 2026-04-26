import { EmployerVerificationStatus, JobStatus } from "@/lib/generated/prisma/enums";

import { prisma } from "@/lib/db/prisma";

/** Command-center metrics only — no overlap with the analytics Reports page. */
export type DashboardOperationalSnapshot = {
  pendingJobsModeration: number;
  pendingInstitutionVerification: number;
};

export async function fetchDashboardOperationalSnapshot(): Promise<DashboardOperationalSnapshot> {
  const [pendingJobsModeration, pendingInstitutionVerification] = await Promise.all([
    prisma.job.count({
      where: { deletedAt: null, status: JobStatus.PENDING },
    }),
    prisma.employerProfile.count({
      where: { verificationStatus: EmployerVerificationStatus.PENDING },
    }),
  ]);
  return { pendingJobsModeration, pendingInstitutionVerification };
}
