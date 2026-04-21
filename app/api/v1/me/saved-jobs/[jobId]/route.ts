import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { publicJobListWhere } from "@/lib/api/public/job-shared";
import { mobileSavedJobIdParamSchema } from "@/lib/api/mobile/schemas";
import { requireSeekerAuth } from "@/lib/api/mobile/require-seeker";
import { prisma } from "@/lib/db/prisma";

type RouteContext = { params: Promise<{ jobId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireSeekerAuth(request);
  if (!auth.ok) return auth.response;

  const { jobId } = await context.params;
  const parsed = mobileSavedJobIdParamSchema.safeParse({ jobId });
  if (!parsed.success) {
    return publicError(400, "invalid_params", "Invalid job id.", parsed.error.flatten());
  }

  const job = await prisma.job.findFirst({
    where: { id: parsed.data.jobId, ...publicJobListWhere },
    select: { id: true },
  });

  if (!job) {
    return publicError(404, "not_found", "Job is not available to save.");
  }

  try {
    await prisma.savedJob.create({
      data: {
        seekerUserId: auth.ctx.user.id,
        jobId: job.id,
      },
    });
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002") {
      return publicError(409, "already_saved", "This job is already saved.");
    }
    throw e;
  }

  return NextResponse.json({ data: { ok: true, job_id: job.id } }, { status: 201 });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireSeekerAuth(_request);
  if (!auth.ok) return auth.response;

  const { jobId } = await context.params;
  const parsed = mobileSavedJobIdParamSchema.safeParse({ jobId });
  if (!parsed.success) {
    return publicError(400, "invalid_params", "Invalid job id.", parsed.error.flatten());
  }

  const res = await prisma.savedJob.deleteMany({
    where: { seekerUserId: auth.ctx.user.id, jobId: parsed.data.jobId },
  });

  if (res.count === 0) {
    return publicError(404, "not_found", "Saved job not found.");
  }

  return NextResponse.json({ data: { ok: true } });
}
