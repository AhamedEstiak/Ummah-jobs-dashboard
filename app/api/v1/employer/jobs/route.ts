import { NextResponse } from "next/server";

import {
  employerJobCreateBodySchema,
  employerJobsQuerySchema,
} from "@/lib/api/employer/schemas";
import { employerJobListSelect, mapEmployerJobSummary } from "@/lib/api/employer/job-mapper";
import { publicError } from "@/lib/api/public/errors";
import { decodeSavedJobCursor, encodeSavedJobCursor, type SavedJobCursor } from "@/lib/api/mobile/saved-job-cursor";
import { resolveDistrictUpazila } from "@/lib/api/mobile/resolve-district-upazila";
import { requireEmployerVerifiedForPosting } from "@/lib/api/mobile/employer-verification-policy";
import { requireEmployerAuth } from "@/lib/api/mobile/require-employer";
import { prisma } from "@/lib/db/prisma";
import { AccommodationType } from "@/lib/generated/prisma/enums";

function jobCursorWhere(cursor: SavedJobCursor) {
  return {
    OR: [
      { createdAt: { lt: new Date(cursor.createdAt) } },
      {
        AND: [{ createdAt: new Date(cursor.createdAt) }, { id: { lt: cursor.id } }],
      },
    ],
  };
}

export async function GET(request: Request) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const parsed = employerJobsQuerySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid query parameters.", parsed.error.flatten());
  }

  const { limit, cursor: cursorRaw, status } = parsed.data;
  const cursor = cursorRaw ? decodeSavedJobCursor(cursorRaw) : null;
  if (cursorRaw && !cursor) {
    return publicError(400, "invalid_cursor", "cursor is not valid.");
  }

  const rows = await prisma.job.findMany({
    where: {
      employerUserId: auth.ctx.user.id,
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(cursor ? { AND: [jobCursorWhere(cursor)] } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    select: employerJobListSelect,
  });

  const page = rows.slice(0, limit);
  const hasNext = rows.length > limit;
  const last = page[page.length - 1];
  const next_cursor =
    hasNext && last
      ? encodeSavedJobCursor({
          createdAt: last.createdAt.toISOString(),
          id: last.id,
        })
      : null;

  return NextResponse.json({
    data: page.map(mapEmployerJobSummary),
    page_info: {
      next_cursor,
      has_next: hasNext,
      count: page.length,
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;
  const verification = requireEmployerVerifiedForPosting(auth.ctx.user);
  if (!verification.ok) return verification.response;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = employerJobCreateBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid job payload.", parsed.error.flatten());
  }

  const body = parsed.data;

  const geo = await resolveDistrictUpazila(body.district_id, body.upazila_id);
  if (!geo.ok) return geo.response;

  const category = await prisma.category.findFirst({
    where: { id: body.category_id, archivedAt: null },
    select: { id: true },
  });
  if (!category) {
    return publicError(400, "invalid_category", "category_id is not valid.");
  }

  const districtId = (body.district_id !== undefined ? body.district_id : geo.districtId) ?? null;
  const upazilaId = body.upazila_id ?? null;

  const job = await prisma.job.create({
    data: {
      employerUserId: auth.ctx.user.id,
      titleBn: body.title_bn,
      titleEn: body.title_en ?? null,
      descriptionBn: body.description_bn,
      descriptionEn: body.description_en ?? null,
      categoryId: body.category_id,
      districtId,
      upazilaId,
      employmentType: body.employment_type,
      accommodationType: body.accommodation_type ?? null,
      isResidential:
        body.accommodation_type !== undefined
          ? body.accommodation_type === AccommodationType.PROVIDED
          : body.is_residential,
      salaryMin: body.salary_min ?? null,
      salaryMax: body.salary_max ?? null,
      salaryCurrency: body.salary_currency,
      experienceMinYears: body.experience_min_years ?? null,
      genderRequirement: body.gender_requirement ?? null,
      vacancies: body.vacancies,
      applicationDeadline: body.application_deadline ? new Date(body.application_deadline) : null,
      contactPhone: body.contact_phone ?? null,
      contactEmail: body.contact_email ?? null,
      status: body.initial_status,
    },
    select: employerJobListSelect,
  });

  return NextResponse.json({ data: mapEmployerJobSummary(job) }, { status: 201 });
}
