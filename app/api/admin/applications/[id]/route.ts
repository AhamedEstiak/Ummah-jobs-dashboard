import { NextResponse } from "next/server";

import { applicationDetailSelect } from "@/lib/api/admin/application-shared";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export const GET = withAuth<RouteContext>(
  async (_request, _ctx, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const application = await prisma.application.findUnique({
      where: { id },
      select: applicationDetailSelect,
    });

    if (!application) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    return NextResponse.json({ data: application });
  },
  { permissions: ["application:read"] },
);
