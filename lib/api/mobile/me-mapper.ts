import type { Prisma } from "@/lib/generated/prisma/client";
import { mapEmployerMeResponse } from "@/lib/api/employer/me-mapper";
import { UserType } from "@/lib/generated/prisma/enums";

import type { ApiRole } from "./pick-active-role";
import { legacyUserType, userRolesToApi } from "./pick-active-role";

export type MeUserPayload = Prisma.UserGetPayload<{
  include: { seekerProfile: true };
}>;

export type MobileAuthUserPayload = Prisma.UserGetPayload<{
  include: { seekerProfile: true; employerProfile: true };
}>;

export function mapMobileAuthUserResponse(user: MobileAuthUserPayload, activeRole: ApiRole) {
  const roles = userRolesToApi(user.roles);
  const legacy = legacyUserType(user.roles);
  const extra = { roles, user_type: legacy, active_role: activeRole } as const;

  if (activeRole === "employer") {
    return { ...mapEmployerMeResponse(user), ...extra };
  }
  return { ...mapMeResponse(user as MeUserPayload), ...extra };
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
    roles: userRolesToApi(user.roles),
    profile: {
      full_name_bn: p?.fullNameBn ?? null,
      full_name_en: p?.fullNameEn ?? null,
      district_id: p?.districtId ?? null,
      upazila_id: p?.upazilaId ?? null,
      bio: p?.bio ?? null,
    },
  };
}

/** Lightweight hydration for mobile bootstrap (no nested profile blocks). */
export function mapMeSummaryResponse(user: MobileAuthUserPayload) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    locale: user.locale,
    roles: userRolesToApi(user.roles),
    user_type: legacyUserType(user.roles),
  };
}

export function userHasMobileRole(user: { roles: UserType[] }, role: ApiRole) {
  const t = role === "employer" ? UserType.EMPLOYER : UserType.SEEKER;
  return user.roles.includes(t);
}
