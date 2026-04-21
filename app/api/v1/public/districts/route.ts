import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/prisma";

export async function GET() {
  const rows = await prisma.district.findMany({
    orderBy: [{ nameEn: "asc" }],
    select: {
      id: true,
      code: true,
      nameBn: true,
      nameEn: true,
      _count: { select: { upazilas: true } },
    },
  });

  return NextResponse.json({
    data: rows.map((d) => ({
      id: d.id,
      code: d.code,
      name_bn: d.nameBn,
      name_en: d.nameEn,
      upazila_count: d._count.upazilas,
    })),
  });
}
