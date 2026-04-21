import { NextResponse } from "next/server";

import { jobDetailSelect } from "@/lib/api/admin/job-shared";
import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";
import { JobStatus } from "@/lib/generated/prisma/enums";

type RouteContext = { params: Promise<{ id: string }> };

export const POST = withAuth<RouteContext>(
  async (_request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const job = await prisma.job.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true },
    });

    if (!job) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    if (job.status !== JobStatus.PENDING) {
      return NextResponse.json(
        { error: "Job is not awaiting moderation approval." },
        { status: 409 },
      );
    }

    const now = new Date();
    const updated = await prisma.job.update({
      where: { id },
      data: {
        status: JobStatus.APPROVED,
        approvedAt: now,
        moderationRejectionReason: null,
      },
      select: jobDetailSelect,
    });

    await logAudit({
      actorId: user.id,
      action: "job.moderation.approve",
      resourceType: "job",
      resourceId: id,
      diffJson: { from: JobStatus.PENDING, to: JobStatus.APPROVED, approvedAt: now.toISOString() },
    });

    return NextResponse.json({ data: updated });
  },
  { permissions: ["job:approve"] },
);
