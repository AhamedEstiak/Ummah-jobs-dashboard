import { NextResponse } from "next/server";

import { institutionProfileInclude } from "@/lib/api/admin/institution-shared";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";
import { EmployerVerificationStatus, UserType } from "@/lib/generated/prisma/enums";

export const GET = withAuth(
  async () => {
    const rows = await prisma.employerProfile.findMany({
      where: {
        verificationStatus: EmployerVerificationStatus.PENDING,
        user: { roles: { has: UserType.EMPLOYER }, deletedAt: null },
      },
      include: {
        ...institutionProfileInclude,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            status: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
      orderBy: [{ verificationSubmittedAt: "asc" }, { updatedAt: "asc" }],
    });

    return NextResponse.json({ data: rows });
  },
  { permissions: ["employer:verify"] },
);
