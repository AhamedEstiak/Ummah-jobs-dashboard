import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { prisma } from "@/lib/db/prisma";
import { UserStatus, UserType } from "@/lib/generated/prisma/enums";

import { verifyMobileAccessToken } from "./jwt";

export type SeekerAuthContext = {
  user: NonNullable<Awaited<ReturnType<typeof loadSeekerUser>>>;
};

async function loadSeekerUser(userId: string) {
  return prisma.user.findFirst({
    where: {
      id: userId,
      deletedAt: null,
      userType: UserType.SEEKER,
      status: UserStatus.ACTIVE,
    },
    include: { seekerProfile: true },
  });
}

export async function requireSeekerAuth(request: Request): Promise<
  | { ok: true; ctx: SeekerAuthContext }
  | { ok: false; response: NextResponse }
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

  const user = await loadSeekerUser(sub);
  if (!user) {
    return { ok: false, response: publicError(403, "forbidden", "Seeker account is not available.") };
  }

  return { ok: true, ctx: { user } };
}
