import { beforeEach, describe, expect, it, vi } from "vitest";

import { EmployerVerificationStatus } from "@/lib/generated/prisma/enums";

const requireEmployerAuthMock = vi.fn();
const prismaMock = {
  district: { findFirst: vi.fn() },
  upazila: { findFirst: vi.fn() },
  category: { findFirst: vi.fn() },
  job: {
    findMany: vi.fn(),
    create: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    findFirstOrThrow: vi.fn(),
  },
};

vi.mock("@/lib/api/mobile/require-employer", () => ({
  requireEmployerAuth: requireEmployerAuthMock,
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: prismaMock,
}));

const nonVerifiedStatuses = [
  EmployerVerificationStatus.UNVERIFIED,
  EmployerVerificationStatus.PENDING,
  EmployerVerificationStatus.REJECTED,
];

describe("Employer job verification gates", () => {
  beforeEach(() => {
    requireEmployerAuthMock.mockReset();
  });

  it.each(nonVerifiedStatuses)(
    "blocks POST /api/v1/employer/jobs for %s employers",
    async (status) => {
      requireEmployerAuthMock.mockResolvedValue({
        ok: true,
        ctx: {
          user: {
            id: "user_1",
            employerProfile: { verificationStatus: status },
          },
        },
      });

      const { POST } = await import("@/app/api/v1/employer/jobs/route");
      const response = await POST(
        new Request("http://localhost/api/v1/employer/jobs", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({}),
        }),
      );

      expect(response.status).toBe(403);
      const body = (await response.json()) as { error: { code: string } };
      expect(body.error.code).toBe("employer_verification_required");
    },
  );

  it("allows verified employers to pass posting gate on POST", async () => {
    requireEmployerAuthMock.mockResolvedValue({
      ok: true,
      ctx: {
        user: {
          id: "user_2",
          employerProfile: { verificationStatus: EmployerVerificationStatus.VERIFIED },
        },
      },
    });

    const { POST } = await import("@/app/api/v1/employer/jobs/route");
    const response = await POST(
      new Request("http://localhost/api/v1/employer/jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "not-json",
      }),
    );

    expect(response.status).not.toBe(403);
  });

  it.each(nonVerifiedStatuses)(
    "blocks PATCH /api/v1/employer/jobs/[id] for %s employers",
    async (status) => {
      requireEmployerAuthMock.mockResolvedValue({
        ok: true,
        ctx: {
          user: {
            id: "user_3",
            employerProfile: { verificationStatus: status },
          },
        },
      });

      const { PATCH } = await import("@/app/api/v1/employer/jobs/[id]/route");
      const response = await PATCH(
        new Request("http://localhost/api/v1/employer/jobs/ckabcdefghijklmnopqrstuv", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({}),
        }),
        { params: Promise.resolve({ id: "ckabcdefghijklmnopqrstuv" }) },
      );

      expect(response.status).toBe(403);
      const body = (await response.json()) as { error: { code: string } };
      expect(body.error.code).toBe("employer_verification_required");
    },
  );
});
