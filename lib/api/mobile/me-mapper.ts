import type { Prisma } from "@/lib/generated/prisma/client";
import { mapEmployerMeResponse } from "@/lib/api/employer/me-mapper";
import { UserType } from "@/lib/generated/prisma/enums";

export type MeUserPayload = Prisma.UserGetPayload<{
  include: { seekerProfile: true };
}>;

export type MobileAuthUserPayload = Prisma.UserGetPayload<{
  include: { seekerProfile: true; employerProfile: true };
}>;

export function mapMobileAuthUserResponse(user: MobileAuthUserPayload) {
  if (user.userType === UserType.EMPLOYER) {
    return mapEmployerMeResponse(user);
  }
  return mapMeResponse(user as MeUserPayload);
}

export function mapMeResponse(user: MeUserPayload) {
  const p = user.seekerProfile;
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    name: user.name,
    locale: user.locale,
    user_type: "seeker" as const,
    profile: {
      full_name_bn: p?.fullNameBn ?? null,
      full_name_en: p?.fullNameEn ?? null,
      district_id: p?.districtId ?? null,
      upazila_id: p?.upazilaId ?? null,
      bio: p?.bio ?? null,
    },
  };
}
