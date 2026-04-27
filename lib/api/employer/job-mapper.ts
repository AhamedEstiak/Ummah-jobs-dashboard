import type { Prisma } from "@/lib/generated/prisma/client";
import { AccommodationType, EmploymentType, JobStatus } from "@/lib/generated/prisma/enums";

const employerJobListSelect = {
  id: true,
  titleBn: true,
  titleEn: true,
  status: true,
  employmentType: true,
  accommodationType: true,
  isResidential: true,
  salaryMin: true,
  salaryMax: true,
  salaryCurrency: true,
  postedAt: true,
  approvedAt: true,
  applicationDeadline: true,
  vacancies: true,
  moderationRejectionReason: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, slug: true, nameBn: true, nameEn: true } },
  district: { select: { id: true, nameBn: true, nameEn: true } },
  upazila: { select: { id: true, nameBn: true, nameEn: true } },
} satisfies Prisma.JobSelect;

export { employerJobListSelect };

export type EmployerJobListRow = Prisma.JobGetPayload<{ select: typeof employerJobListSelect }>;

const employerJobDetailSelect = {
  ...employerJobListSelect,
  descriptionBn: true,
  descriptionEn: true,
  experienceMinYears: true,
  genderRequirement: true,
  contactPhone: true,
  contactEmail: true,
  isFeatured: true,
  isEmergency: true,
} satisfies Prisma.JobSelect;

export { employerJobDetailSelect };

export type EmployerJobDetailRow = Prisma.JobGetPayload<{ select: typeof employerJobDetailSelect }>;

function employmentTypeToApi(value: EmploymentType): string {
  return value.toLowerCase();
}

function jobStatusToApi(value: JobStatus): string {
  return value.toLowerCase();
}

function accommodationTypeToApi(value: AccommodationType | null): string | null {
  return value ? value.toLowerCase() : null;
}

export function mapEmployerJobSummary(row: EmployerJobListRow) {
  return {
    id: row.id,
    title_bn: row.titleBn,
    title_en: row.titleEn,
    status: jobStatusToApi(row.status),
    employment_type: employmentTypeToApi(row.employmentType),
    accommodation_type: accommodationTypeToApi(row.accommodationType),
    is_residential: row.isResidential,
    salary_min: row.salaryMin,
    salary_max: row.salaryMax,
    salary_currency: row.salaryCurrency,
    posted_at: row.postedAt?.toISOString() ?? null,
    approved_at: row.approvedAt?.toISOString() ?? null,
    application_deadline: row.applicationDeadline?.toISOString() ?? null,
    vacancies: row.vacancies,
    moderation_rejection_reason: row.moderationRejectionReason,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    category_id: row.category?.id ?? null,
    district_id: row.district?.id ?? null,
    upazila_id: row.upazila?.id ?? null,
    category: row.category
      ? {
          id: row.category.id,
          slug: row.category.slug,
          name_bn: row.category.nameBn,
          name_en: row.category.nameEn,
        }
      : null,
    location: {
      district_id: row.district?.id ?? null,
      upazila_id: row.upazila?.id ?? null,
      district_bn: row.district?.nameBn ?? null,
      district_en: row.district?.nameEn ?? null,
      upazila_bn: row.upazila?.nameBn ?? null,
      upazila_en: row.upazila?.nameEn ?? null,
    },
  };
}

export function mapEmployerJobDetail(row: EmployerJobDetailRow) {
  const base = mapEmployerJobSummary(row);
  return {
    ...base,
    description_bn: row.descriptionBn,
    description_en: row.descriptionEn,
    experience_min_years: row.experienceMinYears,
    gender_requirement: row.genderRequirement,
    contact_phone: row.contactPhone,
    contact_email: row.contactEmail,
    is_featured: row.isFeatured,
    is_emergency: row.isEmergency,
  };
}
