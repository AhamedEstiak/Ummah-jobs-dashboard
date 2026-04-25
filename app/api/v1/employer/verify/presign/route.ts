import { NextResponse } from "next/server";

import { employerVerifyPresignBodySchema } from "@/lib/api/employer/schemas";
import { takeSimpleRateLimit } from "@/lib/api/mobile/rate-limit";
import { requireEmployerAuth } from "@/lib/api/mobile/require-employer";
import { publicError } from "@/lib/api/public/errors";
import { EmployerVerificationStatus } from "@/lib/generated/prisma/enums";
import {
  createPresignedVerificationUpload,
  getVerificationMaxUploadBytes,
  verifyVerificationFileName,
} from "@/lib/storage/verification-documents";

export async function POST(request: Request) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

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

  const limit = takeSimpleRateLimit({
    key: `verify-presign:${auth.ctx.user.id}`,
    maxRequests: 30,
    windowMs: 10 * 60 * 1000,
  });
  if (!limit.ok) {
    return publicError(429, "rate_limited", "Too many upload requests. Please try again later.", {
      retry_after_sec: limit.retryAfterSec,
    });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = employerVerifyPresignBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid presign payload.", parsed.error.flatten());
  }

  const fileMeta = verifyVerificationFileName(parsed.data.file_name);
  if (!fileMeta) {
    return publicError(400, "invalid_file_name", "Unsupported file name or extension.");
  }

  const upload = await createPresignedVerificationUpload({
    userId: auth.ctx.user.id,
    fileName: parsed.data.file_name,
    contentType: parsed.data.content_type,
  });

  return NextResponse.json({
    data: {
      upload_url: upload.uploadUrl,
      file_url: upload.fileUrl,
      object_key: upload.objectKey,
      max_bytes: getVerificationMaxUploadBytes(),
    },
  });
}
