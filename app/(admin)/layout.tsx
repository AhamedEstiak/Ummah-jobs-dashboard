import type { ReactNode } from "react";

import { AdminSidebarNav } from "@/components/admin/admin-sidebar-nav";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireRole } from "@/lib/auth/require-role";

const ADMIN_ROLES = [
  "super_admin",
  "admin",
  "moderator",
  "verification_mgr",
  "support",
  "viewer",
] as const;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await requireRole(ADMIN_ROLES);
  const roleLabel = (session.user.roles ?? []).join(", ") || "none";

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl">
        <aside className="hidden w-64 border-r border-zinc-200 bg-white p-4 md:block">
          <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Ummah Jobs Admin
          </p>
          <AdminSidebarNav />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 px-4 py-3 backdrop-blur md:px-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Admin Console</p>
                <p className="text-xs text-zinc-500">
                  {session.user.email} - Roles: {roleLabel}
                </p>
              </div>
              <SignOutButton />
            </div>
          </header>

          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
