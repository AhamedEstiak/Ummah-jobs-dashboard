import { Prisma } from "@/lib/generated/prisma/client";

import { prisma } from "@/lib/db/prisma";

type LogAuditInput = {
  actorId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  diffJson?: Prisma.InputJsonValue | null | undefined;
  ip?: string | null;
  userAgent?: string | null;
};

/**
 * Best-effort audit logging: never break primary flows on logging failure.
 */
export async function logAudit(input: LogAuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        resourceType: input.resourceType,
        resourceId: input.resourceId ?? null,
        diffJson:
          input.diffJson === undefined
            ? undefined
            : input.diffJson === null
              ? Prisma.JsonNull
              : input.diffJson,
        ip: input.ip ?? null,
        userAgent: input.userAgent ?? null,
      },
    });
  } catch (error) {
    console.error("Failed to write audit log", error);
  }
}
