import { z } from "zod";

import { ApplicationStatus } from "@/lib/generated/prisma/enums";

export const listApplicationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.nativeEnum(ApplicationStatus).optional(),
  jobId: z.string().cuid().optional(),
  /** Case-insensitive match on job title (English or Bengali). */
  jobQ: z.string().trim().max(200).optional(),
  seekerUserId: z.string().cuid().optional(),
  q: z.string().trim().max(200).optional(),
});

export type ListApplicationsQuery = z.infer<typeof listApplicationsQuerySchema>;

export const patchApplicationStatusBodySchema = z.object({
  status: z.nativeEnum(ApplicationStatus),
});

export type PatchApplicationStatusBody = z.infer<typeof patchApplicationStatusBodySchema>;
