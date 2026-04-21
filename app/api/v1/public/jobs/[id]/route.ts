import { NextResponse } from "next/server";

import { publicError } from "@/lib/api/public/errors";
import { mapPublicJobDetail, publicJobDetailSelect, publicJobListWhere } from "@/lib/api/public/job-shared";
import { publicJobIdParamSchema } from "@/lib/api/public/schemas";
import { prisma } from "@/lib/db/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const parsedId = publicJobIdParamSchema.safeParse({ id });
  if (!parsedId.success) {
    return publicError(400, "invalid_params", "Invalid job id.", parsedId.error.flatten());
  }

  const job = await prisma.job.findFirst({
    where: { ...publicJobListWhere, id: parsedId.data.id },
    select: publicJobDetailSelect,
  });

  if (!job) {
    return publicError(404, "not_found", "Job not found.");
  }

  return NextResponse.json({ data: mapPublicJobDetail(job) });
}
