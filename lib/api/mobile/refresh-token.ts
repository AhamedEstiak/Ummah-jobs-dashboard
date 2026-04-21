import { createHash, randomBytes } from "node:crypto";

import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

export const MOBILE_REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function hashOpaqueRefreshToken(raw: string): string {
  return createHash("sha256").update(raw, "utf8").digest("hex");
}

export function newOpaqueRefreshToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function storeRefreshToken(
  userId: string,
  rawToken: string,
  tx?: Prisma.TransactionClient,
): Promise<void> {
  const client = tx ?? prisma;
  const expiresAt = new Date(Date.now() + MOBILE_REFRESH_TOKEN_TTL_MS);
  await client.mobileRefreshToken.create({
    data: {
      userId,
      tokenHash: hashOpaqueRefreshToken(rawToken),
      expiresAt,
    },
  });
}

export async function consumeAndRotateRefreshToken(rawToken: string): Promise<
  | { ok: true; userId: string; newRawRefresh: string }
  | { ok: false; reason: "invalid" | "expired" | "revoked" }
> {
  const tokenHash = hashOpaqueRefreshToken(rawToken);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const row = await tx.mobileRefreshToken.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: now },
      },
    });

    if (!row) {
      const exists = await tx.mobileRefreshToken.findFirst({ where: { tokenHash } });
      if (!exists) return { ok: false, reason: "invalid" };
      if (exists.revokedAt) return { ok: false, reason: "revoked" };
      return { ok: false, reason: "expired" };
    }

    await tx.mobileRefreshToken.update({
      where: { id: row.id },
      data: { revokedAt: now },
    });

    const newRaw = newOpaqueRefreshToken();
    await storeRefreshToken(row.userId, newRaw, tx);
    return { ok: true, userId: row.userId, newRawRefresh: newRaw };
  });
}

export async function revokeRefreshTokenByRaw(rawToken: string): Promise<boolean> {
  const tokenHash = hashOpaqueRefreshToken(rawToken);
  const res = await prisma.mobileRefreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return res.count > 0;
}

export async function revokeAllRefreshTokensForUser(userId: string): Promise<void> {
  await prisma.mobileRefreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
