import { z } from "zod";

import { MobileDevicePlatform } from "@/lib/generated/prisma/enums";

export const mobileRegisterBodySchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(128),
  name: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(32).optional(),
  locale: z.enum(["bn", "en"]).optional(),
  user_type: z.enum(["seeker", "employer"]).default("seeker"),
  institution_name_bn: z.string().trim().max(500).optional(),
  institution_name_en: z.string().trim().max(500).optional(),
  institution_type: z
    .enum(["madrasa", "mosque", "school", "islamic_center", "hafez_khana", "maktab"])
    .optional(),
});

export const mobileLoginBodySchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: z.string().min(1).max(128),
  /** Landing preference only; login is not rejected if the account lacks this role. */
  user_type: z.enum(["seeker", "employer"]).optional(),
});

export const mobileActivateRoleBodySchema = z.object({
  role: z.enum(["seeker", "employer"]),
});

export const mobileRefreshBodySchema = z.object({
  refresh_token: z.string().min(1).max(4096),
});

export const mobileLogoutBodySchema = z.object({
  refresh_token: z.string().min(1).max(4096).optional(),
  revoke_all: z.boolean().optional(),
});

export const mobileDeviceTokenBodySchema = z.object({
  token: z.string().trim().min(1).max(4096),
  platform: z.enum(["android", "ios", "web"]).transform((p): MobileDevicePlatform => {
    const map = {
      android: MobileDevicePlatform.ANDROID,
      ios: MobileDevicePlatform.IOS,
      web: MobileDevicePlatform.WEB,
    } as const;
    return map[p];
  }),
});

const stringListField = z
  .array(z.string().trim().max(500))
  .max(100)
  .optional();

export const mobileMePatchBodySchema = z
  .object({
    name: z.string().trim().max(200).optional(),
    phone: z.string().trim().max(32).nullable().optional(),
    locale: z.enum(["bn", "en"]).optional(),
    full_name_bn: z.string().trim().max(200).nullable().optional(),
    full_name_en: z.string().trim().max(200).nullable().optional(),
    district_id: z.string().cuid().nullable().optional(),
    upazila_id: z.string().cuid().nullable().optional(),
    bio: z.string().max(5000).nullable().optional(),
    education: stringListField,
    skills: stringListField,
    specializations: stringListField,
    preferred_locations: stringListField,
    salary_expectation: z.string().trim().max(500).nullable().optional(),
    resume_url: z.string().trim().max(4096).nullable().optional(),
    certificate_urls: stringListField,
  })
  .strict();

export const mobileSavedJobsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).max(4096).optional(),
});

export const mobileNotificationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).max(4096).optional(),
});

export const mobileNotificationsReadBodySchema = z
  .object({
    ids: z.array(z.string().cuid()).min(1).max(100).optional(),
    mark_all: z.boolean().optional(),
  })
  .refine((v) => Boolean(v.ids?.length) || v.mark_all === true, {
    message: "Provide ids (non-empty) or mark_all: true.",
  });

export const mobileApplyBodySchema = z.object({
  cover_letter: z.string().max(10000).optional(),
});

export const mobileJobIdParamSchema = z.object({
  id: z.string().cuid(),
});

export const mobileSavedJobIdParamSchema = z.object({
  jobId: z.string().cuid(),
});
