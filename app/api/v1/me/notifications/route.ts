import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import {
  decodeNotificationCursor,
  encodeNotificationCursor,
  type NotificationCursor,
} from "@/lib/api/mobile/notification-cursor";
import { mobileNotificationsQuerySchema } from "@/lib/api/mobile/schemas";
import { requireSeekerAuth } from "@/lib/api/mobile/require-seeker";
import { prisma } from "@/lib/db/prisma";

function cursorWhere(cursor: NotificationCursor) {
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
  const parsed = mobileNotificationsQuerySchema.safeParse(Object.fromEntries(url.searchParams));
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid query parameters.", parsed.error.flatten());
  }

  const { limit, cursor: cursorRaw } = parsed.data;
  const cursor = cursorRaw ? decodeNotificationCursor(cursorRaw) : null;
  if (cursorRaw && !cursor) {
    return publicError(400, "invalid_cursor", "cursor is not valid.");
  }

  const rows = await prisma.inAppNotification.findMany({
    where: {
      userId: auth.ctx.user.id,
      ...(cursor ? { AND: [cursorWhere(cursor)] } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });

  const page = rows.slice(0, limit);
  const hasNext = rows.length > limit;
  const last = page[page.length - 1];
  const next_cursor =
    hasNext && last
      ? encodeNotificationCursor({
          createdAt: last.createdAt.toISOString(),
          id: last.id,
        })
      : null;

  return NextResponse.json({
    data: page.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      data: n.data,
      read_at: n.readAt?.toISOString() ?? null,
      created_at: n.createdAt.toISOString(),
    })),
    page_info: {
      next_cursor,
      has_next: hasNext,
      count: page.length,
    },
  });
}
