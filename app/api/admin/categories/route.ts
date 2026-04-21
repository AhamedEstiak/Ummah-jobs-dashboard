import { NextResponse } from "next/server";

import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function parseIncludeArchived(request: Request): boolean {
  const url = new URL(request.url);
  return url.searchParams.get("includeArchived") === "true";
}

export const GET = withAuth(
  async (request) => {
    const includeArchived = parseIncludeArchived(request);
    const data = await prisma.category.findMany({
      where: includeArchived ? {} : { archivedAt: null },
      orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
      include: {
        parent: { select: { id: true, slug: true, nameEn: true } },
      },
    });
    return NextResponse.json({ data });
  },
  { permissions: ["category:read"] },
);

export const POST = withAuth(
  async (request, { user }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const nameEn = typeof body.nameEn === "string" ? body.nameEn.trim() : "";
    const nameBn = typeof body.nameBn === "string" ? body.nameBn.trim() : "";
    const icon =
      typeof body.icon === "string" && body.icon.trim() !== "" ? body.icon.trim() : null;
    const sortOrder =
      typeof body.sortOrder === "number" && Number.isFinite(body.sortOrder)
        ? Math.floor(body.sortOrder)
        : 0;
    const parentId =
      typeof body.parentId === "string" && body.parentId.trim() !== ""
        ? body.parentId.trim()
        : null;

    if (!slug || !SLUG_RE.test(slug)) {
      return NextResponse.json(
        { error: "Invalid slug (use lowercase letters, numbers, hyphen)." },
        { status: 400 },
      );
    }
    if (!nameEn || !nameBn) {
      return NextResponse.json(
        { error: "nameEn and nameBn are required." },
        { status: 400 },
      );
    }

    if (parentId) {
      const parent = await prisma.category.findFirst({
        where: { id: parentId, archivedAt: null },
      });
      if (!parent) {
        return NextResponse.json({ error: "Parent category not found." }, { status: 400 });
      }
    }

    try {
      const created = await prisma.category.create({
        data: {
          slug,
          nameEn,
          nameBn,
          icon,
          sortOrder,
          parentId,
        },
        include: {
          parent: { select: { id: true, slug: true, nameEn: true } },
        },
      });

      await logAudit({
        actorId: user.id,
        action: "category.create",
        resourceType: "category",
        resourceId: created.id,
        diffJson: { slug: created.slug, nameEn: created.nameEn },
      });

      return NextResponse.json({ data: created }, { status: 201 });
    } catch (e: unknown) {
      const code = typeof e === "object" && e && "code" in e ? (e as { code: string }).code : "";
      if (code === "P2002") {
        return NextResponse.json({ error: "Slug already exists." }, { status: 409 });
      }
      throw e;
    }
  },
  { permissions: ["category:create"] },
);
