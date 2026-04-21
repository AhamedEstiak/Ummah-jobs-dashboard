import { z } from "zod";

import { UserStatus, UserType } from "@/lib/generated/prisma/enums";

/** Query string for GET /api/admin/users */
export const listUsersQuerySchema = z
  .object({
    page: z.preprocess(
      (v) => (v === undefined || v === "" ? 1 : Number(v)),
      z.number().int().min(1),
    ),
    limit: z.preprocess(
      (v) => (v === undefined || v === "" ? 20 : Number(v)),
      z.number().int().min(1).max(100),
    ),
    userType: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? undefined : v),
      z.nativeEnum(UserType).optional(),
    ),
    status: z.preprocess(
      (v) => (v === "" || v === undefined || v === null ? undefined : v),
      z.nativeEnum(UserStatus).optional(),
    ),
    q: z
      .string()
      .max(200)
      .optional()
      .transform((s) => (s === undefined || s.trim() === "" ? undefined : s.trim())),
  })
  .strict();

/** Body for PATCH /api/admin/users/:id — profile fields only (not status; use suspend/reactivate). */
export const patchUserBodySchema = z
  .object({
    name: z
      .union([
        z
          .string()
          .max(200)
          .transform((s) => s.trim())
          .pipe(z.string().min(1).max(200)),
        z.null(),
      ])
      .optional(),
    email: z.union([z.string().email().max(320), z.null()]).optional(),
    phone: z.union([z.string().max(40), z.null()]).optional(),
    locale: z.union([z.string().max(16), z.null()]).optional(),
    image: z.union([z.string().url().max(2048), z.null()]).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const defined = Object.entries(data).filter(([, v]) => v !== undefined);
    if (defined.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "No fields to update.",
      });
    }
  });

/** Body for POST /api/admin/users — create panel admin (super_admin only). */
export const createAdminUserBodySchema = z
  .object({
    email: z
      .string()
      .email()
      .max(320)
      .transform((s) => s.trim().toLowerCase()),
    password: z.string().min(8).max(128),
    name: z
      .string()
      .max(200)
      .optional()
      .transform((s) => (s === undefined ? undefined : s.trim() || undefined)),
    roleId: z.string().min(1).max(40),
    locale: z.union([z.string().max(16), z.null()]).optional(),
  })
  .strict();

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type PatchUserBody = z.infer<typeof patchUserBodySchema>;
export type CreateAdminUserBody = z.infer<typeof createAdminUserBodySchema>;
