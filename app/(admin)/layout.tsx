import Link from "next/link";
import type { ReactNode } from "react";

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
          <nav className="space-y-1">
            <Link
              href="/admin/dashboard"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Dashboard
            </Link>
            <Link
              href="/admin/protected-sample"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Protected Sample
            </Link>
            <Link
              href="/admin/audit-log"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Audit Log
            </Link>
            <Link
              href="/admin/roles"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Roles
            </Link>
            <Link
              href="/admin/categories"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Categories
            </Link>
            <Link
              href="/admin/skills"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Skills
            </Link>
            <Link
              href="/admin/specializations"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Specializations
            </Link>
            <Link
              href="/admin/geography/districts"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Districts
            </Link>
            <Link
              href="/admin/geography/upazilas"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Upazilas
            </Link>
            <Link
              href="/admin/users"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Users
            </Link>
            <Link
              href="/admin/institutions"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Institutions
            </Link>
            <Link
              href="/admin/institutions/verification-queue"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Inst. verification
            </Link>
            <Link
              href="/admin/jobs"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Jobs
            </Link>
            <Link
              href="/admin/jobs/moderation-queue"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Job moderation
            </Link>
            <Link
              href="/admin/applications"
              className="block rounded-md px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Applications
            </Link>
            <span className="block rounded-md px-3 py-2 text-sm text-zinc-400">
              Analytics (coming soon)
            </span>
          </nav>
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
