import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/prisma";
import { withAuth } from "@/lib/auth/with-auth";

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

function toPositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return parsed;
}

export const GET = withAuth(
  async (request) => {
    const { searchParams } = new URL(request.url);
    const page = toPositiveInt(searchParams.get("page"), DEFAULT_PAGE);
    const pageSize = Math.min(
      toPositiveInt(searchParams.get("pageSize"), DEFAULT_PAGE_SIZE),
      MAX_PAGE_SIZE,
    );
    const skip = (page - 1) * pageSize;

    const [rows, total] = await Promise.all([
      prisma.auditLog.findMany({
        skip,
        take: pageSize,
        orderBy: { at: "desc" },
        include: {
          actor: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
      }),
      prisma.auditLog.count(),
    ]);

    return NextResponse.json({
      data: rows,
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  },
  {
    permissions: ["audit_log:read"],
  },
);
