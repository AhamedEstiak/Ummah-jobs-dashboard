import { z } from "zod";

import {
  EmployerVerificationStatus,
  InstitutionType,
} from "@/lib/generated/prisma/enums";

export const listInstitutionsQuerySchema = z
  .object({
    page: z.preprocess(
      (v) => (v === undefined || v === "" ? 1 : Number(v)),
      z.number().int().min(1),
    ),
    limit: z.preprocess(
      (v) => (v === undefined || v === "" ? 20 : Number(v)),
      z.number().int().min(1).max(100),
    ),
    verificationStatus: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? undefined : v),
      z.nativeEnum(EmployerVerificationStatus).optional(),
    ),
    q: z
      .string()
      .max(200)
      .optional()
      .transform((s) => (s === undefined || s.trim() === "" ? undefined : s.trim())),
  })
  .strict();

const optionalTrimmedString = z
  .union([
    z.string().max(500).transform((s) => s.trim()).pipe(z.string().min(1).max(500)),
    z.null(),
  ])
  .optional();

const optionalText = z
  .union([
    z.string().max(8000).transform((s) => s.trim()).pipe(z.string().min(1).max(8000)),
    z.null(),
  ])
  .optional();

/** Body for PATCH /api/admin/institutions/:id — profile fields only (not verification status). */
export const patchInstitutionBodySchema = z
  .object({
    institutionNameBn: optionalTrimmedString,
    institutionNameEn: optionalTrimmedString,
    institutionType: z.union([z.nativeEnum(InstitutionType), z.null()]).optional(),
    districtId: z.union([z.string().cuid(), z.null()]).optional(),
    upazilaId: z.union([z.string().cuid(), z.null()]).optional(),
    address: optionalText,
    contactPhone: z.union([z.string().max(40).trim(), z.null()]).optional(),
    website: z.union([z.string().url().max(2048), z.null()]).optional(),
    foundedYear: z.union([z.number().int().min(1000).max(2100), z.null()]).optional(),
    logoUrl: z.union([z.string().url().max(2048), z.null()]).optional(),
    about: optionalText,
  })
  .strict();

export const rejectInstitutionVerificationBodySchema = z
  .object({
    reason: z
      .string()
      .min(1, "Reason is required.")
      .max(2000)
      .transform((s) => s.trim()),
  })
  .strict();
