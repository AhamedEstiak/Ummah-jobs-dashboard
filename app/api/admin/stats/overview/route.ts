import { NextResponse } from "next/server";

import {
  STATS_OVERVIEW_PERMISSIONS,
  fetchApplicationStatusCounts,
  fetchEmployerVerificationCounts,
  fetchJobStatusCounts,
  fetchUserAggregateCounts,
} from "@/lib/api/admin/stats-shared";
import { withAuth } from "@/lib/auth/with-auth";

export const GET = withAuth(
  async () => {
    const [users, jobs, applications, employerVerification] = await Promise.all([
      fetchUserAggregateCounts(),
      fetchJobStatusCounts(),
      fetchApplicationStatusCounts(),
      fetchEmployerVerificationCounts(),
    ]);

    return NextResponse.json({
      data: {
        users,
        jobs,
        applications,
        employers: {
          verification: employerVerification,
        },
      },
    });
  },
  { permissions: [...STATS_OVERVIEW_PERMISSIONS] },
);
