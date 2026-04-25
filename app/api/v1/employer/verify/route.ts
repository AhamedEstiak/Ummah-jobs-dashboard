import { NextResponse } from "next/server";

import { employerVerifyBodySchema } from "@/lib/api/employer/schemas";
import { mapEmployerMeResponse } from "@/lib/api/employer/me-mapper";
import { publicError } from "@/lib/api/public/errors";
import { requireEmployerAuth } from "@/lib/api/mobile/require-employer";
import { prisma } from "@/lib/db/prisma";
import { EmployerVerificationStatus } from "@/lib/generated/prisma/enums";
import { isAllowedVerificationDocumentUrl } from "@/lib/storage/verification-documents";

export async function POST(request: Request) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = employerVerifyBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid verification payload.", parsed.error.flatten());
  }
  const hasInvalidUrl = parsed.data.document_urls.some((url) => !isAllowedVerificationDocumentUrl(url));
  if (hasInvalidUrl) {
    return publicError(400, "invalid_document_url", "Verification documents must use approved storage URLs.");
  }

  const profile = auth.ctx.user.employerProfile;
  if (!profile) {
    return publicError(500, "server_error", "Employer profile is missing.");
  }

  if (profile.verificationStatus === EmployerVerificationStatus.VERIFIED) {
    return publicError(409, "already_verified", "Institution is already verified.");
  }

  if (profile.verificationStatus === EmployerVerificationStatus.PENDING) {
    return publicError(409, "already_pending", "A verification request is already pending review.");
  }

  const now = new Date();
  const payload = {
    document_urls: parsed.data.document_urls,
    ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
    submitted_at: now.toISOString(),
  };

  await prisma.employerProfile.update({
    where: { userId: auth.ctx.user.id },
    data: {
      verificationStatus: EmployerVerificationStatus.PENDING,
      verificationSubmittedAt: now,
      verificationDocuments: payload,
      verificationDecisionReason: null,
    },
  });

  const fresh = await prisma.user.findUniqueOrThrow({
    where: { id: auth.ctx.user.id },
    include: { employerProfile: true },
  });

  return NextResponse.json({ data: mapEmployerMeResponse(fresh) }, { status: 201 });
}
