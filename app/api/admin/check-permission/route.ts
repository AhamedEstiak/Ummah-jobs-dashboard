import { NextResponse } from "next/server";

import { type PermissionSlug, hasPermission } from "@/lib/auth/permissions";
import { withAuth } from "@/lib/auth/with-auth";

export const GET = withAuth(async (request, context) => {
  const permission = new URL(request.url).searchParams.get("permission");
  if (!permission || !permission.includes(":")) {
    return NextResponse.json(
      { error: "permission query param must match resource:action" },
      { status: 400 },
    );
  }

  const allowed = await hasPermission(context.user, permission as PermissionSlug);
  return NextResponse.json({ permission, allowed });
});
