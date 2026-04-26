import { NextResponse } from "next/server";

import { fetchReportsSummaryData } from "@/lib/api/admin/reports-summary";
import { withAuth } from "@/lib/auth/with-auth";

export const GET = withAuth(
  async () => {
    const data = await fetchReportsSummaryData();
    return NextResponse.json({ data });
  },
  { permissions: ["report:read"] },
);
