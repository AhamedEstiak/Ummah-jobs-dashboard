import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/prisma";
import { withAuth } from "@/lib/auth/with-auth";

export const GET = withAuth(
  async () => {
    const permissions = await prisma.permission.findMany({
      orderBy: [{ resource: "asc" }, { action: "asc" }],
    });

    return NextResponse.json({ data: permissions });
  },
  { roles: ["super_admin"] },
);
