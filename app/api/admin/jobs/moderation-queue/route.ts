import { NextResponse } from "next/server";

import { jobListSelect } from "@/lib/api/admin/job-shared";
import { withAuth } from "@/lib/auth/with-auth";
import { prisma } from "@/lib/db/prisma";
import { JobStatus } from "@/lib/generated/prisma/enums";

export const GET = withAuth(
  async () => {
    const rows = await prisma.job.findMany({
      where: {
        deletedAt: null,
        status: JobStatus.PENDING,
      },
      select: jobListSelect,
      orderBy: [{ postedAt: "asc" }, { createdAt: "asc" }],
    });

    return NextResponse.json({ data: rows });
  },
  { permissions: ["job:read"] },
);
