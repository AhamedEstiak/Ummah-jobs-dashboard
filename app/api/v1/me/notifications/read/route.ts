import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { mobileNotificationsReadBodySchema } from "@/lib/api/mobile/schemas";
import { requireSeekerAuth } from "@/lib/api/mobile/require-seeker";
import { prisma } from "@/lib/db/prisma";

export async function POST(request: Request) {
  const auth = await requireSeekerAuth(request);
  if (!auth.ok) return auth.response;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = mobileNotificationsReadBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid payload.", parsed.error.flatten());
  }

  const now = new Date();

  if (parsed.data.mark_all) {
    await prisma.inAppNotification.updateMany({
      where: { userId: auth.ctx.user.id, readAt: null },
      data: { readAt: now },
    });
    return NextResponse.json({ data: { ok: true } });
  }

  const ids = parsed.data.ids ?? [];
  await prisma.inAppNotification.updateMany({
    where: { userId: auth.ctx.user.id, id: { in: ids }, readAt: null },
    data: { readAt: now },
  });

  return NextResponse.json({ data: { ok: true } });
}
