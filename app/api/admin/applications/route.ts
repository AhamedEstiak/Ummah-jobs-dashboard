import { NextResponse } from "next/server";
import type { Prisma } from "@/lib/generated/prisma/client";

import { listApplicationsQuerySchema } from "@/lib/api/admin/application-schemas";
import { applicationListSelect } from "@/lib/api/admin/application-shared";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

export const GET = withAuth(
  async (request) => {
    const sp = new URL(request.url).searchParams;
    const raw = {
      page: sp.get("page") ?? undefined,
      limit: sp.get("limit") ?? undefined,
      status: sp.get("status") ?? undefined,
      jobId: sp.get("jobId") ?? undefined,
      jobQ: sp.get("jobQ") ?? undefined,
      seekerUserId: sp.get("seekerUserId") ?? undefined,
      q: sp.get("q") ?? undefined,
    };

    const parsed = listApplicationsQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters.", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { page, limit, status, jobId, jobQ, seekerUserId, q } = parsed.data;
    const skip = (page - 1) * limit;

    const where: Prisma.ApplicationWhereInput = {
      ...(status ? { status } : {}),
      ...(jobId ? { jobId } : {}),
      ...(jobQ
        ? {
            job: {
              OR: [
                { titleEn: { contains: jobQ, mode: "insensitive" } },
                { titleBn: { contains: jobQ, mode: "insensitive" } },
              ],
            },
          }
        : {}),
      ...(seekerUserId ? { seekerUserId } : {}),
      ...(q
        ? {
            seeker: {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { email: { contains: q, mode: "insensitive" } },
                { phone: { contains: q, mode: "insensitive" } },
              ],
            },
          }
        : {}),
    };

    const [total, rows] = await prisma.$transaction([
      prisma.application.count({ where }),
      prisma.application.findMany({
        where,
        select: applicationListSelect,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      data: rows,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 0 },
    });
  },
  { permissions: ["application:read"] },
);
