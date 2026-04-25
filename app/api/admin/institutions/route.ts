import { NextResponse } from "next/server";
import type { Prisma } from "@/lib/generated/prisma/client";

import { listInstitutionsQuerySchema } from "@/lib/api/admin/institution-schemas";
import { institutionProfileInclude } from "@/lib/api/admin/institution-shared";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";
import { UserType } from "@/lib/generated/prisma/enums";

const listSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  roles: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  employerProfile: { include: institutionProfileInclude },
} satisfies Prisma.UserSelect;

export const GET = withAuth(
  async (request) => {
    const sp = new URL(request.url).searchParams;
    const raw = {
      page: sp.get("page") ?? undefined,
      limit: sp.get("limit") ?? undefined,
      verificationStatus: sp.get("verificationStatus") ?? undefined,
      q: sp.get("q") ?? undefined,
    };

    const parsed = listInstitutionsQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters.", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { page, limit, verificationStatus, q } = parsed.data;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      roles: { has: UserType.EMPLOYER },
      ...(verificationStatus
        ? { employerProfile: { is: { verificationStatus } } }
        : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { phone: { contains: q, mode: "insensitive" } },
              {
                employerProfile: {
                  institutionNameEn: { contains: q, mode: "insensitive" },
                },
              },
              {
                employerProfile: {
                  institutionNameBn: { contains: q, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await prisma.$transaction([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: listSelect,
        orderBy: [{ updatedAt: "desc" }],
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      data: rows,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 0 },
    });
  },
  { permissions: ["employer:read"] },
);
