import { NextResponse } from "next/server";

import { rejectJobBodySchema } from "@/lib/api/admin/job-schemas";
import { jobDetailSelect } from "@/lib/api/admin/job-shared";
import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";
import { JobStatus } from "@/lib/generated/prisma/enums";

type RouteContext = { params: Promise<{ id: string }> };

export const POST = withAuth<RouteContext>(
  async (request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = rejectJobBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { reason } = parsed.data;

    const job = await prisma.job.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true },
    });

    if (!job) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    if (job.status !== JobStatus.PENDING) {
      return NextResponse.json(
        { error: "Job is not awaiting moderation rejection." },
        { status: 409 },
      );
    }

    const updated = await prisma.job.update({
      where: { id },
      data: {
        status: JobStatus.REJECTED,
        approvedAt: null,
        moderationRejectionReason: reason,
      },
      select: jobDetailSelect,
    });

    await logAudit({
      actorId: user.id,
      action: "job.moderation.reject",
      resourceType: "job",
      resourceId: id,
      diffJson: { from: JobStatus.PENDING, to: JobStatus.REJECTED, reason },
    });

    return NextResponse.json({ data: updated });
  },
  { permissions: ["job:approve"] },
);
