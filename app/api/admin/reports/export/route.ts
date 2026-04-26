import { NextResponse } from "next/server";

import {
  exportFilenameBase,
  reportsPayloadToCsv,
  resolveExportScope,
  sliceReportForScope,
} from "@/lib/api/admin/reports-export";
import { fetchReportsSummaryData } from "@/lib/api/admin/reports-summary";
import { withAuth } from "@/lib/auth/with-auth";

export const GET = withAuth(
  async (request) => {
    const url = new URL(request.url);
    const format = (url.searchParams.get("format") ?? "").toLowerCase();
    const scope = resolveExportScope(url.searchParams.get("scope"));

    if (format !== "csv" && format !== "json") {
      return NextResponse.json(
        { error: { message: "Invalid or missing format. Use format=csv or format=json." } },
        { status: 400 },
      );
    }

    const data = await fetchReportsSummaryData();
    const sliced = sliceReportForScope(data, scope);
    const base = exportFilenameBase(scope);

    if (format === "json") {
      const body = JSON.stringify(sliced, null, 2);
      return new NextResponse(body, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${base}.json"`,
        },
      });
    }

    const csv = reportsPayloadToCsv(sliced as Record<string, unknown>);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${base}.csv"`,
      },
    });
  },
  { permissions: ["report:export"] },
);
