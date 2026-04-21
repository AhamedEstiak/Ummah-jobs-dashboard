import { NextResponse } from "next/server";

import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

const CODE_RE = /^[0-9A-Za-z._-]+$/;

export const GET = withAuth(
  async () => {
    const data = await prisma.district.findMany({
      orderBy: [{ nameEn: "asc" }],
      select: {
        id: true,
        code: true,
        nameBn: true,
        nameEn: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { upazilas: true } },
      },
    });
    return NextResponse.json({
      data: data.map((d) => ({
        id: d.id,
        code: d.code,
        nameBn: d.nameBn,
        nameEn: d.nameEn,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
        upazilaCount: d._count.upazilas,
      })),
    });
  },
  { permissions: ["district:read"] },
);

export const POST = withAuth(
  async (request, { user }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const nameEn = typeof body.nameEn === "string" ? body.nameEn.trim() : "";
    const nameBn = typeof body.nameBn === "string" ? body.nameBn.trim() : "";

    if (!code || !CODE_RE.test(code)) {
      return NextResponse.json(
        { error: "Invalid code (use letters, numbers, dot, hyphen, underscore)." },
        { status: 400 },
      );
    }
    if (!nameEn || !nameBn) {
      return NextResponse.json({ error: "nameEn and nameBn are required." }, { status: 400 });
    }

    try {
      const created = await prisma.district.create({
        data: { code, nameEn, nameBn },
      });

      await logAudit({
        actorId: user.id,
        action: "district.create",
        resourceType: "district",
        resourceId: created.id,
        diffJson: { code: created.code, nameEn: created.nameEn },
      });

      return NextResponse.json({ data: created }, { status: 201 });
    } catch (e: unknown) {
      const codeErr = typeof e === "object" && e && "code" in e ? (e as { code: string }).code : "";
      if (codeErr === "P2002") {
        return NextResponse.json({ error: "District code already exists." }, { status: 409 });
      }
      throw e;
    }
  },
  { permissions: ["district:create"] },
);
