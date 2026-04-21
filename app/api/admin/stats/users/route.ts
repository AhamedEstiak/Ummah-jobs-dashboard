import { NextResponse } from "next/server";

import {
  buildDailySeries,
  countUsersCreatedBetween,
  fetchNewUserCountsByDaySince,
  fetchUserAggregateCounts,
} from "@/lib/api/admin/stats-shared";
import { withAuth } from "@/lib/auth/with-auth";

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export const GET = withAuth(
  async () => {
    const now = new Date();
    const todayStart = startOfUtcDay(now);
    const day30Start = new Date(todayStart);
    day30Start.setUTCDate(day30Start.getUTCDate() - 29);

    const day7Start = new Date(todayStart);
    day7Start.setUTCDate(day7Start.getUTCDate() - 6);

    const nextDay = new Date(todayStart);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    const [summary, last30DaysMap, newLast7Days, newLast30Days] = await Promise.all([
      fetchUserAggregateCounts(),
      fetchNewUserCountsByDaySince(day30Start),
      countUsersCreatedBetween(day7Start, nextDay),
      countUsersCreatedBetween(day30Start, nextDay),
    ]);

    const registrationsLast30Days = buildDailySeries(30, last30DaysMap);

    return NextResponse.json({
      data: {
        summary,
        newUsers: {
          last7Days: newLast7Days,
          last30Days: newLast30Days,
        },
        registrationsLast30Days,
      },
    });
  },
  { permissions: ["user:read"] },
);
