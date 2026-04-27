import { publicError } from "@/lib/api/public/errors";
import { EmployerVerificationStatus } from "@/lib/generated/prisma/enums";

import type { EmployerAuthUser } from "./require-role";

type EmployerPostingVerificationResult =
  | { ok: true }
  | { ok: false; response: ReturnType<typeof publicError> };

export function requireEmployerVerifiedForPosting(
  user: EmployerAuthUser,
): EmployerPostingVerificationResult {
  const status = user.employerProfile?.verificationStatus ?? EmployerVerificationStatus.UNVERIFIED;
  if (status === EmployerVerificationStatus.VERIFIED) {
    return { ok: true };
  }

  return {
    ok: false,
    response: publicError(
      403,
      "employer_verification_required",
      "Employer verification approval is required before posting or updating jobs.",
      { verification_status: status.toLowerCase() },
    ),
  };
}
