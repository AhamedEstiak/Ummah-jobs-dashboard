import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { prisma } from "@/lib/db/prisma";
import { UserStatus } from "@/lib/generated/prisma/enums";

import { verifyMobileAccessToken } from "./jwt";
import { userWithMobileProfilesInclude } from "./user-query-include";

export type MobileUserAuthContext = {
  user: NonNullable<Awaited<ReturnType<typeof loadMobileUser>>>;
};

async function loadMobileUser(userId: string) {
  return prisma.user.findFirst({
    where: {
      id: userId,
      deletedAt: null,
      status: UserStatus.ACTIVE,
    },
    include: userWithMobileProfilesInclude,
  });
}

/** Any active mobile user with a valid access token (no role filter). */
export async function requireMobileUserAuth(request: Request): Promise<
  { ok: true; ctx: MobileUserAuthContext } | { ok: false; response: NextResponse }
> {
  const header = request.headers.get("authorization");
  const token =
    header?.startsWith("Bearer ") || header?.startsWith("bearer ")
      ? header.slice(7).trim()
      : null;

  if (!token) {
    return { ok: false, response: publicError(401, "unauthorized", "Missing Bearer access token.") };
  }

  let sub: string | undefined;
  try {
    const payload = await verifyMobileAccessToken(token);
    sub = typeof payload.sub === "string" ? payload.sub : undefined;
  } catch {
    return { ok: false, response: publicError(401, "invalid_token", "Access token is invalid or expired.") };
  }

  if (!sub) {
    return { ok: false, response: publicError(401, "invalid_token", "Access token subject is missing.") };
  }

  const user = await loadMobileUser(sub);
  if (!user) {
    return { ok: false, response: publicError(403, "forbidden", "Account is not available.") };
  }

  return { ok: true, ctx: { user } };
}
