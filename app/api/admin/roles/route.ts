import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/prisma";
import { withAuth } from "@/lib/auth/with-auth";

export const GET = withAuth(
  async () => {
    const roles = await prisma.role.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            userRoles: true,
            permissions: true,
          },
        },
      },
    });

    return NextResponse.json({ data: roles });
  },
  { roles: ["super_admin"] },
);
