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
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const data: {
      slug?: string;
      nameEn?: string;
      nameBn?: string;
      icon?: string | null;
      sortOrder?: number;
      parentId?: string | null;
      archivedAt?: Date | null;
    } = {};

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
    if (body.icon === null || body.icon === "") {
      data.icon = null;
    } else if (typeof body.icon === "string") {
      data.icon = body.icon.trim() || null;
    }
    if (typeof body.sortOrder === "number" && Number.isFinite(body.sortOrder)) {
      data.sortOrder = Math.floor(body.sortOrder);
    }
    if (body.parentId === null || body.parentId === "") {
      data.parentId = null;
    } else if (typeof body.parentId === "string") {
      const pid = body.parentId.trim();
      if (pid === id) {
        return NextResponse.json({ error: "Category cannot be its own parent." }, { status: 400 });
      }
      const parent = await prisma.category.findFirst({
        where: { id: pid, archivedAt: null },
      });
      if (!parent) {
        return NextResponse.json({ error: "Parent category not found." }, { status: 400 });
      }
      data.parentId = pid;
    }

    if (body.archived === false) {
      data.archivedAt = null;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }

    try {
      const updated = await prisma.category.update({
        where: { id },
        data,
        include: {
          parent: { select: { id: true, slug: true, nameEn: true } },
        },
      });

      await logAudit({
        actorId: user.id,
        action: "category.update",
        resourceType: "category",
        resourceId: id,
        diffJson: {
          ...data,
          archivedAt:
            data.archivedAt === null
              ? null
              : data.archivedAt instanceof Date
                ? data.archivedAt.toISOString()
                : undefined,
        },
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
  { permissions: ["category:update"] },
);

export const DELETE = withAuth<RouteContext>(
  async (_request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    if (existing.archivedAt) {
      return NextResponse.json({ error: "Already archived." }, { status: 400 });
    }

    const updated = await prisma.category.update({
      where: { id },
      data: { archivedAt: new Date() },
      include: {
        parent: { select: { id: true, slug: true, nameEn: true } },
      },
    });

    await logAudit({
      actorId: user.id,
      action: "category.archive",
      resourceType: "category",
      resourceId: id,
      diffJson: { slug: existing.slug },
    });

    return NextResponse.json({ data: updated });
  },
  { permissions: ["category:delete"] },
);
