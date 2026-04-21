import { NextResponse } from "next/server";

import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

const CODE_RE = /^[0-9A-Za-z._-]+$/;

type RouteContext = { params: Promise<{ id: string }> };

export const PATCH = withAuth<RouteContext>(
  async (request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }
    const existing = await prisma.upazila.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const data: { districtId?: string; code?: string; nameEn?: string; nameBn?: string } = {};

    if (typeof body.districtId === "string" && body.districtId.trim() !== "") {
      const districtId = body.districtId.trim();
      const d = await prisma.district.findUnique({ where: { id: districtId } });
      if (!d) {
        return NextResponse.json({ error: "District not found." }, { status: 400 });
      }
      data.districtId = districtId;
    }
    if (typeof body.code === "string") {
      const code = body.code.trim();
      if (!code || !CODE_RE.test(code)) {
        return NextResponse.json(
          { error: "Invalid code (use letters, numbers, dot, hyphen, underscore)." },
          { status: 400 },
        );
      }
      data.code = code;
    }
    if (typeof body.nameEn === "string") data.nameEn = body.nameEn.trim();
    if (typeof body.nameBn === "string") data.nameBn = body.nameBn.trim();

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }

    try {
      const updated = await prisma.upazila.update({ where: { id }, data });

      await logAudit({
        actorId: user.id,
        action: "upazila.update",
        resourceType: "upazila",
        resourceId: id,
        diffJson: data,
      });

      return NextResponse.json({ data: updated });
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
  { permissions: ["upazila:update"] },
);

export const DELETE = withAuth<RouteContext>(
  async (_request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }
    const existing = await prisma.upazila.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    await prisma.upazila.delete({ where: { id } });

    await logAudit({
      actorId: user.id,
      action: "upazila.delete",
      resourceType: "upazila",
      resourceId: id,
      diffJson: { code: existing.code, districtId: existing.districtId },
    });

    return NextResponse.json({ ok: true });
  },
  { permissions: ["upazila:delete"] },
);
