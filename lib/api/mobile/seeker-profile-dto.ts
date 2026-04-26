import type { Prisma } from "@/lib/generated/prisma/client";

/** Subset of `SeekerProfile` (+ optional geo names) used for API DTOs. */
export type SeekerProfileRow = {
  fullNameBn: string | null;
  fullNameEn: string | null;
  districtId: string | null;
  upazilaId: string | null;
  bio: string | null;
  education: Prisma.JsonValue | null;
  skills: Prisma.JsonValue | null;
  specializations: Prisma.JsonValue | null;
  preferredLocations: Prisma.JsonValue | null;
  salaryExpectation: string | null;
  resumeUrl: string | null;
  certificateUrls: Prisma.JsonValue | null;
  district?: { nameBn: string | null; nameEn: string | null } | null;
  upazila?: { nameBn: string | null; nameEn: string | null } | null;
} | null;

export function jsonStringArray(value: Prisma.JsonValue | null | undefined): string[] {
  if (value == null) return [];
  if (!Array.isArray(value)) return [];
  return value
    .filter((x) => typeof x === "string" || typeof x === "number")
    .map((x) => String(x));
}

export function seekerProfileToApiDto(profile: SeekerProfileRow) {
  if (!profile) {
    return {
      full_name_bn: null as string | null,
      full_name_en: null as string | null,
      district_id: null as string | null,
      upazila_id: null as string | null,
      district_bn: null as string | null,
      district_en: null as string | null,
      upazila_bn: null as string | null,
      upazila_en: null as string | null,
      bio: null as string | null,
      education: [] as string[],
      skills: [] as string[],
      specializations: [] as string[],
      preferred_locations: [] as string[],
      salary_expectation: null as string | null,
      resume_url: null as string | null,
      certificate_urls: [] as string[],
    };
  }
  return {
    full_name_bn: profile.fullNameBn ?? null,
    full_name_en: profile.fullNameEn ?? null,
    district_id: profile.districtId ?? null,
    upazila_id: profile.upazilaId ?? null,
    district_bn: profile.district?.nameBn ?? null,
    district_en: profile.district?.nameEn ?? null,
    upazila_bn: profile.upazila?.nameBn ?? null,
    upazila_en: profile.upazila?.nameEn ?? null,
    bio: profile.bio ?? null,
    education: jsonStringArray(profile.education),
    skills: jsonStringArray(profile.skills),
    specializations: jsonStringArray(profile.specializations),
    preferred_locations: jsonStringArray(profile.preferredLocations),
    salary_expectation: profile.salaryExpectation ?? null,
    resume_url: profile.resumeUrl ?? null,
    certificate_urls: jsonStringArray(profile.certificateUrls),
  };
}

export function buildApplicationSnapshot(profile: SeekerProfileRow): Prisma.InputJsonValue {
  const dto = seekerProfileToApiDto(profile);
  return {
    captured_at: new Date().toISOString(),
    profile: dto,
  };
}

type SnapshotShape = {
  profile?: Record<string, unknown> | null;
};

export function mergeSeekerProfileWithSnapshot(
  live: ReturnType<typeof seekerProfileToApiDto>,
  snapshot: Prisma.JsonValue | null | undefined,
): ReturnType<typeof seekerProfileToApiDto> {
  if (snapshot == null || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return live;
  }
  const prof = (snapshot as SnapshotShape).profile;
  if (prof == null || typeof prof !== "object" || Array.isArray(prof)) {
    return live;
  }
  const snapProf = prof as Record<string, unknown>;
  const strArr = (k: string) => (Array.isArray(snapProf[k]) ? snapProf[k].map(String) : undefined);
  return {
    ...live,
    full_name_bn: (snapProf.full_name_bn as string | null | undefined) ?? live.full_name_bn,
    full_name_en: (snapProf.full_name_en as string | null | undefined) ?? live.full_name_en,
    district_id: (snapProf.district_id as string | null | undefined) ?? live.district_id,
    upazila_id: (snapProf.upazila_id as string | null | undefined) ?? live.upazila_id,
    district_bn: (snapProf.district_bn as string | null | undefined) ?? live.district_bn,
    district_en: (snapProf.district_en as string | null | undefined) ?? live.district_en,
    upazila_bn: (snapProf.upazila_bn as string | null | undefined) ?? live.upazila_bn,
    upazila_en: (snapProf.upazila_en as string | null | undefined) ?? live.upazila_en,
    bio: (snapProf.bio as string | null | undefined) ?? live.bio,
    education: strArr("education") ?? live.education,
    skills: strArr("skills") ?? live.skills,
    specializations: strArr("specializations") ?? live.specializations,
    preferred_locations: strArr("preferred_locations") ?? live.preferred_locations,
    salary_expectation:
      (snapProf.salary_expectation as string | null | undefined) ?? live.salary_expectation,
    resume_url: (snapProf.resume_url as string | null | undefined) ?? live.resume_url,
    certificate_urls: strArr("certificate_urls") ?? live.certificate_urls,
  };
}
