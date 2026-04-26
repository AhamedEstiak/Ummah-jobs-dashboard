import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { mapMeResponse } from "@/lib/api/mobile/me-mapper";
import { mobileMePatchBodySchema } from "@/lib/api/mobile/schemas";
import { resolveDistrictUpazila } from "@/lib/api/mobile/resolve-district-upazila";
import { requireSeekerAuth } from "@/lib/api/mobile/require-seeker";
import { prisma } from "@/lib/db/prisma";

export async function GET(request: Request) {
  const auth = await requireSeekerAuth(request);
  if (!auth.ok) return auth.response;

  return NextResponse.json({ data: mapMeResponse(auth.ctx.user) });
}

export async function PATCH(request: Request) {
  const auth = await requireSeekerAuth(request);
  if (!auth.ok) return auth.response;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = mobileMePatchBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid profile update.", parsed.error.flatten());
  }

  const body = parsed.data;

  let geo: Extract<Awaited<ReturnType<typeof resolveDistrictUpazila>>, { ok: true }> | null = null;
  if (body.district_id !== undefined || body.upazila_id !== undefined) {
    const resolved = await resolveDistrictUpazila(body.district_id, body.upazila_id);
    if (!resolved.ok) return resolved.response;
    geo = resolved;
  }

  const {
    name,
    phone,
    locale,
    full_name_bn,
    full_name_en,
    bio,
    education,
    skills,
    specializations,
    preferred_locations,
    salary_expectation,
    resume_url,
    certificate_urls,
  } = body;

  const profileTouch =
    full_name_bn !== undefined ||
    full_name_en !== undefined ||
    body.district_id !== undefined ||
    body.upazila_id !== undefined ||
    bio !== undefined ||
    education !== undefined ||
    skills !== undefined ||
    specializations !== undefined ||
    preferred_locations !== undefined ||
    salary_expectation !== undefined ||
    resume_url !== undefined ||
    certificate_urls !== undefined;

  try {
    await prisma.$transaction(async (tx) => {
      if (name !== undefined || phone !== undefined || locale !== undefined) {
        await tx.user.update({
          where: { id: auth.ctx.user.id },
          data: {
            ...(name !== undefined ? { name } : {}),
            ...(phone !== undefined ? { phone } : {}),
            ...(locale !== undefined ? { locale } : {}),
          },
        });
      }

      if (profileTouch) {
        const inferredDistrict =
          body.upazila_id !== undefined && body.district_id === undefined && geo
            ? (geo.districtId ?? null)
            : undefined;

        await tx.seekerProfile.upsert({
          where: { userId: auth.ctx.user.id },
          create: {
            userId: auth.ctx.user.id,
            fullNameBn: full_name_bn ?? null,
            fullNameEn: full_name_en ?? null,
            districtId:
              body.district_id !== undefined
                ? body.district_id
                : inferredDistrict !== undefined
                  ? inferredDistrict
                  : null,
            upazilaId: body.upazila_id !== undefined ? body.upazila_id : null,
            bio: bio ?? null,
            ...(education !== undefined ? { education } : {}),
            ...(skills !== undefined ? { skills } : {}),
            ...(specializations !== undefined ? { specializations } : {}),
            ...(preferred_locations !== undefined ? { preferredLocations: preferred_locations } : {}),
            ...(salary_expectation !== undefined ? { salaryExpectation: salary_expectation } : {}),
            ...(resume_url !== undefined ? { resumeUrl: resume_url } : {}),
            ...(certificate_urls !== undefined ? { certificateUrls: certificate_urls } : {}),
          },
          update: {
            ...(full_name_bn !== undefined ? { fullNameBn: full_name_bn } : {}),
            ...(full_name_en !== undefined ? { fullNameEn: full_name_en } : {}),
            ...(body.district_id !== undefined ? { districtId: body.district_id } : {}),
            ...(body.upazila_id !== undefined
              ? {
                  upazilaId: body.upazila_id,
                  ...(body.district_id === undefined && inferredDistrict !== undefined
                    ? { districtId: inferredDistrict }
                    : {}),
                }
              : {}),
            ...(bio !== undefined ? { bio } : {}),
            ...(education !== undefined ? { education } : {}),
            ...(skills !== undefined ? { skills } : {}),
            ...(specializations !== undefined ? { specializations } : {}),
            ...(preferred_locations !== undefined ? { preferredLocations: preferred_locations } : {}),
            ...(salary_expectation !== undefined ? { salaryExpectation: salary_expectation } : {}),
            ...(resume_url !== undefined ? { resumeUrl: resume_url } : {}),
            ...(certificate_urls !== undefined ? { certificateUrls: certificate_urls } : {}),
          },
        });
      }
    });
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002") {
      return publicError(409, "conflict", "Phone number is already in use.");
    }
    throw e;
  }

  const fresh = await prisma.user.findUniqueOrThrow({
    where: { id: auth.ctx.user.id },
    include: {
      seekerProfile: {
        include: {
          district: { select: { nameBn: true, nameEn: true } },
          upazila: { select: { nameBn: true, nameEn: true } },
        },
      },
    },
  });

  return NextResponse.json({ data: mapMeResponse(fresh) });
}
