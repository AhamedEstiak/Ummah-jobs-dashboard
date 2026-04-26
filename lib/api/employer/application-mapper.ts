import type { Prisma } from "@/lib/generated/prisma/client";
import type { ApplicationStatus } from "@/lib/generated/prisma/enums";

import { employerJobListSelect, mapEmployerJobSummary } from "@/lib/api/employer/job-mapper";
import {
  mergeSeekerProfileWithSnapshot,
  seekerProfileToApiDto,
  type SeekerProfileRow,
} from "@/lib/api/mobile/seeker-profile-dto";

export const employerApplicationListSelect = {
  id: true,
  status: true,
  coverLetter: true,
  createdAt: true,
  updatedAt: true,
  applicationSnapshot: true,
  job: { select: employerJobListSelect },
  seeker: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      seekerProfile: {
        select: {
          fullNameBn: true,
          fullNameEn: true,
          districtId: true,
          upazilaId: true,
          bio: true,
          education: true,
          skills: true,
          specializations: true,
          preferredLocations: true,
          salaryExpectation: true,
          resumeUrl: true,
          certificateUrls: true,
          district: {
            select: {
              nameBn: true,
              nameEn: true,
            },
          },
          upazila: {
            select: {
              nameBn: true,
              nameEn: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.ApplicationSelect;

export type EmployerApplicationListRow = Prisma.ApplicationGetPayload<{
  select: typeof employerApplicationListSelect;
}>;

function applicationStatusToApi(status: ApplicationStatus): string {
  return status.toLowerCase();
}

export function mapEmployerApplicationApiRow(row: EmployerApplicationListRow) {
  const live = seekerProfileToApiDto(row.seeker.seekerProfile as unknown as SeekerProfileRow);
  const profile = mergeSeekerProfileWithSnapshot(live, row.applicationSnapshot);
  return {
    id: row.id,
    status: applicationStatusToApi(row.status),
    cover_letter: row.coverLetter,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    job: mapEmployerJobSummary(row.job),
    seeker: {
      id: row.seeker.id,
      name: row.seeker.name,
      email: row.seeker.email,
      phone: row.seeker.phone,
      profile,
    },
  };
}
