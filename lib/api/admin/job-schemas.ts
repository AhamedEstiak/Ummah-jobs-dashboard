import { z } from "zod";

import { AccommodationType, EmploymentType, JobStatus } from "@/lib/generated/prisma/enums";

export const listJobsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.nativeEnum(JobStatus).optional(),
  categoryId: z.string().cuid().optional(),
  districtId: z.string().cuid().optional(),
  upazilaId: z.string().cuid().optional(),
  employmentType: z.nativeEnum(EmploymentType).optional(),
  q: z.string().trim().max(200).optional(),
});

export type ListJobsQuery = z.infer<typeof listJobsQuerySchema>;

const optionalCuidOrNull = z.union([z.string().cuid(), z.null()]).optional();

export const patchJobBodySchema = z
  .object({
    titleBn: z.string().min(1).max(500).optional(),
    titleEn: z.union([z.string().max(500), z.null()]).optional(),
    descriptionBn: z.string().min(1).max(20000).optional(),
    descriptionEn: z.union([z.string().max(20000), z.null()]).optional(),
    categoryId: z.string().cuid().optional(),
    districtId: optionalCuidOrNull,
    upazilaId: optionalCuidOrNull,
    employmentType: z.nativeEnum(EmploymentType).optional(),
    accommodationType: z.union([z.nativeEnum(AccommodationType), z.null()]).optional(),
    isResidential: z.boolean().optional(),
    salaryMin: z.union([z.number().int().min(0), z.null()]).optional(),
    salaryMax: z.union([z.number().int().min(0), z.null()]).optional(),
    salaryCurrency: z.string().trim().min(1).max(8).optional(),
    experienceMinYears: z.union([z.number().int().min(0).max(80), z.null()]).optional(),
    genderRequirement: z.union([z.string().max(64), z.null()]).optional(),
    vacancies: z.number().int().min(1).max(9999).optional(),
    applicationDeadline: z.union([z.string().datetime(), z.null()]).optional(),
    contactPhone: z.union([z.string().max(32), z.null()]).optional(),
    contactEmail: z.union([z.string().email().max(320), z.null()]).optional(),
    isFeatured: z.boolean().optional(),
    isEmergency: z.boolean().optional(),
    postedAt: z.union([z.string().datetime(), z.null()]).optional(),
    status: z.nativeEnum(JobStatus).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === JobStatus.APPROVED || data.status === JobStatus.REJECTED) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Use POST /api/admin/jobs/:id/approve or /reject for moderation outcomes.",
        path: ["status"],
      });
    }
  });

export const rejectJobBodySchema = z.object({
  reason: z.string().trim().min(1).max(8000),
});
