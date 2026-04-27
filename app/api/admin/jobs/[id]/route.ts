import { NextResponse } from "next/server";
import type { Prisma } from "@/lib/generated/prisma/client";

import { patchJobBodySchema } from "@/lib/api/admin/job-schemas";
import { jobDetailSelect } from "@/lib/api/admin/job-shared";
import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = withAuth<RouteContext>(
  async (_request, _ctx, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const job = await prisma.job.findFirst({
      where: { id, deletedAt: null },
      select: jobDetailSelect,
    });

    if (!job) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    return NextResponse.json({ data: job });
  },
  { permissions: ["job:read"] },
);

export const PATCH = withAuth<RouteContext>(
  async (request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const existing = await prisma.job.findFirst({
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

    const parsed = patchJobBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const p = parsed.data;
    const data: Prisma.JobUpdateInput = {};

    if (p.titleBn !== undefined) data.titleBn = p.titleBn;
    if (p.titleEn !== undefined) data.titleEn = p.titleEn;
    if (p.descriptionBn !== undefined) data.descriptionBn = p.descriptionBn;
    if (p.descriptionEn !== undefined) data.descriptionEn = p.descriptionEn;
    if (p.categoryId !== undefined) data.category = { connect: { id: p.categoryId } };
    if (p.districtId !== undefined) {
      data.district = p.districtId === null ? { disconnect: true } : { connect: { id: p.districtId } };
    }
    if (p.upazilaId !== undefined) {
      data.upazila = p.upazilaId === null ? { disconnect: true } : { connect: { id: p.upazilaId } };
    }
    if (p.employmentType !== undefined) data.employmentType = p.employmentType;
    if (p.accommodationType !== undefined) {
      data.accommodationType = p.accommodationType;
      data.isResidential = p.accommodationType === "PROVIDED";
    }
    if (p.isResidential !== undefined) data.isResidential = p.isResidential;
    if (p.salaryMin !== undefined) data.salaryMin = p.salaryMin;
    if (p.salaryMax !== undefined) data.salaryMax = p.salaryMax;
    if (p.salaryCurrency !== undefined) data.salaryCurrency = p.salaryCurrency;
    if (p.experienceMinYears !== undefined) data.experienceMinYears = p.experienceMinYears;
    if (p.genderRequirement !== undefined) data.genderRequirement = p.genderRequirement;
    if (p.vacancies !== undefined) data.vacancies = p.vacancies;
    if (p.applicationDeadline !== undefined) {
      data.applicationDeadline =
        p.applicationDeadline === null ? null : new Date(p.applicationDeadline);
    }
    if (p.contactPhone !== undefined) data.contactPhone = p.contactPhone;
    if (p.contactEmail !== undefined) data.contactEmail = p.contactEmail;
    if (p.isFeatured !== undefined) data.isFeatured = p.isFeatured;
    if (p.isEmergency !== undefined) data.isEmergency = p.isEmergency;
    if (p.postedAt !== undefined) {
      data.postedAt = p.postedAt === null ? null : new Date(p.postedAt);
    }
    if (p.status !== undefined) data.status = p.status;

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }

    const updated = await prisma.job.update({
      where: { id },
      data,
      select: jobDetailSelect,
    });

    await logAudit({
      actorId: user.id,
      action: "job.update",
      resourceType: "job",
      resourceId: id,
      diffJson: p as Prisma.InputJsonValue,
    });

    return NextResponse.json({ data: updated });
  },
  { permissions: ["job:update"] },
);

export const DELETE = withAuth<RouteContext>(
  async (_request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const existing = await prisma.job.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const now = new Date();
    const updated = await prisma.job.update({
      where: { id },
      data: { deletedAt: now },
      select: { id: true, deletedAt: true, status: true },
    });

    await logAudit({
      actorId: user.id,
      action: "job.soft_delete",
      resourceType: "job",
      resourceId: id,
      diffJson: { deletedAt: now.toISOString(), priorStatus: existing.status },
    });

    return NextResponse.json({ data: updated });
  },
  { permissions: ["job:delete"] },
);
