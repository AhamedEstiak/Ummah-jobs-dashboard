import { NextResponse } from "next/server";

import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";
import { EmployerVerificationStatus, UserType } from "@/lib/generated/prisma/enums";

type RouteContext = { params: Promise<{ id: string }> };

export const POST = withAuth<RouteContext>(
  async (_request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    const profile = await prisma.employerProfile.findUnique({
      where: { userId: id },
      include: {
        user: { select: { id: true, roles: true, deletedAt: true } },
      },
    });

    if (!profile || profile.user.deletedAt !== null || !profile.user.roles.includes(UserType.EMPLOYER)) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    if (profile.verificationStatus !== EmployerVerificationStatus.PENDING) {
      return NextResponse.json(
        { error: "Institution is not pending verification." },
        { status: 409 },
      );
    }

    const updated = await prisma.employerProfile.update({
      where: { userId: id },
      data: {
        verificationStatus: EmployerVerificationStatus.VERIFIED,
        verifiedAt: new Date(),
        verificationDecisionReason: null,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "employer.verification.verify",
      resourceType: "employer",
      resourceId: id,
      diffJson: {
        from: EmployerVerificationStatus.PENDING,
        to: EmployerVerificationStatus.VERIFIED,
      },
    });

    return NextResponse.json({ data: updated });
  },
  { permissions: ["employer:verify"] },
);
