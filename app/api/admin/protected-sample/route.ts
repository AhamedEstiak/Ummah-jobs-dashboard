import { NextResponse } from "next/server";

import { withAuth } from "@/lib/auth/with-auth";

export const GET = withAuth(
  async (_request, context) => {
    return NextResponse.json({
      message: "Protected admin API reached.",
      userId: context.user.id,
      roles: context.user.roles,
    });
  },
  { permissions: ["job:read"] },
);
