import { z } from "zod";

import {
  AccommodationType,
  ApplicationStatus,
  EmploymentType,
  InstitutionType,
  JobStatus,
} from "@/lib/generated/prisma/enums";

const optionalCuidOrNull = z.union([z.string().cuid(), z.null()]).optional();

const employmentTypeApiSchema = z.enum(["full_time", "part_time", "shift"]).transform((v): EmploymentType => {
  const map = {
    full_time: EmploymentType.FULL_TIME,
    part_time: EmploymentType.PART_TIME,
    shift: EmploymentType.SHIFT,
  } as const;
  return map[v];
});

const accommodationTypeApiSchema = z
  .enum(["provided", "not_provided", "negotiable"])
  .transform((v): AccommodationType => {
    const map = {
      provided: AccommodationType.PROVIDED,
      not_provided: AccommodationType.NOT_PROVIDED,
      negotiable: AccommodationType.NEGOTIABLE,
    } as const;
    return map[v];
  });

const institutionTypeApiSchema = z
  .enum(["madrasa", "mosque", "school", "islamic_center", "hafez_khana", "maktab"])
  .transform((v): InstitutionType => {
    const map = {
      madrasa: InstitutionType.MADRASA,
      mosque: InstitutionType.MOSQUE,
      school: InstitutionType.SCHOOL,
      islamic_center: InstitutionType.ISLAMIC_CENTER,
      hafez_khana: InstitutionType.HAFEZ_KHANA,
      maktab: InstitutionType.MAKTAB,
    } as const;
    return map[v];
  });

export const employerMePatchBodySchema = z
  .object({
    name: z.string().trim().max(200).optional(),
    phone: z.string().trim().max(32).nullable().optional(),
    locale: z.enum(["bn", "en"]).optional(),
    institution_name_bn: z.string().trim().max(500).nullable().optional(),
    institution_name_en: z.string().trim().max(500).nullable().optional(),
    institution_type: z.union([institutionTypeApiSchema, z.null()]).optional(),
    district_id: z.string().cuid().nullable().optional(),
    upazila_id: z.string().cuid().nullable().optional(),
    address: z.string().trim().max(2000).nullable().optional(),
    contact_phone: z.string().trim().max(32).nullable().optional(),
    website: z.string().trim().max(2048).nullable().optional(),
    founded_year: z.number().int().min(1000).max(2100).nullable().optional(),
    logo_url: z.string().trim().max(2048).nullable().optional(),
    about: z.string().max(20000).nullable().optional(),
  })
  .strict();

const jobStatusFilterSchema = z
  .enum(["draft", "pending", "approved", "rejected", "closed", "expired"])
  .transform((v): JobStatus => {
    const m = {
      draft: JobStatus.DRAFT,
      pending: JobStatus.PENDING,
      approved: JobStatus.APPROVED,
      rejected: JobStatus.REJECTED,
      closed: JobStatus.CLOSED,
      expired: JobStatus.EXPIRED,
    } as const;
    return m[v];
  });

export const employerJobsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).max(4096).optional(),
  status: jobStatusFilterSchema.optional(),
});

export const employerJobCreateBodySchema = z
  .object({
    title_bn: z.string().trim().min(1).max(500),
    title_en: z.string().trim().max(500).nullable().optional(),
    description_bn: z.string().trim().min(1).max(20000),
    description_en: z.string().max(20000).nullable().optional(),
    category_id: z.string().cuid(),
    district_id: optionalCuidOrNull,
    upazila_id: optionalCuidOrNull,
    employment_type: employmentTypeApiSchema,
    accommodation_type: z.union([accommodationTypeApiSchema, z.null()]).optional(),
    is_residential: z.boolean().optional().default(false),
    salary_min: z.number().int().min(0).nullable().optional(),
    salary_max: z.number().int().min(0).nullable().optional(),
    salary_currency: z.string().trim().min(1).max(8).optional().default("BDT"),
    experience_min_years: z.number().int().min(0).max(80).nullable().optional(),
    gender_requirement: z.string().trim().max(64).nullable().optional(),
    vacancies: z.number().int().min(1).max(9999).optional().default(1),
    application_deadline: z.union([z.string().datetime(), z.null()]).optional(),
    contact_phone: z.string().trim().max(32).nullable().optional(),
    contact_email: z.union([z.string().trim().email().max(320), z.null()]).optional(),
    initial_status: z
      .enum(["draft", "pending"])
      .optional()
      .default("pending")
      .transform((v): JobStatus => (v === "draft" ? JobStatus.DRAFT : JobStatus.PENDING)),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.salary_min != null && data.salary_max != null && data.salary_min > data.salary_max) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "salary_min cannot exceed salary_max.", path: ["salary_max"] });
    }
  });

export const employerJobPatchBodySchema = z
  .object({
    title_bn: z.string().trim().min(1).max(500).optional(),
    title_en: z.union([z.string().trim().max(500), z.null()]).optional(),
    description_bn: z.string().trim().min(1).max(20000).optional(),
    description_en: z.union([z.string().max(20000), z.null()]).optional(),
    category_id: z.string().cuid().optional(),
    district_id: optionalCuidOrNull,
    upazila_id: optionalCuidOrNull,
    employment_type: employmentTypeApiSchema.optional(),
    accommodation_type: z.union([accommodationTypeApiSchema, z.null()]).optional(),
    is_residential: z.boolean().optional(),
    salary_min: z.union([z.number().int().min(0), z.null()]).optional(),
    salary_max: z.union([z.number().int().min(0), z.null()]).optional(),
    salary_currency: z.string().trim().min(1).max(8).optional(),
    experience_min_years: z.union([z.number().int().min(0).max(80), z.null()]).optional(),
    gender_requirement: z.union([z.string().trim().max(64), z.null()]).optional(),
    vacancies: z.number().int().min(1).max(9999).optional(),
    application_deadline: z.union([z.string().datetime(), z.null()]).optional(),
    contact_phone: z.union([z.string().trim().max(32), z.null()]).optional(),
    contact_email: z.union([z.string().trim().email().max(320), z.null()]).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.salary_min != null && data.salary_max != null && data.salary_min > data.salary_max) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "salary_min cannot exceed salary_max.", path: ["salary_max"] });
    }
  });

const applicationStatusFilterSchema = z
  .enum(["applied", "under_review", "shortlisted", "selected", "rejected"])
  .transform((v): ApplicationStatus => {
    const m = {
      applied: ApplicationStatus.APPLIED,
      under_review: ApplicationStatus.UNDER_REVIEW,
      shortlisted: ApplicationStatus.SHORTLISTED,
      selected: ApplicationStatus.SELECTED,
      rejected: ApplicationStatus.REJECTED,
    } as const;
    return m[v];
  });

export const employerApplicationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).max(4096).optional(),
  job_id: z.string().cuid().optional(),
  status: applicationStatusFilterSchema.optional(),
});

export const employerApplicationPatchBodySchema = z
  .object({
    status: applicationStatusFilterSchema,
  })
  .strict();

export const employerVerifyBodySchema = z
  .object({
    document_urls: z.array(z.string().trim().url().max(2048)).min(1).max(20),
    notes: z.string().trim().max(5000).optional(),
  })
  .strict();

const allowedVerificationMimeType = z.enum([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

export const employerVerifyPresignBodySchema = z
  .object({
    file_name: z.string().trim().min(3).max(255),
    content_type: allowedVerificationMimeType,
  })
  .strict();

export const employerJobIdParamSchema = z.object({
  id: z.string().cuid(),
});

export const employerApplicationIdParamSchema = z.object({
  id: z.string().cuid(),
});
