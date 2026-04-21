import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { publicDistrictIdParamSchema } from "@/lib/api/public/schemas";
import { prisma } from "@/lib/db/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const parsedId = publicDistrictIdParamSchema.safeParse({ id });
  if (!parsedId.success) {
    return publicError(400, "invalid_params", "Invalid district id.", parsedId.error.flatten());
  }

  const district = await prisma.district.findFirst({
    where: { id: parsedId.data.id },
    select: { id: true },
  });
  if (!district) {
    return publicError(404, "not_found", "District not found.");
  }

  const rows = await prisma.upazila.findMany({
    where: { districtId: parsedId.data.id },
    orderBy: [{ nameEn: "asc" }],
    select: {
      id: true,
      districtId: true,
      code: true,
      nameBn: true,
      nameEn: true,
    },
  });

  return NextResponse.json({
    data: rows.map((u) => ({
      id: u.id,
      district_id: u.districtId,
      code: u.code,
      name_bn: u.nameBn,
      name_en: u.nameEn,
    })),
  });
}
