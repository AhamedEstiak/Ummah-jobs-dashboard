import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { mobileDeviceTokenBodySchema } from "@/lib/api/mobile/schemas";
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

  const parsed = mobileDeviceTokenBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid device token payload.", parsed.error.flatten());
  }

  const { token, platform } = parsed.data;

  await prisma.pushDeviceToken.upsert({
    where: {
      userId_token: { userId: auth.ctx.user.id, token },
    },
    create: {
      userId: auth.ctx.user.id,
      token,
      platform,
    },
    update: { platform },
  });

  return NextResponse.json({ data: { ok: true } });
}
