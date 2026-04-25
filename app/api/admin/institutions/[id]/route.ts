import { NextResponse } from "next/server";
import type { Prisma } from "@/lib/generated/prisma/client";

import { patchInstitutionBodySchema } from "@/lib/api/admin/institution-schemas";
import { institutionProfileInclude } from "@/lib/api/admin/institution-shared";
import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";
import { UserType } from "@/lib/generated/prisma/enums";

type RouteContext = { params: Promise<{ id: string }> };

const detailSelect = {
  id: true,
  name: true,
  email: true,
  emailVerified: true,
  image: true,
  phone: true,
  roles: true,
  status: true,
  locale: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
  employerProfile: { include: institutionProfileInclude },
} satisfies Prisma.UserSelect;

export const GET = withAuth<RouteContext>(
  async (_request, _ctx, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const row = await prisma.user.findFirst({
      where: { id, deletedAt: null, roles: { has: UserType.EMPLOYER } },
      select: detailSelect,
    });

    if (!row) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    return NextResponse.json({ data: row });
  },
  { permissions: ["employer:read"] },
);

export const PATCH = withAuth<RouteContext>(
  async (request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const employerUser = await prisma.user.findFirst({
      where: { id, deletedAt: null, roles: { has: UserType.EMPLOYER } },
      select: { id: true },
    });
    if (!employerUser) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = patchInstitutionBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const p = parsed.data;
    if (Object.keys(p).length === 0) {
      return NextResponse.json({ error: "No fields to update." }, { status: 400 });
    }

    if (p.districtId) {
      const d = await prisma.district.findUnique({ where: { id: p.districtId }, select: { id: true } });
      if (!d) {
        return NextResponse.json({ error: "District not found." }, { status: 400 });
      }
    }

    if (p.upazilaId) {
      const u = await prisma.upazila.findUnique({
        where: { id: p.upazilaId },
        select: { id: true, districtId: true },
      });
      if (!u) {
        return NextResponse.json({ error: "Upazila not found." }, { status: 400 });
      }
      const effectiveDistrictId =
        p.districtId !== undefined
          ? p.districtId
          : (
              await prisma.employerProfile.findUnique({
                where: { userId: id },
                select: { districtId: true },
              })
            )?.districtId;
      if (!effectiveDistrictId || u.districtId !== effectiveDistrictId) {
        return NextResponse.json(
          { error: "Upazila does not belong to the employer district; set district first." },
          { status: 400 },
        );
      }
    }

    const data: Prisma.EmployerProfileUpdateInput = {};
    if (p.institutionNameBn !== undefined) {
      data.institutionNameBn = p.institutionNameBn;
    }
    if (p.institutionNameEn !== undefined) {
      data.institutionNameEn = p.institutionNameEn;
    }
    if (p.institutionType !== undefined) {
      data.institutionType = p.institutionType;
    }
    if (p.districtId !== undefined) {
      data.district =
        p.districtId === null ? { disconnect: true } : { connect: { id: p.districtId } };
      if (p.districtId === null) {
        data.upazila = { disconnect: true };
      }
    }
    if (p.upazilaId !== undefined) {
      data.upazila = p.upazilaId === null ? { disconnect: true } : { connect: { id: p.upazilaId } };
    }
    if (p.address !== undefined) {
      data.address = p.address;
    }
    if (p.contactPhone !== undefined) {
      data.contactPhone = p.contactPhone;
    }
    if (p.website !== undefined) {
      data.website = p.website;
    }
    if (p.foundedYear !== undefined) {
      data.foundedYear = p.foundedYear;
    }
    if (p.logoUrl !== undefined) {
      data.logoUrl = p.logoUrl;
    }
    if (p.about !== undefined) {
      data.about = p.about;
    }

    const createDistrictId = p.districtId === undefined ? null : p.districtId;
    const createUpazilaId = p.upazilaId === undefined ? null : p.upazilaId;

    const updatedProfile = await prisma.employerProfile.upsert({
      where: { userId: id },
      create: {
        userId: id,
        institutionNameBn: p.institutionNameBn ?? null,
        institutionNameEn: p.institutionNameEn ?? null,
        institutionType: p.institutionType ?? null,
        districtId: createDistrictId,
        upazilaId: createUpazilaId,
        address: p.address ?? null,
        contactPhone: p.contactPhone ?? null,
        website: p.website ?? null,
        foundedYear: p.foundedYear ?? null,
        logoUrl: p.logoUrl ?? null,
        about: p.about ?? null,
      },
      update: data,
      include: institutionProfileInclude,
    });

    const row = await prisma.user.findFirst({
      where: { id, deletedAt: null, roles: { has: UserType.EMPLOYER } },
      select: detailSelect,
    });

    await logAudit({
      actorId: user.id,
      action: "employer.update",
      resourceType: "employer",
      resourceId: id,
      diffJson: p,
    });

    return NextResponse.json({ data: row ?? { ...employerUser, employerProfile: updatedProfile } });
  },
  { permissions: ["employer:update"] },
);
