import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/prisma";

import { decodeJobFeedCursor } from "./cursor";
import { publicError } from "./errors";
import {
  buildPublicJobsWhere,
  mapPublicJobListItem,
  nextCursorFromRows,
  publicJobListSelect,
} from "./job-shared";
import type { PublicJobsListQuery } from "./schemas";

export async function publicJobsListResponse(query: PublicJobsListQuery) {
  const cursor = query.cursor ? decodeJobFeedCursor(query.cursor) : null;
  if (query.cursor && !cursor) {
    return publicError(400, "invalid_cursor", "The cursor parameter is invalid or expired.");
  }

  const where = buildPublicJobsWhere(query, cursor);
  const take = query.limit + 1;

  const rows = await prisma.job.findMany({
    where,
    select: publicJobListSelect,
    orderBy: [{ approvedAt: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    take,
  });

  const hasNext = rows.length > query.limit;
  const page = hasNext ? rows.slice(0, query.limit) : rows;

  return NextResponse.json({
    data: page.map(mapPublicJobListItem),
    page_info: {
      next_cursor: hasNext ? nextCursorFromRows(page) : null,
      has_next: hasNext,
      count: page.length,
    },
  });
}
