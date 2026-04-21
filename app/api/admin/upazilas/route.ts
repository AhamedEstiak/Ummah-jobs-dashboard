import { NextResponse } from "next/server";

import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

const CODE_RE = /^[0-9A-Za-z._-]+$/;

function parseDistrictId(request: Request): string | null {
  const url = new URL(request.url);
  const v = url.searchParams.get("districtId");
  if (v === null || v.trim() === "") return null;
  return v.trim();
}

export const GET = withAuth(
  async (request) => {
    const districtId = parseDistrictId(request);
    if (!districtId) {
      return NextResponse.json(
        { error: "Query parameter districtId is required." },
        { status: 400 },
      );
    }

    const district = await prisma.district.findUnique({
      where: { id: districtId },
      select: { id: true, code: true, nameEn: true },
    });
    if (!district) {
      return NextResponse.json({ error: "District not found." }, { status: 404 });
    }

    const rows = await prisma.upazila.findMany({
      where: { districtId },
      orderBy: [{ nameEn: "asc" }],
    });

    return NextResponse.json({
      data: rows,
      district,
    });
  },
  { permissions: ["upazila:read"] },
);

export const POST = withAuth(
  async (request, { user }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const districtId =
      typeof body.districtId === "string" && body.districtId.trim() !== ""
        ? body.districtId.trim()
        : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const nameEn = typeof body.nameEn === "string" ? body.nameEn.trim() : "";
    const nameBn = typeof body.nameBn === "string" ? body.nameBn.trim() : "";

    if (!districtId) {
      return NextResponse.json({ error: "districtId is required." }, { status: 400 });
    }
    if (!code || !CODE_RE.test(code)) {
      return NextResponse.json(
        { error: "Invalid code (use letters, numbers, dot, hyphen, underscore)." },
        { status: 400 },
      );
    }
    if (!nameEn || !nameBn) {
      return NextResponse.json({ error: "nameEn and nameBn are required." }, { status: 400 });
    }

    const d = await prisma.district.findUnique({ where: { id: districtId } });
    if (!d) {
      return NextResponse.json({ error: "District not found." }, { status: 400 });
    }

    try {
      const created = await prisma.upazila.create({
        data: { districtId, code, nameEn, nameBn },
      });

      await logAudit({
        actorId: user.id,
        action: "upazila.create",
        resourceType: "upazila",
        resourceId: created.id,
        diffJson: { code: created.code, districtId, nameEn: created.nameEn },
      });

      return NextResponse.json({ data: created }, { status: 201 });
    } catch (e: unknown) {
      const codeErr = typeof e === "object" && e && "code" in e ? (e as { code: string }).code : "";
      if (codeErr === "P2002") {
        return NextResponse.json(
          { error: "Upazila code already exists in this district." },
          { status: 409 },
        );
      }
      throw e;
    }
  },
  { permissions: ["upazila:create"] },
);
