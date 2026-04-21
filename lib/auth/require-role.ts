import { getServerSession } from "next-auth";
import { forbidden, redirect, unauthorized } from "next/navigation";

import { authOptions } from "@/lib/auth/options";
import { hasPermission, type PermissionSlug } from "@/lib/auth/permissions";

function hasAnyRole(userRoles: readonly string[], requiredRoles: readonly string[]): boolean {
  if (requiredRoles.length === 0) {
    return true;
  }
  return requiredRoles.some((role) => userRoles.includes(role));
}

export async function requireRole(requiredRoles: readonly string[]) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    unauthorized();
  }

  const roles = session.user.roles ?? [];
  if (!hasAnyRole(roles, requiredRoles)) {
    forbidden();
  }

  return session;
}

export async function requirePermission(permission: PermissionSlug) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/login");
  }

  const allowed = await hasPermission(
    {
      id: session.user.id,
      roles: session.user.roles ?? [],
    },
    permission,
  );

  if (!allowed) {
    redirect("/");
  }

  return session;
}
