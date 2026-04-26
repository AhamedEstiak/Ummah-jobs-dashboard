import { hash } from "bcryptjs";
import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { issueMobileSessionTokens } from "@/lib/api/mobile/issue-session";
import { mobileRegisterBodySchema } from "@/lib/api/mobile/schemas";
import { mapMobileAuthUserResponse } from "@/lib/api/mobile/me-mapper";
import { userWithMobileProfilesInclude } from "@/lib/api/mobile/user-query-include";
import { prisma } from "@/lib/db/prisma";
import { InstitutionType, UserStatus, UserType } from "@/lib/generated/prisma/enums";

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = mobileRegisterBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid registration payload.", parsed.error.flatten());
  }

  const {
    email,
    password,
    name,
    phone,
    locale,
    user_type,
    institution_name_bn,
    institution_name_en,
    institution_type,
  } = parsed.data;

  try {
    const passwordHash = await hash(password, 10);
    const institutionTypeByApi: Record<string, InstitutionType> = {
      madrasa: InstitutionType.MADRASA,
      mosque: InstitutionType.MOSQUE,
      school: InstitutionType.SCHOOL,
      islamic_center: InstitutionType.ISLAMIC_CENTER,
      hafez_khana: InstitutionType.HAFEZ_KHANA,
      maktab: InstitutionType.MAKTAB,
    };
    const institutionTypePrisma =
      institution_type !== undefined ? institutionTypeByApi[institution_type] : undefined;

    const user =
      user_type === "employer"
        ? await prisma.user.create({
            data: {
              email,
              passwordHash,
              name: name ?? null,
              phone: phone ?? null,
              roles: [UserType.EMPLOYER],
              status: UserStatus.ACTIVE,
              locale: locale ?? "bn",
              employerProfile: {
                create: {
                  institutionNameBn: institution_name_bn ?? null,
                  institutionNameEn: institution_name_en ?? null,
                  ...(institutionTypePrisma ? { institutionType: institutionTypePrisma } : {}),
                },
              },
            },
            include: userWithMobileProfilesInclude,
          })
        : await prisma.user.create({
            data: {
              email,
              passwordHash,
              name: name ?? null,
              phone: phone ?? null,
              roles: [UserType.SEEKER],
              status: UserStatus.ACTIVE,
              locale: locale ?? "bn",
              seekerProfile: {
                create: {
                  fullNameEn: name ?? null,
                },
              },
            },
            include: userWithMobileProfilesInclude,
          });

    const tokens = await issueMobileSessionTokens(user.id);
    const activeRole = user_type === "employer" ? ("employer" as const) : ("seeker" as const);

    return NextResponse.json(
      {
        data: {
          user: mapMobileAuthUserResponse(user, activeRole),
          active_role: activeRole,
          ...tokens,
        },
      },
      { status: 201 },
    );
  } catch (e: unknown) {
    if (typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002") {
      return publicError(409, "conflict", "Email or phone is already registered.");
    }
    throw e;
  }
}
