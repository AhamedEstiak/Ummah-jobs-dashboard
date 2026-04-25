import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { mobileLogoutBodySchema } from "@/lib/api/mobile/schemas";
import { revokeAllRefreshTokensForUser, revokeRefreshTokenByRaw } from "@/lib/api/mobile/refresh-token";
import { requireMobileUserAuth } from "@/lib/api/mobile/require-mobile-user";

export async function POST(request: Request) {
  let json: unknown = {};
  try {
    const text = await request.text();
    if (text.trim()) json = JSON.parse(text) as unknown;
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = mobileLogoutBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid logout payload.", parsed.error.flatten());
  }

  const { refresh_token, revoke_all } = parsed.data;

  if (revoke_all) {
    const auth = await requireMobileUserAuth(request);
    if (!auth.ok) return auth.response;
    await revokeAllRefreshTokensForUser(auth.ctx.user.id);
    return NextResponse.json({ data: { ok: true } });
  }

  if (refresh_token) {
    await revokeRefreshTokenByRaw(refresh_token);
    return NextResponse.json({ data: { ok: true } });
  }

  return publicError(
    400,
    "validation_error",
    "Provide refresh_token to revoke a session, or revoke_all: true with a valid Bearer access token.",
  );
}
