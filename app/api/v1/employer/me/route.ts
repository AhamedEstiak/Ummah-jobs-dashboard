import { NextResponse } from "next/server";

import { mapEmployerMeResponse } from "@/lib/api/employer/me-mapper";
import { employerMePatchBodySchema } from "@/lib/api/employer/schemas";
import { publicError } from "@/lib/api/public/errors";
import { resolveDistrictUpazila } from "@/lib/api/mobile/resolve-district-upazila";
import { requireEmployerAuth } from "@/lib/api/mobile/require-employer";
import { prisma } from "@/lib/db/prisma";

export async function GET(request: Request) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  return NextResponse.json({ data: mapEmployerMeResponse(auth.ctx.user) });
}

export async function PATCH(request: Request) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = employerMePatchBodySchema.safeParse(json);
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
    institution_name_bn,
    institution_name_en,
    institution_type,
    address,
    contact_phone,
    website,
    founded_year,
    logo_url,
    about,
  } = body;

  const profileTouch =
    institution_name_bn !== undefined ||
    institution_name_en !== undefined ||
    institution_type !== undefined ||
    body.district_id !== undefined ||
    body.upazila_id !== undefined ||
    address !== undefined ||
    contact_phone !== undefined ||
    website !== undefined ||
    founded_year !== undefined ||
    logo_url !== undefined ||
    about !== undefined;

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

        await tx.employerProfile.upsert({
          where: { userId: auth.ctx.user.id },
          create: {
            userId: auth.ctx.user.id,
            institutionNameBn: institution_name_bn ?? null,
            institutionNameEn: institution_name_en ?? null,
            ...(institution_type !== undefined ? { institutionType: institution_type } : {}),
            districtId:
              body.district_id !== undefined
                ? body.district_id
                : inferredDistrict !== undefined
                  ? inferredDistrict
                  : null,
            upazilaId: body.upazila_id !== undefined ? body.upazila_id : null,
            address: address ?? null,
            contactPhone: contact_phone ?? null,
            website: website ?? null,
            foundedYear: founded_year ?? null,
            logoUrl: logo_url ?? null,
            about: about ?? null,
          },
          update: {
            ...(institution_name_bn !== undefined ? { institutionNameBn: institution_name_bn } : {}),
            ...(institution_name_en !== undefined ? { institutionNameEn: institution_name_en } : {}),
            ...(institution_type !== undefined ? { institutionType: institution_type } : {}),
            ...(body.district_id !== undefined ? { districtId: body.district_id } : {}),
            ...(body.upazila_id !== undefined
              ? {
                  upazilaId: body.upazila_id,
                  ...(body.district_id === undefined && inferredDistrict !== undefined
                    ? { districtId: inferredDistrict }
                    : {}),
                }
              : {}),
            ...(address !== undefined ? { address } : {}),
            ...(contact_phone !== undefined ? { contactPhone: contact_phone } : {}),
            ...(website !== undefined ? { website } : {}),
            ...(founded_year !== undefined ? { foundedYear: founded_year } : {}),
            ...(logo_url !== undefined ? { logoUrl: logo_url } : {}),
            ...(about !== undefined ? { about } : {}),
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
    include: { employerProfile: true },
  });

  return NextResponse.json({ data: mapEmployerMeResponse(fresh) });
}
