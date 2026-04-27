import type { Prisma } from "@/lib/generated/prisma/client";
import {
  EmployerVerificationStatus,
  EmploymentType,
  JobStatus,
} from "@/lib/generated/prisma/enums";

import { encodeJobFeedCursor, type JobFeedCursor } from "./cursor";
import type { PublicJobsListQuery } from "./schemas";

export const publicJobListWhere: Prisma.JobWhereInput = {
  deletedAt: null,
  status: JobStatus.APPROVED,
  approvedAt: { not: null },
};

export const publicJobListSelect = {
  id: true,
  titleBn: true,
  titleEn: true,
  employmentType: true,
  accommodationType: true,
  isResidential: true,
  salaryMin: true,
  salaryMax: true,
  salaryCurrency: true,
  postedAt: true,
  approvedAt: true,
  createdAt: true,
  applicationDeadline: true,
  employerUserId: true,
  category: { select: { id: true, slug: true, nameBn: true, nameEn: true } },
  district: { select: { id: true, nameBn: true, nameEn: true } },
  upazila: { select: { id: true, nameBn: true, nameEn: true } },
  employerProfile: {
    select: {
      logoUrl: true,
      verificationStatus: true,
      verifiedAt: true,
      institutionNameBn: true,
      institutionNameEn: true,
    },
  },
} satisfies Prisma.JobSelect;

export type PublicJobListRow = Prisma.JobGetPayload<{ select: typeof publicJobListSelect }>;

export const publicJobDetailSelect = {
  ...publicJobListSelect,
  descriptionBn: true,
  descriptionEn: true,
  experienceMinYears: true,
  genderRequirement: true,
  vacancies: true,
  applicationDeadline: true,
  contactPhone: true,
  contactEmail: true,
  isFeatured: true,
  isEmergency: true,
  updatedAt: true,
} satisfies Prisma.JobSelect;

export type PublicJobDetailRow = Prisma.JobGetPayload<{ select: typeof publicJobDetailSelect }>;

function employmentTypeToApi(value: EmploymentType): string {
  return value.toLowerCase();
}

function imageDto(url: string | null | undefined) {
  if (!url) {
    return {
      url: null as string | null,
      width: null as number | null,
      height: null as number | null,
      blurhash: null as string | null,
    };
  }
  return { url, width: null as number | null, height: null as number | null, blurhash: null as string | null };
}

function institutionVerified(row: PublicJobListRow["employerProfile"]): boolean {
  return (
    row?.verificationStatus === EmployerVerificationStatus.VERIFIED && row.verifiedAt != null
  );
}

export function mapPublicJobListItem(row: PublicJobListRow) {
  const ep = row.employerProfile;
  return {
    id: row.id,
    title_bn: row.titleBn,
    title_en: row.titleEn,
    institution: {
      id: row.employerUserId,
      name_bn: ep?.institutionNameBn ?? null,
      name_en: ep?.institutionNameEn ?? null,
      verified: institutionVerified(ep),
    },
    location: {
      district_bn: row.district?.nameBn ?? null,
      district_en: row.district?.nameEn ?? null,
      upazila_bn: row.upazila?.nameBn ?? null,
      upazila_en: row.upazila?.nameEn ?? null,
    },
    category: row.category
      ? {
          id: row.category.id,
          slug: row.category.slug,
          name_bn: row.category.nameBn,
          name_en: row.category.nameEn,
        }
      : null,
    salary_min: row.salaryMin,
    salary_max: row.salaryMax,
    salary_currency: row.salaryCurrency,
    employment_type: employmentTypeToApi(row.employmentType),
    accommodation_type: row.accommodationType?.toLowerCase() ?? null,
    is_residential: row.isResidential,
    posted_at: (row.postedAt ?? row.approvedAt ?? row.createdAt).toISOString(),
    application_deadline: row.applicationDeadline?.toISOString() ?? null,
    is_saved: false,
    thumbnail: imageDto(ep?.logoUrl),
  };
}

export function mapPublicJobDetail(row: PublicJobDetailRow) {
  const base = mapPublicJobListItem(row);
  return {
    ...base,
    description_bn: row.descriptionBn,
    description_en: row.descriptionEn,
    experience_min_years: row.experienceMinYears,
    gender_requirement: row.genderRequirement,
    vacancies: row.vacancies,
    application_deadline: row.applicationDeadline?.toISOString() ?? null,
    contact_phone: row.contactPhone,
    contact_email: row.contactEmail,
    is_featured: row.isFeatured,
    is_emergency: row.isEmergency,
    approved_at: row.approvedAt?.toISOString() ?? null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

export function jobFeedCursorFromRow(row: {
  approvedAt: Date | null;
  createdAt: Date;
  id: string;
}): JobFeedCursor {
  const approvedAt = row.approvedAt ?? row.createdAt;
  return {
    approvedAt: approvedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    id: row.id,
  };
}

export function buildPublicJobsWhere(
  filters: Pick<
    PublicJobsListQuery,
    "category_id" | "district_id" | "upazila_id" | "employment_type" | "q"
  >,
  cursor: JobFeedCursor | null,
): Prisma.JobWhereInput {
  const textFilter: Prisma.JobWhereInput | null = filters.q
    ? {
        OR: [
          { titleBn: { contains: filters.q, mode: "insensitive" } },
          { titleEn: { contains: filters.q, mode: "insensitive" } },
          { descriptionBn: { contains: filters.q, mode: "insensitive" } },
          { descriptionEn: { contains: filters.q, mode: "insensitive" } },
        ],
      }
    : null;

  const cursorWhere: Prisma.JobWhereInput | null = cursor
    ? {
        OR: [
          { approvedAt: { lt: new Date(cursor.approvedAt) } },
          {
            AND: [
              { approvedAt: new Date(cursor.approvedAt) },
              { createdAt: { lt: new Date(cursor.createdAt) } },
            ],
          },
          {
            AND: [
              { approvedAt: new Date(cursor.approvedAt) },
              { createdAt: new Date(cursor.createdAt) },
              { id: { lt: cursor.id } },
            ],
          },
        ],
      }
    : null;

  return {
    AND: [
      publicJobListWhere,
      ...(filters.category_id ? [{ categoryId: filters.category_id }] : []),
      ...(filters.district_id ? [{ districtId: filters.district_id }] : []),
      ...(filters.upazila_id ? [{ upazilaId: filters.upazila_id }] : []),
      ...(filters.employment_type ? [{ employmentType: filters.employment_type }] : []),
      ...(textFilter ? [textFilter] : []),
      ...(cursorWhere ? [cursorWhere] : []),
    ],
  };
}

export function nextCursorFromRows(rows: { approvedAt: Date | null; createdAt: Date; id: string }[]) {
  const last = rows[rows.length - 1];
  if (!last) return null;
  return encodeJobFeedCursor(jobFeedCursorFromRow(last));
}
