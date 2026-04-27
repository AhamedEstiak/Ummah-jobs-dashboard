import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { publicJobListWhere } from "@/lib/api/public/job-shared";
import { mobileApplyBodySchema, mobileJobIdParamSchema } from "@/lib/api/mobile/schemas";
import { requireSeekerAuth } from "@/lib/api/mobile/require-seeker";
import { buildApplicationSnapshot, type SeekerProfileRow } from "@/lib/api/mobile/seeker-profile-dto";
import { prisma } from "@/lib/db/prisma";
import type { ApplicationStatus } from "@/lib/generated/prisma/enums";

type RouteContext = { params: Promise<{ id: string }> };

function applicationStatusToApi(status: ApplicationStatus): string {
  return status.toLowerCase();
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireSeekerAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const parsedId = mobileJobIdParamSchema.safeParse({ id });
  if (!parsedId.success) {
    return publicError(400, "invalid_params", "Invalid job id.", parsedId.error.flatten());
  }

  let json: unknown = {};
  try {
    const text = await request.text();
    if (text.trim()) json = JSON.parse(text) as unknown;
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsedBody = mobileApplyBodySchema.safeParse(json);
  if (!parsedBody.success) {
    return publicError(400, "validation_error", "Invalid apply payload.", parsedBody.error.flatten());
  }

  const job = await prisma.job.findFirst({
    where: { id: parsedId.data.id, ...publicJobListWhere },
    select: { id: true, titleBn: true, applicationDeadline: true },
  });

  if (!job) {
    return publicError(404, "not_found", "Job is not open for applications.");
  }

  const now = new Date();
  const blockedByDeadline = job.applicationDeadline != null && now > job.applicationDeadline;
  if (blockedByDeadline) {
    return publicError(409, "job_expired_for_apply", "This job is no longer accepting applications.");
  }

  const seekerProfileRow = await prisma.seekerProfile.findUnique({
    where: { userId: auth.ctx.user.id },
    include: {
      district: { select: { nameBn: true, nameEn: true } },
      upazila: { select: { nameBn: true, nameEn: true } },
    },
  });

  try {
    const application = await prisma.application.create({
      data: {
        jobId: job.id,
        seekerUserId: auth.ctx.user.id,
        coverLetter: parsedBody.data.cover_letter,
        applicationSnapshot: buildApplicationSnapshot(
          (seekerProfileRow ?? null) as unknown as SeekerProfileRow,
        ),
      },
    });

    await prisma.inAppNotification.create({
      data: {
        userId: auth.ctx.user.id,
        type: "application_submitted",
        title: "Application sent",
        body: `Your application for “${job.titleBn}” was submitted.`,
        data: { job_id: job.id, application_id: application.id },
      },
    });

    return NextResponse.json(
      {
        data: {
          id: application.id,
          job_id: application.jobId,
          status: applicationStatusToApi(application.status),
          created_at: application.createdAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002") {
      return publicError(409, "already_applied", "You have already applied to this job.");
    }
    throw e;
  }
}
