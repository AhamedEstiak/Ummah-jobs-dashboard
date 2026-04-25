import { describe, expect, it, vi } from "vitest";

import { EmployerVerificationStatus } from "@/lib/generated/prisma/enums";

const requireEmployerAuthMock = vi.fn();
const mapEmployerMeResponseMock = vi.fn();
const isAllowedVerificationDocumentUrlMock = vi.fn();
const prismaEmployerProfileUpdateMock = vi.fn();
const prismaUserFindUniqueOrThrowMock = vi.fn();

vi.mock("@/lib/api/mobile/require-employer", () => ({
  requireEmployerAuth: requireEmployerAuthMock,
}));

vi.mock("@/lib/api/employer/me-mapper", () => ({
  mapEmployerMeResponse: mapEmployerMeResponseMock,
}));

vi.mock("@/lib/storage/verification-documents", () => ({
  isAllowedVerificationDocumentUrl: isAllowedVerificationDocumentUrlMock,
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    employerProfile: {
      update: prismaEmployerProfileUpdateMock,
    },
    user: {
      findUniqueOrThrow: prismaUserFindUniqueOrThrowMock,
    },
  },
}));

describe("POST /api/v1/employer/verify", () => {
  it("returns invalid_document_url when document host is not allowlisted", async () => {
    requireEmployerAuthMock.mockResolvedValue({
      ok: true,
      ctx: {
        user: {
          id: "user_1",
          employerProfile: { verificationStatus: EmployerVerificationStatus.UNVERIFIED },
        },
      },
    });
    isAllowedVerificationDocumentUrlMock.mockReturnValue(false);

    const { POST } = await import("@/app/api/v1/employer/verify/route");
    const response = await POST(
      new Request("http://localhost/api/v1/employer/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          document_urls: ["https://evil.example.com/proof.pdf"],
          notes: "Please review",
        }),
      }),
    );

    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("invalid_document_url");
    expect(prismaEmployerProfileUpdateMock).not.toHaveBeenCalled();
  });

  it("accepts allowlisted documents and updates employer profile", async () => {
    requireEmployerAuthMock.mockResolvedValue({
      ok: true,
      ctx: {
        user: {
          id: "user_2",
          employerProfile: { verificationStatus: EmployerVerificationStatus.UNVERIFIED },
        },
      },
    });
    isAllowedVerificationDocumentUrlMock.mockReturnValue(true);
    prismaEmployerProfileUpdateMock.mockResolvedValue(undefined);
    prismaUserFindUniqueOrThrowMock.mockResolvedValue({ id: "user_2", employerProfile: {} });
    mapEmployerMeResponseMock.mockReturnValue({ id: "user_2", profile: { verification_status: "pending" } });

    const { POST } = await import("@/app/api/v1/employer/verify/route");
    const response = await POST(
      new Request("http://localhost/api/v1/employer/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          document_urls: ["https://cdn.example.com/proof.pdf"],
          notes: "Docs uploaded",
        }),
      }),
    );

    expect(response.status).toBe(201);
    expect(prismaEmployerProfileUpdateMock).toHaveBeenCalledTimes(1);
    const body = (await response.json()) as { data: { profile: { verification_status: string } } };
    expect(body.data.profile.verification_status).toBe("pending");
  });
});
