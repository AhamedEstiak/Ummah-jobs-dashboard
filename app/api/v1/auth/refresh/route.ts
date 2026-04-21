import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { MOBILE_ACCESS_TOKEN_TTL_SEC, signMobileAccessToken } from "@/lib/api/mobile/jwt";
import { consumeAndRotateRefreshToken } from "@/lib/api/mobile/refresh-token";
import { mobileRefreshBodySchema } from "@/lib/api/mobile/schemas";

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = mobileRefreshBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid refresh payload.", parsed.error.flatten());
  }

  const result = await consumeAndRotateRefreshToken(parsed.data.refresh_token);
  if (!result.ok) {
    const code =
      result.reason === "invalid"
        ? "invalid_refresh_token"
        : result.reason === "revoked"
          ? "refresh_token_revoked"
          : "refresh_token_expired";
    return publicError(401, code, "Refresh token is not valid.");
  }

  const access_token = await signMobileAccessToken(result.userId);

  return NextResponse.json({
    data: {
      access_token,
      refresh_token: result.newRawRefresh,
      token_type: "Bearer" as const,
      expires_in: MOBILE_ACCESS_TOKEN_TTL_SEC,
    },
  });
}
