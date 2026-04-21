import { NextResponse } from "next/server";
import type { Prisma } from "@/lib/generated/prisma/client";

import { listJobsQuerySchema } from "@/lib/api/admin/job-schemas";
import { jobListSelect } from "@/lib/api/admin/job-shared";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

export const GET = withAuth(
  async (request) => {
    const sp = new URL(request.url).searchParams;
    const raw = {
      page: sp.get("page") ?? undefined,
      limit: sp.get("limit") ?? undefined,
      status: sp.get("status") ?? undefined,
      categoryId: sp.get("categoryId") ?? undefined,
      districtId: sp.get("districtId") ?? undefined,
      upazilaId: sp.get("upazilaId") ?? undefined,
      employmentType: sp.get("employmentType") ?? undefined,
      q: sp.get("q") ?? undefined,
    };

    const parsed = listJobsQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters.", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { page, limit, status, categoryId, districtId, upazilaId, employmentType, q } = parsed.data;
    const skip = (page - 1) * limit;

    const where: Prisma.JobWhereInput = {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(districtId ? { districtId } : {}),
      ...(upazilaId ? { upazilaId } : {}),
      ...(employmentType ? { employmentType } : {}),
      ...(q
        ? {
            OR: [
              { titleBn: { contains: q, mode: "insensitive" } },
              { titleEn: { contains: q, mode: "insensitive" } },
              { descriptionBn: { contains: q, mode: "insensitive" } },
              { descriptionEn: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, rows] = await prisma.$transaction([
      prisma.job.count({ where }),
      prisma.job.findMany({
        where,
        select: jobListSelect,
        orderBy: [{ postedAt: "desc" }, { createdAt: "desc" }],
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      data: rows,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 0 },
    });
  },
  { permissions: ["job:read"] },
);
