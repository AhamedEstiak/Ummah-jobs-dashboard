import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/prisma";
import { withAuth } from "@/lib/auth/with-auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type PatchBody = {
  permissionIds?: unknown;
};

export const GET = withAuth<RouteContext>(
  async (_request, _auth, routeContext) => {
    const params = await routeContext?.params;
    const roleId = params?.id;
    if (!roleId) {
      return NextResponse.json({ error: "Role id is required." }, { status: 400 });
    }

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          select: {
            permissionId: true,
          },
        },
      },
    });

    if (!role) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }

    return NextResponse.json({
      data: {
        id: role.id,
        slug: role.slug,
        name: role.name,
        permissionIds: role.permissions.map((entry) => entry.permissionId),
      },
    });
  },
  { roles: ["super_admin"] },
);

export const PATCH = withAuth<RouteContext>(
  async (request, _auth, routeContext) => {
    const params = await routeContext?.params;
    const roleId = params?.id;
    if (!roleId) {
      return NextResponse.json({ error: "Role id is required." }, { status: 400 });
    }

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      select: { id: true },
    });
    if (!role) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }

    const body = (await request.json()) as PatchBody;
    if (!Array.isArray(body.permissionIds)) {
      return NextResponse.json(
        { error: "permissionIds must be an array of permission IDs." },
        { status: 400 },
      );
    }

    const permissionIds = [...new Set(body.permissionIds)].filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    );

    if (permissionIds.length > 0) {
      const matched = await prisma.permission.count({
        where: { id: { in: permissionIds } },
      });
      if (matched !== permissionIds.length) {
        return NextResponse.json(
          { error: "One or more permission IDs are invalid." },
          { status: 400 },
        );
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({
        where: { roleId },
      });

      if (permissionIds.length > 0) {
        await tx.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({ roleId, permissionId })),
        });
      }
    });

    return NextResponse.json({
      data: {
        roleId,
        permissionIds,
      },
    });
  },
  { roles: ["super_admin"] },
);
