import { NextResponse } from "next/server";

import {
  employerApplicationListSelect,
  mapEmployerApplicationApiRow,
} from "@/lib/api/employer/application-mapper";
import { employerApplicationsQuerySchema } from "@/lib/api/employer/schemas";
import { publicError } from "@/lib/api/public/errors";
import { decodeSavedJobCursor, encodeSavedJobCursor, type SavedJobCursor } from "@/lib/api/mobile/saved-job-cursor";
import { requireEmployerAuth } from "@/lib/api/mobile/require-employer";
import { prisma } from "@/lib/db/prisma";

function appCursorWhere(cursor: SavedJobCursor) {
  return {
    OR: [
      { createdAt: { lt: new Date(cursor.createdAt) } },
      {
        AND: [{ createdAt: new Date(cursor.createdAt) }, { id: { lt: cursor.id } }],
      },
    ],
  };
}

export async function GET(request: Request) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const parsed = employerApplicationsQuerySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid query parameters.", parsed.error.flatten());
  }

  const { limit, cursor: cursorRaw, job_id, status } = parsed.data;
  const cursor = cursorRaw ? decodeSavedJobCursor(cursorRaw) : null;
  if (cursorRaw && !cursor) {
    return publicError(400, "invalid_cursor", "cursor is not valid.");
  }

  const rows = await prisma.application.findMany({
    where: {
      job: {
        employerUserId: auth.ctx.user.id,
        deletedAt: null,
        ...(job_id ? { id: job_id } : {}),
      },
      ...(status ? { status } : {}),
      ...(cursor ? { AND: [appCursorWhere(cursor)] } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    select: employerApplicationListSelect,
  });

  const page = rows.slice(0, limit);
  const hasNext = rows.length > limit;
  const last = page[page.length - 1];
  const next_cursor =
    hasNext && last
      ? encodeSavedJobCursor({
          createdAt: last.createdAt.toISOString(),
          id: last.id,
        })
      : null;

  return NextResponse.json({
    data: page.map((row) => mapEmployerApplicationApiRow(row)),
    page_info: {
      next_cursor,
      has_next: hasNext,
      count: page.length,
    },
  });
}
