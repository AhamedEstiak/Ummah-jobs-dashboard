import type { Prisma } from "@/lib/generated/prisma/client";
import { userRolesToApi } from "@/lib/api/mobile/pick-active-role";
import { EmployerVerificationStatus, InstitutionType } from "@/lib/generated/prisma/enums";

export type EmployerMeUserPayload = Prisma.UserGetPayload<{
  include: { employerProfile: true };
}>;

function institutionTypeToApi(v: InstitutionType | null | undefined): string | null {
  if (!v) return null;
  return v.toLowerCase();
}

function verificationStatusToApi(v: EmployerVerificationStatus): string {
  return v.toLowerCase();
}

export function mapEmployerMeResponse(user: EmployerMeUserPayload) {
  const p = user.employerProfile;
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    name: user.name,
    locale: user.locale,
    user_type: "employer" as const,
    roles: userRolesToApi(user.roles),
    profile: {
      institution_name_bn: p?.institutionNameBn ?? null,
      institution_name_en: p?.institutionNameEn ?? null,
      institution_type: institutionTypeToApi(p?.institutionType ?? undefined),
      district_id: p?.districtId ?? null,
      upazila_id: p?.upazilaId ?? null,
      address: p?.address ?? null,
      contact_phone: p?.contactPhone ?? null,
      website: p?.website ?? null,
      founded_year: p?.foundedYear ?? null,
      logo_url: p?.logoUrl ?? null,
      about: p?.about ?? null,
      verification_status: p ? verificationStatusToApi(p.verificationStatus) : "unverified",
      verification_submitted_at: p?.verificationSubmittedAt?.toISOString() ?? null,
      verification_decision_reason: p?.verificationDecisionReason ?? null,
      verification_reject_reason: p?.verificationDecisionReason ?? null,
      trusted_badge: p?.trustedBadge ?? false,
    },
  };
}
