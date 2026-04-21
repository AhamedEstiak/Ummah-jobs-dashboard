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

export function Can({ permission, roles, fallback = null, children }: CanProps) {
  const { data: session, status } = useSession();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);

  const needsPermission = permission !== undefined;
  const rolesKey = JSON.stringify([...(roles ?? [])].sort());
  const needsRoles = (roles ?? []).length > 0;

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

      if (active) setChecking(true);

      const response = await fetch(
        `/api/admin/check-permission?permission=${encodeURIComponent(permission!)}`,
        { method: "GET", cache: "no-store" },
      );
      const payload = (await response.json()) as { allowed?: boolean };
      const permitted = response.ok && payload.allowed === true;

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
  }, [needsPermission, needsRoles, permission, rolesKey, session?.user?.id, session?.user?.roles, status]);

  if (checking) {
    return null;
  }

  if (!allowed) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
