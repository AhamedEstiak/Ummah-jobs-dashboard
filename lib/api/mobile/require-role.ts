import type { Prisma } from "@/lib/generated/prisma/client";
import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { prisma } from "@/lib/db/prisma";
import { UserStatus, UserType } from "@/lib/generated/prisma/enums";

import { verifyMobileAccessToken } from "./jwt";

export type MobileRole = "seeker" | "employer";

const prismaRole = (role: MobileRole) =>
  role === "employer" ? UserType.EMPLOYER : UserType.SEEKER;

export type EmployerAuthUser = Prisma.UserGetPayload<{
  include: { employerProfile: true };
}>;

export type SeekerAuthUser = Prisma.UserGetPayload<{
  include: {
    seekerProfile: {
      include: {
        district: { select: { nameBn: true; nameEn: true } };
        upazila: { select: { nameBn: true; nameEn: true } };
      };
    };
  };
}>;

export type EmployerAuthContext = { user: EmployerAuthUser };
export type SeekerAuthContext = { user: SeekerAuthUser };

async function loadEmployerForRole(userId: string): Promise<EmployerAuthUser | null> {
  return prisma.user.findFirst({
    where: {
      id: userId,
      deletedAt: null,
      status: UserStatus.ACTIVE,
      roles: { has: UserType.EMPLOYER },
    },
    include: { employerProfile: true },
  });
}

async function loadSeekerForRole(userId: string): Promise<SeekerAuthUser | null> {
  return prisma.user.findFirst({
    where: {
      id: userId,
      deletedAt: null,
      status: UserStatus.ACTIVE,
      roles: { has: UserType.SEEKER },
    },
    include: {
      seekerProfile: {
        include: {
          district: { select: { nameBn: true, nameEn: true } },
          upazila: { select: { nameBn: true, nameEn: true } },
        },
      },
    },
  });
}

export function requireRole(
  request: Request,
  role: "employer",
): Promise<{ ok: true; ctx: EmployerAuthContext } | { ok: false; response: NextResponse }>;
export function requireRole(
  request: Request,
  role: "seeker",
): Promise<{ ok: true; ctx: SeekerAuthContext } | { ok: false; response: NextResponse }>;
export async function requireRole(
  request: Request,
  role: MobileRole,
): Promise<
  | { ok: true; ctx: EmployerAuthContext }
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

  const label = prismaRole(role) === UserType.EMPLOYER ? "employer" : "seeker";

  if (role === "employer") {
    const user = await loadEmployerForRole(sub);
    if (!user) {
      return {
        ok: false,
        response: publicError(
          403,
          "role_not_activated",
          `This account has not activated the ${label} role yet.`,
        ),
      };
    }
    return { ok: true, ctx: { user } };
  }

  const user = await loadSeekerForRole(sub);
  if (!user) {
    return {
      ok: false,
      response: publicError(
        403,
        "role_not_activated",
        `This account has not activated the ${label} role yet.`,
      ),
    };
  }
  return { ok: true, ctx: { user } };
}
