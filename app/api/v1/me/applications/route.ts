import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import {
  mapPublicJobListItem,
  publicJobListSelect,
} from "@/lib/api/public/job-shared";
import { decodeSavedJobCursor, encodeSavedJobCursor, type SavedJobCursor } from "@/lib/api/mobile/saved-job-cursor";
import { mobileSavedJobsQuerySchema } from "@/lib/api/mobile/schemas";
import { requireSeekerAuth } from "@/lib/api/mobile/require-seeker";
import { prisma } from "@/lib/db/prisma";
import type { ApplicationStatus } from "@/lib/generated/prisma/enums";

function applicationStatusToApi(status: ApplicationStatus): string {
  return status.toLowerCase();
}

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
  const auth = await requireSeekerAuth(request);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const parsed = mobileSavedJobsQuerySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid query parameters.", parsed.error.flatten());
  }

  const { limit, cursor: cursorRaw } = parsed.data;
  const cursor = cursorRaw ? decodeSavedJobCursor(cursorRaw) : null;
  if (cursorRaw && !cursor) {
    return publicError(400, "invalid_cursor", "cursor is not valid.");
  }

  const rows = await prisma.application.findMany({
    where: {
      seekerUserId: auth.ctx.user.id,
      ...(cursor ? { AND: [appCursorWhere(cursor)] } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    select: {
      id: true,
      status: true,
      coverLetter: true,
      createdAt: true,
      updatedAt: true,
      job: { select: publicJobListSelect },
    },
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
    data: page.map((row) => ({
      id: row.id,
      status: applicationStatusToApi(row.status),
      cover_letter: row.coverLetter,
      created_at: row.createdAt.toISOString(),
      updated_at: row.updatedAt.toISOString(),
      job: mapPublicJobListItem(row.job),
    })),
    page_info: {
      next_cursor,
      has_next: hasNext,
      count: page.length,
    },
  });
}
