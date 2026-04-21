import { NextResponse } from "next/server";

import { fetchApplicationStatusCounts } from "@/lib/api/admin/stats-shared";
import { withAuth } from "@/lib/auth/with-auth";

export const GET = withAuth(
  async () => {
    const { total, byStatus } = await fetchApplicationStatusCounts();

    return NextResponse.json({
      data: {
        total,
        byStatus,
      },
    });
  },
  { permissions: ["application:read"] },
);
