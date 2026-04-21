import { prisma } from "@/lib/db/prisma";

export type PermissionSlug = `${string}:${string}`;

export type AdminRoleSlug =
  | "super_admin"
  | "admin"
  | "moderator"
  | "verification_mgr"
  | "support"
  | "viewer";

export type UserWithRoles = {
  id?: string;
  roles: readonly string[];
};

type CoreResource = "user" | "job" | "application" | "role" | "setting";

type CoreAction = "read" | "create" | "update" | "delete" | "approve" | "impersonate";

type CorePermission = `${CoreResource}:${CoreAction}`;

/**
 * Minimal matrix aligned with ADMIN_DASHBOARD_PLAN.md §1.3 intent for core resources.
 * This is intentionally compact and used for quick checks/debugging output.
 */
export const CORE_PERMISSION_MATRIX: Record<AdminRoleSlug, readonly CorePermission[]> = {
  super_admin: [
    "user:read",
    "user:create",
    "user:update",
    "user:delete",
    "user:impersonate",
    "job:read",
    "job:create",
    "job:update",
    "job:delete",
    "job:approve",
    "application:read",
    "application:update",
    "role:read",
    "role:create",
    "role:update",
    "role:delete",
    "setting:read",
    "setting:create",
    "setting:update",
    "setting:delete",
  ],
  admin: [
    "user:read",
    "user:create",
    "user:update",
    "user:delete",
    "job:read",
    "job:create",
    "job:update",
    "job:delete",
    "job:approve",
    "application:read",
    "application:update",
    "setting:read",
    "setting:create",
    "setting:update",
  ],
  moderator: [
    "user:read",
    "user:update",
    "job:read",
    "job:update",
    "job:delete",
    "job:approve",
    "application:read",
    "application:update",
  ],
  verification_mgr: ["user:read", "user:update", "job:read", "application:read"],
  support: ["user:read", "user:update", "job:read", "application:read"],
  viewer: ["user:read", "job:read", "application:read"],
};

function normalizeRoles(user: UserWithRoles | null | undefined): string[] {
  if (!user?.roles?.length) return [];
  return [...new Set(user.roles.map((role) => role.trim()).filter(Boolean))];
}

export async function hasPermission(
  user: UserWithRoles | null | undefined,
  permission: PermissionSlug,
): Promise<boolean> {
  const roles = normalizeRoles(user);
  if (roles.length === 0) {
    return false;
  }

  const match = await prisma.rolePermission.findFirst({
    where: {
      permission: { slug: permission },
      role: { slug: { in: roles } },
    },
    select: { roleId: true },
  });

  return Boolean(match);
}
