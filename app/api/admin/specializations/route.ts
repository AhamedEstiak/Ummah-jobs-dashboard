import { NextResponse } from "next/server";

import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const GET = withAuth(
  async () => {
    const data = await prisma.specialization.findMany({
      orderBy: [{ nameEn: "asc" }],
    });
    return NextResponse.json({ data });
  },
  { permissions: ["specialization:read"] },
);

export const POST = withAuth(
  async (request, { user }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
    const nameEn = typeof body.nameEn === "string" ? body.nameEn.trim() : "";
    const nameBn = typeof body.nameBn === "string" ? body.nameBn.trim() : "";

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

    try {
      const created = await prisma.specialization.create({
        data: { slug, nameEn, nameBn },
      });

      await logAudit({
        actorId: user.id,
        action: "specialization.create",
        resourceType: "specialization",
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
  { permissions: ["specialization:create"] },
);
