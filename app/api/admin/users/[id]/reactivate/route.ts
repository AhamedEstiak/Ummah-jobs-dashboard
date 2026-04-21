import { NextResponse } from "next/server";

import { UserStatus } from "@/lib/generated/prisma/enums";

import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export const POST = withAuth<RouteContext>(
  async (_request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    if (existing.status !== UserStatus.SUSPENDED) {
      return NextResponse.json(
        { error: "User is not suspended; only suspended accounts can be reactivated." },
        { status: 400 },
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { status: UserStatus.ACTIVE },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        image: true,
        phone: true,
        userType: true,
        status: true,
        locale: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "user.reactivate",
      resourceType: "user",
      resourceId: id,
      diffJson: { status: UserStatus.ACTIVE },
    });

    return NextResponse.json({ data: updated });
  },
  { permissions: ["user:update"] },
);
