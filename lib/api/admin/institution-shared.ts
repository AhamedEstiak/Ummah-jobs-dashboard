import type { Prisma } from "@/lib/generated/prisma/client";

export const institutionProfileInclude = {
  district: { select: { id: true, code: true, nameEn: true, nameBn: true } },
  upazila: { select: { id: true, code: true, nameEn: true, nameBn: true } },
} satisfies Prisma.EmployerProfileInclude;
