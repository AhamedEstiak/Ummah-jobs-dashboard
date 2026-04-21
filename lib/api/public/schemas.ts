import { z } from "zod";

import { EmploymentType } from "@/lib/generated/prisma/enums";

const employmentTypeFromQuery = z
  .string()
  .trim()
  .optional()
  .superRefine((val, ctx) => {
    if (!val) return;
    const key = val.toLowerCase().replace(/-/g, "_");
    if (key !== "full_time" && key !== "part_time" && key !== "shift") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "employment_type must be full_time, part_time, or shift.",
      });
    }
  })
  .transform((val): EmploymentType | undefined => {
    if (!val) return undefined;
    const key = val.toLowerCase().replace(/-/g, "_");
    const map: Record<string, EmploymentType> = {
      full_time: EmploymentType.FULL_TIME,
      part_time: EmploymentType.PART_TIME,
      shift: EmploymentType.SHIFT,
    };
    return map[key];
  });

/** Query params for `GET /api/v1/public/jobs` (snake_case). */
export const publicJobsListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).max(4096).optional(),
  category_id: z.string().cuid().optional(),
  district_id: z.string().cuid().optional(),
  upazila_id: z.string().cuid().optional(),
  employment_type: employmentTypeFromQuery,
  q: z.string().trim().max(200).optional(),
});

export type PublicJobsListQuery = z.infer<typeof publicJobsListQuerySchema>;

/** Same filters as list but `q` is required (search). */
export const publicJobsSearchQuerySchema = publicJobsListQuerySchema.extend({
  q: z.string().trim().min(1).max(200),
});

export type PublicJobsSearchQuery = z.infer<typeof publicJobsSearchQuerySchema>;

export const publicDistrictIdParamSchema = z.object({
  id: z.string().cuid(),
});

export const publicJobIdParamSchema = z.object({
  id: z.string().cuid(),
});
