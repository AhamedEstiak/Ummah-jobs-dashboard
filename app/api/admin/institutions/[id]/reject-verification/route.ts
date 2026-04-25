import { NextResponse } from "next/server";

import { rejectInstitutionVerificationBodySchema } from "@/lib/api/admin/institution-schemas";
import { logAudit } from "@/lib/audit/log-audit";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";
import { EmployerVerificationStatus, UserType } from "@/lib/generated/prisma/enums";

type RouteContext = { params: Promise<{ id: string }> };

export const POST = withAuth<RouteContext>(
  async (request, { user }, routeContext) => {
    const { id } = (await routeContext?.params) ?? {};
    if (!id) {
      return NextResponse.json({ error: "Missing id." }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const parsed = rejectInstitutionVerificationBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { reason } = parsed.data;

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
        verificationStatus: EmployerVerificationStatus.REJECTED,
        verifiedAt: null,
        verificationDecisionReason: reason,
      },
    });

    await logAudit({
      actorId: user.id,
      action: "employer.verification.reject",
      resourceType: "employer",
      resourceId: id,
      diffJson: {
        from: EmployerVerificationStatus.PENDING,
        to: EmployerVerificationStatus.REJECTED,
        reason,
      },
    });

    return NextResponse.json({ data: updated });
  },
  { permissions: ["employer:verify"] },
);
