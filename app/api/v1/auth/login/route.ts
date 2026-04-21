import { compare } from "bcryptjs";
import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { issueMobileSessionTokens } from "@/lib/api/mobile/issue-session";
import { mapMobileAuthUserResponse } from "@/lib/api/mobile/me-mapper";
import { mobileLoginBodySchema } from "@/lib/api/mobile/schemas";
import { prisma } from "@/lib/db/prisma";
import { UserStatus, UserType } from "@/lib/generated/prisma/enums";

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
  const userType = user_type === "employer" ? UserType.EMPLOYER : UserType.SEEKER;

  const user = await prisma.user.findFirst({
    where: {
      email,
      deletedAt: null,
      userType,
      status: UserStatus.ACTIVE,
    },
    include: { seekerProfile: true, employerProfile: true },
  });

  if (!user?.passwordHash) {
    return publicError(401, "invalid_credentials", "Email or password is incorrect.");
  }

  const ok = await compare(password, user.passwordHash);
  if (!ok) {
    return publicError(401, "invalid_credentials", "Email or password is incorrect.");
  }

  const tokens = await issueMobileSessionTokens(user.id);

  return NextResponse.json({
    data: {
      user: mapMobileAuthUserResponse(user),
      ...tokens,
    },
  });
}
