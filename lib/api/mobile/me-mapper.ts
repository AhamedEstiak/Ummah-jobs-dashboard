import type { Prisma } from "@/lib/generated/prisma/client";
import { mapEmployerMeResponse } from "@/lib/api/employer/me-mapper";
import { UserType } from "@/lib/generated/prisma/enums";

import type { ApiRole } from "./pick-active-role";
import { legacyUserType, userRolesToApi } from "./pick-active-role";
import { seekerProfileToApiDto, type SeekerProfileRow } from "./seeker-profile-dto";

export type MeUserPayload = Prisma.UserGetPayload<{
  include: {
    seekerProfile: {
      include: {
        district: { select: { nameBn: true; nameEn: true } };
        upazila: { select: { nameBn: true; nameEn: true } };
      };
    };
  };
}>;

export type MobileAuthUserPayload = Prisma.UserGetPayload<{
  include: {
    seekerProfile: {
      include: {
        district: { select: { nameBn: true; nameEn: true } };
        upazila: { select: { nameBn: true; nameEn: true } };
      };
    };
    employerProfile: true;
  };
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
  const flat = seekerProfileToApiDto(p as unknown as SeekerProfileRow);
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    name: user.name,
    locale: user.locale,
    user_type: "seeker" as const,
    roles: userRolesToApi(user.roles),
    profile: flat,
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
