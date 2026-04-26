import type { Prisma } from "@/lib/generated/prisma/client";

/** Session / auth responses that may call `mapMobileAuthUserResponse`. */
export const userWithMobileProfilesInclude = {
  seekerProfile: {
    include: {
      district: { select: { nameBn: true, nameEn: true } },
      upazila: { select: { nameBn: true, nameEn: true } },
    },
  },
  employerProfile: true,
} satisfies Prisma.UserInclude;
