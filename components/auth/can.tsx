"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";

import type { PermissionSlug } from "@/lib/auth/permissions";

type CanProps = {
  /** If set, checked via GET /api/admin/check-permission (DB-backed). */
  permission?: PermissionSlug;
  /** If set, session JWT roles must intersect this list (client hint; server still enforces). */
  roles?: readonly string[];
  fallback?: ReactNode;
  children: ReactNode;
};

function sessionMatchesRoles(
  sessionRoles: readonly string[] | undefined,
  required: readonly string[],
) {
  if (!required.length) return true;
  if (!sessionRoles?.length) return false;
  return required.some((r) => sessionRoles.includes(r));
}

/** One resolved value per signed-in user (cleared when user id changes). */
const permissionResultCache = new Map<string, boolean>();
const permissionInflight = new Map<string, Promise<boolean>>();
let permissionCacheUserId: string | undefined;

function touchPermissionCacheUser(userId: string) {
  if (userId !== permissionCacheUserId) {
    permissionResultCache.clear();
    permissionInflight.clear();
    permissionCacheUserId = userId;
  }
}

function permissionCacheKey(userId: string, permission: PermissionSlug) {
  return `${userId}\0${permission}`;
}

function readCachedPermission(userId: string, permission: PermissionSlug): boolean | undefined {
  return permissionResultCache.get(permissionCacheKey(userId, permission));
}

async function resolvePermission(userId: string, permission: PermissionSlug): Promise<boolean> {
  touchPermissionCacheUser(userId);
  const key = permissionCacheKey(userId, permission);
  const hit = permissionResultCache.get(key);
  if (hit !== undefined) return hit;

  let pending = permissionInflight.get(key);
  if (!pending) {
    pending = (async () => {
      try {
        const response = await fetch(
          `/api/admin/check-permission?permission=${encodeURIComponent(permission)}`,
          { method: "GET", cache: "no-store" },
        );
        let permitted = false;
        try {
          const payload = (await response.json()) as { allowed?: boolean };
          permitted = response.ok && payload.allowed === true;
        } catch {
          permitted = false;
        }
        permissionResultCache.set(key, permitted);
        return permitted;
      } catch {
        permissionResultCache.set(key, false);
        return false;
      }
    })().finally(() => {
      permissionInflight.delete(key);
    });
    permissionInflight.set(key, pending);
  }
  return pending;
}

export function Can({ permission, roles, fallback = null, children }: CanProps) {
  const { data: session, status } = useSession();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);

  const needsPermission = permission !== undefined;
  const rolesKey = JSON.stringify([...(roles ?? [])].sort());
  const needsRoles = (roles ?? []).length > 0;
  const sessionRolesKey = JSON.stringify([...(session?.user?.roles ?? [])].sort());

  useEffect(() => {
    let active = true;
    const requiredFromKey = JSON.parse(rolesKey) as string[];

    async function run() {
      if (!needsPermission && !needsRoles) {
        if (active) {
          setAllowed(false);
          setChecking(false);
        }
        return;
      }

      if (status !== "authenticated" || !session?.user?.id) {
        if (active) {
          setAllowed(false);
          setChecking(false);
        }
        return;
      }

      const userId = session.user.id;
      const sessionRoles = session.user.roles ?? [];

      if (needsRoles && !sessionMatchesRoles(sessionRoles, requiredFromKey)) {
        if (active) {
          setAllowed(false);
          setChecking(false);
        }
        return;
      }

      if (!needsPermission) {
        if (active) {
          setAllowed(true);
          setChecking(false);
        }
        return;
      }

      touchPermissionCacheUser(userId);
      const cached = readCachedPermission(userId, permission!);
      if (cached !== undefined) {
        if (active) {
          setAllowed(cached);
          setChecking(false);
        }
        return;
      }

      if (active) setChecking(true);

      let permitted = false;
      try {
        permitted = await resolvePermission(userId, permission!);
      } catch {
        permitted = false;
      }

      if (active) {
        setAllowed(permitted);
        setChecking(false);
      }
    }

    queueMicrotask(() => {
      if (!active) return;
      void run();
    });

    return () => {
      active = false;
    };
  }, [
    needsPermission,
    needsRoles,
    permission,
    rolesKey,
    session?.user?.id,
    sessionRolesKey,
    status,
  ]);

  if (checking) {
    return null;
  }

  if (!allowed) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
