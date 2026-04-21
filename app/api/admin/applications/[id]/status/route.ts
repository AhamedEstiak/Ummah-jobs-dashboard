import { NextResponse } from "next/server";

import { patchApplicationStatusBodySchema } from "@/lib/api/admin/application-schemas";
import {
  applicationDetailSelect,
  canTransitionApplicationStatus,
} from "@/lib/api/admin/application-shared";
import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export const PATCH = withAuth<RouteContext>(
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

    const parsed = patchApplicationStatusBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { status: nextStatus } = parsed.data;

    const existing = await prisma.application.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    if (existing.status === nextStatus) {
      return NextResponse.json(
        { error: "Application is already in the requested status." },
        { status: 409 },
      );
    }

    if (!canTransitionApplicationStatus(existing.status, nextStatus)) {
      return NextResponse.json(
        {
          error: "Invalid status transition.",
          details: { from: existing.status, to: nextStatus },
        },
        { status: 409 },
      );
    }

    const updated = await prisma.application.update({
      where: { id },
      data: { status: nextStatus },
      select: applicationDetailSelect,
    });

    await logAudit({
      actorId: user.id,
      action: "application.status.transition",
      resourceType: "application",
      resourceId: id,
      diffJson: {
        from: existing.status,
        to: nextStatus,
      },
    });

    return NextResponse.json({ data: updated });
  },
  { permissions: ["application:update"] },
);
