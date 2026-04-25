import { describe, expect, it, vi } from "vitest";

import { EmployerVerificationStatus } from "@/lib/generated/prisma/enums";

const requireEmployerAuthMock = vi.fn();
const takeSimpleRateLimitMock = vi.fn();
const createPresignedVerificationUploadMock = vi.fn();
const getVerificationMaxUploadBytesMock = vi.fn();
const verifyVerificationFileNameMock = vi.fn();

vi.mock("@/lib/api/mobile/require-employer", () => ({
  requireEmployerAuth: requireEmployerAuthMock,
}));

vi.mock("@/lib/api/mobile/rate-limit", () => ({
  takeSimpleRateLimit: takeSimpleRateLimitMock,
}));

vi.mock("@/lib/storage/verification-documents", () => ({
  createPresignedVerificationUpload: createPresignedVerificationUploadMock,
  getVerificationMaxUploadBytes: getVerificationMaxUploadBytesMock,
  verifyVerificationFileName: verifyVerificationFileNameMock,
}));

describe("POST /api/v1/employer/verify/presign", () => {
  it("returns presigned upload target for unverified employer", async () => {
    requireEmployerAuthMock.mockResolvedValue({
      ok: true,
      ctx: {
        user: {
          id: "user_1",
          employerProfile: { verificationStatus: EmployerVerificationStatus.UNVERIFIED },
        },
      },
    });
    takeSimpleRateLimitMock.mockReturnValue({ ok: true, remaining: 29 });
    verifyVerificationFileNameMock.mockReturnValue({ baseName: "doc", extension: "pdf" });
    createPresignedVerificationUploadMock.mockResolvedValue({
      uploadUrl: "https://upload.example.com/put",
      fileUrl: "https://cdn.example.com/doc.pdf",
      objectKey: "employer-verification/user_1/doc.pdf",
    });
    getVerificationMaxUploadBytesMock.mockReturnValue(10 * 1024 * 1024);

    const { POST } = await import("@/app/api/v1/employer/verify/presign/route");
    const response = await POST(
      new Request("http://localhost/api/v1/employer/verify/presign", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          file_name: "doc.pdf",
          content_type: "application/pdf",
        }),
      }),
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      data: {
        upload_url: string;
        file_url: string;
        object_key: string;
        max_bytes: number;
      };
    };
    expect(body.data.upload_url).toBe("https://upload.example.com/put");
    expect(body.data.file_url).toBe("https://cdn.example.com/doc.pdf");
    expect(body.data.object_key).toContain("employer-verification/user_1/");
    expect(body.data.max_bytes).toBe(10 * 1024 * 1024);
  });

  it("returns 409 when employer verification is already pending", async () => {
    requireEmployerAuthMock.mockResolvedValue({
      ok: true,
      ctx: {
        user: {
          id: "user_2",
          employerProfile: { verificationStatus: EmployerVerificationStatus.PENDING },
        },
      },
    });

    const { POST } = await import("@/app/api/v1/employer/verify/presign/route");
    const response = await POST(
      new Request("http://localhost/api/v1/employer/verify/presign", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          file_name: "doc.pdf",
          content_type: "application/pdf",
        }),
      }),
    );

    expect(response.status).toBe(409);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("already_pending");
  });
});
