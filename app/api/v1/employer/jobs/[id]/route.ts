import { NextResponse } from "next/server";

import type { Prisma } from "@/lib/generated/prisma/client";
import { employerJobDetailSelect, mapEmployerJobDetail } from "@/lib/api/employer/job-mapper";
import { employerJobIdParamSchema, employerJobPatchBodySchema } from "@/lib/api/employer/schemas";
import { requireEmployerVerifiedForPosting } from "@/lib/api/mobile/employer-verification-policy";
import { publicError } from "@/lib/api/public/errors";
import { resolveDistrictUpazila } from "@/lib/api/mobile/resolve-district-upazila";
import { requireEmployerAuth } from "@/lib/api/mobile/require-employer";
import { prisma } from "@/lib/db/prisma";
import { AccommodationType, JobStatus } from "@/lib/generated/prisma/enums";

type RouteContext = { params: Promise<{ id: string }> };

const employerMutableStatuses: JobStatus[] = [
  JobStatus.DRAFT,
  JobStatus.PENDING,
  JobStatus.APPROVED,
  JobStatus.REJECTED,
];

export async function GET(request: Request, context: RouteContext) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const parsedId = employerJobIdParamSchema.safeParse({ id });
  if (!parsedId.success) {
    return publicError(400, "invalid_params", "Invalid job id.", parsedId.error.flatten());
  }

  const job = await prisma.job.findFirst({
    where: {
      id: parsedId.data.id,
      employerUserId: auth.ctx.user.id,
      deletedAt: null,
    },
    select: employerJobDetailSelect,
  });

  if (!job) {
    return publicError(404, "not_found", "Job was not found.");
  }

  return NextResponse.json({ data: mapEmployerJobDetail(job) });
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;
  const verification = requireEmployerVerifiedForPosting(auth.ctx.user);
  if (!verification.ok) return verification.response;

  const { id } = await context.params;
  const parsedId = employerJobIdParamSchema.safeParse({ id });
  if (!parsedId.success) {
    return publicError(400, "invalid_params", "Invalid job id.", parsedId.error.flatten());
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = employerJobPatchBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid job update.", parsed.error.flatten());
  }

  const existing = await prisma.job.findFirst({
    where: {
      id: parsedId.data.id,
      employerUserId: auth.ctx.user.id,
      deletedAt: null,
    },
    select: { id: true, status: true },
  });

  if (!existing) {
    return publicError(404, "not_found", "Job was not found.");
  }

  if (!employerMutableStatuses.includes(existing.status)) {
    return publicError(409, "invalid_state", "This job cannot be edited in its current status.");
  }

  const body = parsed.data;

  if (body.category_id) {
    const category = await prisma.category.findFirst({
      where: { id: body.category_id, archivedAt: null },
      select: { id: true },
    });
    if (!category) {
      return publicError(400, "invalid_category", "category_id is not valid.");
    }
  }

  const data: Prisma.JobUpdateInput = {
    ...(body.title_bn !== undefined ? { titleBn: body.title_bn } : {}),
    ...(body.title_en !== undefined ? { titleEn: body.title_en } : {}),
    ...(body.description_bn !== undefined ? { descriptionBn: body.description_bn } : {}),
    ...(body.description_en !== undefined ? { descriptionEn: body.description_en } : {}),
    ...(body.category_id !== undefined ? { category: { connect: { id: body.category_id } } } : {}),
    ...(body.employment_type !== undefined ? { employmentType: body.employment_type } : {}),
    ...(body.accommodation_type !== undefined ? { accommodationType: body.accommodation_type } : {}),
    ...(body.is_residential !== undefined ? { isResidential: body.is_residential } : {}),
    ...(body.salary_min !== undefined ? { salaryMin: body.salary_min } : {}),
    ...(body.salary_max !== undefined ? { salaryMax: body.salary_max } : {}),
    ...(body.salary_currency !== undefined ? { salaryCurrency: body.salary_currency } : {}),
    ...(body.experience_min_years !== undefined ? { experienceMinYears: body.experience_min_years } : {}),
    ...(body.gender_requirement !== undefined ? { genderRequirement: body.gender_requirement } : {}),
    ...(body.vacancies !== undefined ? { vacancies: body.vacancies } : {}),
    ...(body.application_deadline !== undefined
      ? {
          applicationDeadline: body.application_deadline ? new Date(body.application_deadline) : null,
        }
      : {}),
    ...(body.contact_phone !== undefined ? { contactPhone: body.contact_phone } : {}),
    ...(body.contact_email !== undefined ? { contactEmail: body.contact_email } : {}),
  };

  if (body.district_id !== undefined || body.upazila_id !== undefined) {
    const geo = await resolveDistrictUpazila(body.district_id, body.upazila_id);
    if (!geo.ok) return geo.response;
    if (body.district_id !== undefined) {
      data.district = body.district_id ? { connect: { id: body.district_id } } : { disconnect: true };
    } else if (body.upazila_id !== undefined) {
      const inferred = geo.districtId;
      data.district = inferred ? { connect: { id: inferred } } : { disconnect: true };
    }
    if (body.upazila_id !== undefined) {
      data.upazila = body.upazila_id ? { connect: { id: body.upazila_id } } : { disconnect: true };
    }
  }

  if (body.accommodation_type !== undefined) {
    data.isResidential = body.accommodation_type === AccommodationType.PROVIDED;
  }

  if (existing.status === JobStatus.REJECTED && Object.keys(data).length > 0) {
    Object.assign(data, {
      status: JobStatus.PENDING,
      moderationRejectionReason: null,
      approvedAt: null,
      postedAt: null,
    });
  }

  if (Object.keys(data).length === 0) {
    const unchanged = await prisma.job.findFirstOrThrow({
      where: { id: parsedId.data.id },
      select: employerJobDetailSelect,
    });
    return NextResponse.json({ data: mapEmployerJobDetail(unchanged) });
  }

  const job = await prisma.job.update({
    where: { id: parsedId.data.id },
    data,
    select: employerJobDetailSelect,
  });

  return NextResponse.json({ data: mapEmployerJobDetail(job) });
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const parsedId = employerJobIdParamSchema.safeParse({ id });
  if (!parsedId.success) {
    return publicError(400, "invalid_params", "Invalid job id.", parsedId.error.flatten());
  }

  const existing = await prisma.job.findFirst({
    where: {
      id: parsedId.data.id,
      employerUserId: auth.ctx.user.id,
      deletedAt: null,
    },
    select: { id: true, status: true },
  });

  if (!existing) {
    return publicError(404, "not_found", "Job was not found.");
  }

  if (existing.status === JobStatus.CLOSED) {
    const job = await prisma.job.findFirstOrThrow({
      where: { id: parsedId.data.id },
      select: employerJobDetailSelect,
    });
    return NextResponse.json({ data: mapEmployerJobDetail(job) });
  }

  const job = await prisma.job.update({
    where: { id: parsedId.data.id },
    data: { status: JobStatus.CLOSED },
    select: employerJobDetailSelect,
  });

  return NextResponse.json({ data: mapEmployerJobDetail(job) });
}
