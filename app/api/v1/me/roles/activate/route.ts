import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { mobileActivateRoleBodySchema } from "@/lib/api/mobile/schemas";
import { pickActiveRole, userRolesToApi } from "@/lib/api/mobile/pick-active-role";
import { requireMobileUserAuth } from "@/lib/api/mobile/require-mobile-user";
import { userWithMobileProfilesInclude } from "@/lib/api/mobile/user-query-include";
import { prisma } from "@/lib/db/prisma";
import { UserType } from "@/lib/generated/prisma/enums";

export async function POST(request: Request) {
  const auth = await requireMobileUserAuth(request);
  if (!auth.ok) return auth.response;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = mobileActivateRoleBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid payload.", parsed.error.flatten());
  }

  const { role } = parsed.data;
  const prismaRole = role === "employer" ? UserType.EMPLOYER : UserType.SEEKER;

  if (auth.ctx.user.roles.includes(prismaRole)) {
    const activeRole = pickActiveRole(auth.ctx.user.roles, role);
    return NextResponse.json({
      data: {
        roles: userRolesToApi(auth.ctx.user.roles),
        active_role: activeRole,
      },
    });
  }

  await prisma.$transaction(async (tx) => {
    const nextRoles = [...new Set([...auth.ctx.user.roles, prismaRole])];
    await tx.user.update({
      where: { id: auth.ctx.user.id },
      data: { roles: nextRoles },
    });

    if (role === "seeker") {
      await tx.seekerProfile.upsert({
        where: { userId: auth.ctx.user.id },
        create: { userId: auth.ctx.user.id },
        update: {},
      });
    } else {
      await tx.employerProfile.upsert({
        where: { userId: auth.ctx.user.id },
        create: { userId: auth.ctx.user.id },
        update: {},
      });
    }
  });

  const fresh = await prisma.user.findUniqueOrThrow({
    where: { id: auth.ctx.user.id },
    include: userWithMobileProfilesInclude,
  });

  const activeRole = pickActiveRole(fresh.roles, role);

  return NextResponse.json({
    data: {
      roles: userRolesToApi(fresh.roles),
      active_role: activeRole,
    },
  });
}
