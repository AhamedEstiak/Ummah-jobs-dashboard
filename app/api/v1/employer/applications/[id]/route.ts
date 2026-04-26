import { NextResponse } from "next/server";

import {
  employerApplicationListSelect,
  mapEmployerApplicationApiRow,
} from "@/lib/api/employer/application-mapper";
import { employerApplicationIdParamSchema, employerApplicationPatchBodySchema } from "@/lib/api/employer/schemas";
import { publicError } from "@/lib/api/public/errors";
import { requireEmployerAuth } from "@/lib/api/mobile/require-employer";
import { prisma } from "@/lib/db/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const parsedId = employerApplicationIdParamSchema.safeParse({ id });
  if (!parsedId.success) {
    return publicError(400, "invalid_params", "Invalid application id.", parsedId.error.flatten());
  }

  const row = await prisma.application.findFirst({
    where: {
      id: parsedId.data.id,
      job: { employerUserId: auth.ctx.user.id, deletedAt: null },
    },
    select: employerApplicationListSelect,
  });

  if (!row) {
    return publicError(404, "not_found", "Application was not found.");
  }

  return NextResponse.json({
    data: mapEmployerApplicationApiRow(row),
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireEmployerAuth(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const parsedId = employerApplicationIdParamSchema.safeParse({ id });
  if (!parsedId.success) {
    return publicError(400, "invalid_params", "Invalid application id.", parsedId.error.flatten());
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return publicError(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = employerApplicationPatchBodySchema.safeParse(json);
  if (!parsed.success) {
    return publicError(400, "validation_error", "Invalid application update.", parsed.error.flatten());
  }

  const existing = await prisma.application.findFirst({
    where: {
      id: parsedId.data.id,
      job: { employerUserId: auth.ctx.user.id, deletedAt: null },
    },
    select: employerApplicationListSelect,
  });

  if (!existing) {
    return publicError(404, "not_found", "Application was not found.");
  }

  const updated = await prisma.application.update({
    where: { id: parsedId.data.id },
    data: { status: parsed.data.status },
    select: employerApplicationListSelect,
  });

  return NextResponse.json({
    data: mapEmployerApplicationApiRow(updated),
  });
}
