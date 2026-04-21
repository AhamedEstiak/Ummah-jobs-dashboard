import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

import { authOptions } from "@/lib/auth/options";
import { hasPermission, type PermissionSlug, type UserWithRoles } from "@/lib/auth/permissions";

type AuthGuardOptions = {
  roles?: readonly string[];
  permissions?: readonly PermissionSlug[];
};

type AuthContext = {
  user: UserWithRoles & { id: string };
};

type RouteHandler<TRouteContext = unknown> = (
  request: Request,
  context: AuthContext,
  routeContext?: TRouteContext,
) => Promise<Response>;

function hasRequiredRole(userRoles: readonly string[], requiredRoles: readonly string[]): boolean {
  if (requiredRoles.length === 0) {
    return true;
  }
  return requiredRoles.some((role) => userRoles.includes(role));
}

export function withAuth<TRouteContext = unknown>(
  handler: RouteHandler<TRouteContext>,
  options: AuthGuardOptions = {},
) {
  return async function guardedRoute(
    request: Request,
    routeContext?: TRouteContext,
  ): Promise<Response> {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    const roles = session?.user?.roles ?? [];

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasRequiredRole(roles, options.roles ?? [])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if ((options.permissions?.length ?? 0) > 0) {
      const checks = await Promise.all(
        (options.permissions ?? []).map((permission) =>
          hasPermission(
            {
              id: userId,
              roles,
            },
            permission,
          ),
        ),
      );
      if (checks.includes(false)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    return handler(
      request,
      {
        user: {
          id: userId,
          roles,
        },
      },
      routeContext,
    );
  };
}
