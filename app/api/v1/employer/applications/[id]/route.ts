import { NextResponse } from "next/server";

import { employerJobListSelect, mapEmployerJobSummary } from "@/lib/api/employer/job-mapper";
import { employerApplicationIdParamSchema, employerApplicationPatchBodySchema } from "@/lib/api/employer/schemas";
import { publicError } from "@/lib/api/public/errors";
import { requireEmployerAuth } from "@/lib/api/mobile/require-employer";
import { prisma } from "@/lib/db/prisma";
import type { ApplicationStatus } from "@/lib/generated/prisma/enums";

type RouteContext = { params: Promise<{ id: string }> };

function applicationStatusToApi(status: ApplicationStatus): string {
  return status.toLowerCase();
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const parsedId = employerApplicationIdParamSchema.safeParse({ id });
  if (!parsedId.success) {
    return publicError(400, "invalid_params", "Invalid application id.", parsedId.error.flatten());
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = employerApplicationPatchBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid application update.", parsed.error.flatten());
  }

  const existing = await prisma.application.findFirst({
    where: {
      id: parsedId.data.id,
      job: { employerUserId: auth.ctx.user.id, deletedAt: null },
    },
    select: {
      id: true,
      status: true,
      coverLetter: true,
      createdAt: true,
      updatedAt: true,
      job: { select: employerJobListSelect },
      seeker: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          seekerProfile: {
            select: {
              fullNameBn: true,
              fullNameEn: true,
              districtId: true,
              upazilaId: true,
            },
          },
        },
      },
    },
  });

  if (!existing) {
    return publicError(404, "not_found", "Application was not found.");
  }

  const updated = await prisma.application.update({
    where: { id: parsedId.data.id },
    data: { status: parsed.data.status },
    select: {
      id: true,
      status: true,
      coverLetter: true,
      createdAt: true,
      updatedAt: true,
      job: { select: employerJobListSelect },
      seeker: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          seekerProfile: {
            select: {
              fullNameBn: true,
              fullNameEn: true,
              districtId: true,
              upazilaId: true,
            },
          },
        },
      },
    },
  });

  return NextResponse.json({
    data: {
      id: updated.id,
      status: applicationStatusToApi(updated.status),
      cover_letter: updated.coverLetter,
      created_at: updated.createdAt.toISOString(),
      updated_at: updated.updatedAt.toISOString(),
      job: mapEmployerJobSummary(updated.job),
      seeker: {
        id: updated.seeker.id,
        name: updated.seeker.name,
        email: updated.seeker.email,
        phone: updated.seeker.phone,
        profile: {
          full_name_bn: updated.seeker.seekerProfile?.fullNameBn ?? null,
          full_name_en: updated.seeker.seekerProfile?.fullNameEn ?? null,
          district_id: updated.seeker.seekerProfile?.districtId ?? null,
          upazila_id: updated.seeker.seekerProfile?.upazilaId ?? null,
        },
      },
    },
  });
}
