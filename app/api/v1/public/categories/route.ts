import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/prisma";

export async function GET() {
  const rows = await prisma.category.findMany({
    where: { archivedAt: null },
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    select: {
      id: true,
      slug: true,
      nameBn: true,
      nameEn: true,
      icon: true,
      sortOrder: true,
      parentId: true,
    },
  });

  return NextResponse.json({
    data: rows.map((c) => ({
      id: c.id,
      slug: c.slug,
      name_bn: c.nameBn,
      name_en: c.nameEn,
      icon: c.icon,
      sort_order: c.sortOrder,
      parent_id: c.parentId,
    })),
  });
}
