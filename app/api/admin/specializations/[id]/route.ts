import { NextResponse } from "next/server";

import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type RouteContext = { params: Promise<{ id: string }> };

export const PATCH = withAuth<RouteContext>(
  async (request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }
    const existing = await prisma.specialization.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const data: { slug?: string; nameEn?: string; nameBn?: string } = {};

    if (typeof body.slug === "string") {
      const slug = body.slug.trim().toLowerCase();
      if (!slug || !SLUG_RE.test(slug)) {
        return NextResponse.json(
          { error: "Invalid slug (use lowercase letters, numbers, hyphen)." },
          { status: 400 },
        );
      }
      data.slug = slug;
    }
    if (typeof body.nameEn === "string") data.nameEn = body.nameEn.trim();
    if (typeof body.nameBn === "string") data.nameBn = body.nameBn.trim();

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }

    try {
      const updated = await prisma.specialization.update({ where: { id }, data });

      await logAudit({
        actorId: user.id,
        action: "specialization.update",
        resourceType: "specialization",
        resourceId: id,
        diffJson: data,
      });

      return NextResponse.json({ data: updated });
    } catch (e: unknown) {
      const code = typeof e === "object" && e && "code" in e ? (e as { code: string }).code : "";
      if (code === "P2002") {
        return NextResponse.json({ error: "Slug already exists." }, { status: 409 });
      }
      throw e;
    }
  },
  { permissions: ["specialization:update"] },
);

export const DELETE = withAuth<RouteContext>(
  async (_request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }
    const existing = await prisma.specialization.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    await prisma.specialization.delete({ where: { id } });

    await logAudit({
      actorId: user.id,
      action: "specialization.delete",
      resourceType: "specialization",
      resourceId: id,
      diffJson: { slug: existing.slug },
    });

    return NextResponse.json({ ok: true });
  },
  { permissions: ["specialization:delete"] },
);
