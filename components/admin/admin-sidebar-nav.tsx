"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";

import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/protected-sample", label: "Protected Sample" },
  { href: "/admin/audit-log", label: "Audit Log" },
  { href: "/admin/roles", label: "Roles" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/skills", label: "Skills" },
  { href: "/admin/specializations", label: "Specializations" },
  { href: "/admin/geography/districts", label: "Districts" },
  { href: "/admin/geography/upazilas", label: "Upazilas" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/institutions", label: "Institutions" },
  { href: "/admin/institutions/verification-queue", label: "Inst. verification" },
  { href: "/admin/jobs", label: "Jobs" },
  { href: "/admin/jobs/moderation-queue", label: "Job moderation" },
  { href: "/admin/applications", label: "Applications" },
] as const;

function activeHrefForPathname(pathname: string, hrefs: readonly string[]): string | null {
  let best: string | null = null;
  for (const href of hrefs) {
    if (pathname === href || pathname.startsWith(`${href}/`)) {
      if (!best || href.length > best.length) {
        best = href;
      }
    }
  }
  return best;
}

export function AdminSidebarNav() {
  const pathname = usePathname() ?? "";
  const hrefs = useMemo(() => NAV_ITEMS.map((item) => item.href), []);
  const activeHref = useMemo(
    () => activeHrefForPathname(pathname, hrefs),
    [pathname, hrefs],
  );

  return (
    <nav className="space-y-1">
      {NAV_ITEMS.map(({ href, label }) => {
        const active = href === activeHref;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "block rounded-md px-3 py-2 text-sm font-medium",
              active
                ? "bg-zinc-900 text-white hover:bg-zinc-800"
                : "text-zinc-700 hover:bg-zinc-100",
            )}
          >
            {label}
          </Link>
        );
      })}
      <span className="block rounded-md px-3 py-2 text-sm text-zinc-400">
        Analytics (coming soon)
      </span>
    </nav>
  );
}
