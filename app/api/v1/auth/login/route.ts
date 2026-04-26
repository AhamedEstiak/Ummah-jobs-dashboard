import { compare } from "bcryptjs";
import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { issueMobileSessionTokens } from "@/lib/api/mobile/issue-session";
import { mapMobileAuthUserResponse } from "@/lib/api/mobile/me-mapper";
import { pickActiveRole } from "@/lib/api/mobile/pick-active-role";
import { mobileLoginBodySchema } from "@/lib/api/mobile/schemas";
import { userWithMobileProfilesInclude } from "@/lib/api/mobile/user-query-include";
import { prisma } from "@/lib/db/prisma";
import { UserStatus } from "@/lib/generated/prisma/enums";

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = mobileLoginBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid login payload.", parsed.error.flatten());
  }

  const { email, password, user_type } = parsed.data;

  const user = await prisma.user.findFirst({
    where: {
      email,
      deletedAt: null,
      status: UserStatus.ACTIVE,
    },
    include: userWithMobileProfilesInclude,
  });

  if (!user?.passwordHash) {
    return publicError(401, "invalid_credentials", "Email or password is incorrect.");
  }

  const ok = await compare(password, user.passwordHash);
  if (!ok) {
    return publicError(401, "invalid_credentials", "Email or password is incorrect.");
  }

  const tokens = await issueMobileSessionTokens(user.id);
  const activeRole = pickActiveRole(user.roles, user_type ?? null);
  const requestedRole = user_type ?? null;
  const requestedRoleHonored =
    requestedRole === null || activeRole === requestedRole;

  return NextResponse.json({
    data: {
      user: mapMobileAuthUserResponse(user, activeRole),
      active_role: activeRole,
      requested_role: requestedRole,
      requested_role_honored: requestedRoleHonored,
      ...tokens,
    },
  });
}
