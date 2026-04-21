import { NextResponse } from "next/server";

import { patchUserBodySchema } from "@/lib/api/admin/user-schemas";
import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

type RouteContext = { params: Promise<{ id: string }> };

const userDetailSelect = {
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
  userRoles: {
    select: {
      grantedAt: true,
      grantedBy: true,
      role: { select: { id: true, slug: true, name: true } },
    },
  },
  adminUser: {
    select: {
      primaryRoleId: true,
      primaryRole: { select: { id: true, slug: true, name: true } },
    },
  },
} as const;

export const GET = withAuth<RouteContext>(
  async (_request, _ctx, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: userDetailSelect,
    });

    if (!user) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    return NextResponse.json({ data: user });
  },
  { permissions: ["user:read"] },
);

export const PATCH = withAuth<RouteContext>(
  async (request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = patchUserBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const p = parsed.data;
    const data: {
      name?: string | null;
      email?: string | null;
      phone?: string | null;
      locale?: string | null;
      image?: string | null;
    } = {};

    if (p.name !== undefined) data.name = p.name;
    if (p.email !== undefined) data.email = p.email;
    if (p.phone !== undefined) {
      data.phone = p.phone === null ? null : p.phone.trim() || null;
    }
    if (p.locale !== undefined) {
      data.locale = p.locale === null ? null : p.locale.trim() || null;
    }
    if (p.image !== undefined) data.image = p.image;

    try {
      const updated = await prisma.user.update({
        where: { id },
        data,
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
        action: "user.update",
        resourceType: "user",
        resourceId: id,
        diffJson: data,
      });

      return NextResponse.json({ data: updated });
    } catch (e: unknown) {
      const code = typeof e === "object" && e && "code" in e ? (e as { code: string }).code : "";
      if (code === "P2002") {
        return NextResponse.json(
          { error: "Email or phone already in use." },
          { status: 409 },
        );
      }
      throw e;
    }
  },
  { permissions: ["user:update"] },
);
