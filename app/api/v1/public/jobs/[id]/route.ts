import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { mapPublicJobDetail, publicJobDetailSelect, publicJobListWhere } from "@/lib/api/public/job-shared";
import { verifyMobileAccessToken } from "@/lib/api/mobile/jwt";
import { publicJobIdParamSchema } from "@/lib/api/public/schemas";
import { prisma } from "@/lib/db/prisma";
import { UserStatus, UserType } from "@/lib/generated/prisma/enums";

type RouteContext = { params: Promise<{ id: string }> };

async function resolveSeekerUserId(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization");
  const token =
    header?.startsWith("Bearer ") || header?.startsWith("bearer ")
      ? header.slice(7).trim()
      : null;
  if (!token) return null;

  let sub: string | undefined;
  try {
    const payload = await verifyMobileAccessToken(token);
    sub = typeof payload.sub === "string" ? payload.sub : undefined;
  } catch {
    return null;
  }
  if (!sub) return null;

  const seeker = await prisma.user.findFirst({
    where: {
      id: sub,
      deletedAt: null,
      status: UserStatus.ACTIVE,
      roles: { has: UserType.SEEKER },
    },
    select: { id: true },
  });
  return seeker?.id ?? null;
}

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const parsedId = publicJobIdParamSchema.safeParse({ id });
  if (!parsedId.success) {
    return publicError(400, "invalid_params", "Invalid job id.", parsedId.error.flatten());
  }

  const job = await prisma.job.findFirst({
    where: { ...publicJobListWhere, id: parsedId.data.id },
    select: publicJobDetailSelect,
  });

  if (!job) {
    return publicError(404, "not_found", "Job not found.");
  }

  const seekerUserId = await resolveSeekerUserId(request);
  const hasApplied = seekerUserId
    ? Boolean(
        await prisma.application.findFirst({
          where: { jobId: job.id, seekerUserId },
          select: { id: true },
        }),
      )
    : false;

  return NextResponse.json({ data: { ...mapPublicJobDetail(job), is_applied: hasApplied } });
}
