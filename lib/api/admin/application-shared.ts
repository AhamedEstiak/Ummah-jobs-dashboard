import type { Prisma } from "@/lib/generated/prisma/client";

import { ApplicationStatus } from "@/lib/generated/prisma/enums";

/** Allowed admin-driven transitions (plan §2.5 pipeline). */
const ALLOWED_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  [ApplicationStatus.APPLIED]: [ApplicationStatus.UNDER_REVIEW, ApplicationStatus.REJECTED],
  [ApplicationStatus.UNDER_REVIEW]: [
    ApplicationStatus.SHORTLISTED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.APPLIED,
  ],
  [ApplicationStatus.SHORTLISTED]: [
    ApplicationStatus.SELECTED,
    ApplicationStatus.REJECTED,
    ApplicationStatus.UNDER_REVIEW,
  ],
  [ApplicationStatus.SELECTED]: [ApplicationStatus.REJECTED],
  [ApplicationStatus.REJECTED]: [ApplicationStatus.UNDER_REVIEW, ApplicationStatus.APPLIED],
};

export function canTransitionApplicationStatus(
  from: ApplicationStatus,
  to: ApplicationStatus,
): boolean {
  if (from === to) return false;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/** Admin UI: valid one-step targets from the current status. */
export function nextApplicationStatuses(from: ApplicationStatus): ApplicationStatus[] {
  return [...ALLOWED_TRANSITIONS[from]];
}

export const applicationListSelect = {
  id: true,
  jobId: true,
  seekerUserId: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  job: {
    select: {
      id: true,
      titleBn: true,
      titleEn: true,
      status: true,
      deletedAt: true,
      employerProfile: {
        select: {
          institutionNameBn: true,
          institutionNameEn: true,
        },
      },
    },
  },
  seeker: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      userType: true,
      status: true,
    },
  },
} satisfies Prisma.ApplicationSelect;

export const applicationDetailSelect = {
  id: true,
  jobId: true,
  seekerUserId: true,
  status: true,
  coverLetter: true,
  createdAt: true,
  updatedAt: true,
  job: {
    select: {
      id: true,
      titleBn: true,
      titleEn: true,
      status: true,
      deletedAt: true,
      employmentType: true,
      district: { select: { id: true, code: true, nameBn: true, nameEn: true } },
      upazila: { select: { id: true, code: true, nameBn: true, nameEn: true } },
      category: { select: { id: true, slug: true, nameBn: true, nameEn: true } },
      employerProfile: {
        select: {
          institutionNameBn: true,
          institutionNameEn: true,
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      },
    },
  },
  seeker: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      userType: true,
      status: true,
      createdAt: true,
    },
  },
} satisfies Prisma.ApplicationSelect;
