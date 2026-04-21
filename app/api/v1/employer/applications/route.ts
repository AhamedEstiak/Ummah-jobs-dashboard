import { NextResponse } from "next/server";

import { employerJobListSelect, mapEmployerJobSummary } from "@/lib/api/employer/job-mapper";
import { employerApplicationsQuerySchema } from "@/lib/api/employer/schemas";
import { publicError } from "@/lib/api/public/errors";
import { decodeSavedJobCursor, encodeSavedJobCursor, type SavedJobCursor } from "@/lib/api/mobile/saved-job-cursor";
import { requireEmployerAuth } from "@/lib/api/mobile/require-employer";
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
    select: {
      id: true,
      status: true,
      coverLetter: true,
      createdAt: true,
      updatedAt: true,
      job: { select: employerJobListSelect },
      seeker: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          seekerProfile: {
            select: {
              fullNameBn: true,
              fullNameEn: true,
              districtId: true,
              upazilaId: true,
            },
          },
        },
      },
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
      job: mapEmployerJobSummary(row.job),
      seeker: {
        id: row.seeker.id,
        name: row.seeker.name,
        email: row.seeker.email,
        phone: row.seeker.phone,
        profile: {
          full_name_bn: row.seeker.seekerProfile?.fullNameBn ?? null,
          full_name_en: row.seeker.seekerProfile?.fullNameEn ?? null,
          district_id: row.seeker.seekerProfile?.districtId ?? null,
          upazila_id: row.seeker.seekerProfile?.upazilaId ?? null,
        },
      },
    })),
    page_info: {
      next_cursor,
      has_next: hasNext,
      count: page.length,
    },
  });
}
