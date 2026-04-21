import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

import {
  CORE_PERMISSION_MATRIX,
  type PermissionSlug,
  hasPermission,
} from "@/lib/auth/permissions";
import { authOptions } from "@/lib/auth/options";

const DEFAULT_PERMISSION: PermissionSlug = "job:approve";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  const permission = new URL(request.url).searchParams.get("permission");
  const permissionToCheck = (permission ?? DEFAULT_PERMISSION) as PermissionSlug;

  const roles = session?.user?.roles ?? [];
  const allowed = await hasPermission(
    {
      id: session?.user?.id,
      roles,
    },
    permissionToCheck,
  );

  return NextResponse.json({
    permission: permissionToCheck,
    roles,
    allowed,
    matrix: CORE_PERMISSION_MATRIX,
  });
}
