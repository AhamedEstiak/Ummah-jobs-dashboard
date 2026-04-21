"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Can } from "@/components/auth/can";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { UserStatus, UserType } from "@/lib/generated/prisma/enums";

export type UserListRow = {
  id: string;
  name: string | null;
  email: string | null;
  emailVerified: string | null;
  image: string | null;
  phone: string | null;
  userType: UserType;
  status: UserStatus;
  locale: string | null;
  createdAt: string;
  updatedAt: string;
};

type ListResponse = {
  data: UserListRow[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-500";

type Tab = "SEEKER" | "EMPLOYER" | "ADMIN";

const SEARCH_DEBOUNCE_MS = 300;

export function UsersList() {
  const [tab, setTab] = useState<Tab>("SEEKER");
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q, SEARCH_DEBOUNCE_MS);
  const [status, setStatus] = useState<UserStatus | "">("");
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [rows, setRows] = useState<UserListRow[]>([]);
  const [meta, setMeta] = useState<ListResponse["meta"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const userType = useMemo(() => tab as UserType, [tab]);

  const load = useCallback(async (searchOverride?: string) => {
    setError(null);
    setLoading(true);
    try {
      const qForRequest = (searchOverride ?? debouncedQ).trim();
      const u = new URL("/api/admin/users", window.location.origin);
      u.searchParams.set("userType", userType);
      u.searchParams.set("page", String(page));
      u.searchParams.set("limit", String(limit));
      if (qForRequest) u.searchParams.set("q", qForRequest);
      if (status) u.searchParams.set("status", status);
      const res = await fetch(u.toString(), { credentials: "include", cache: "no-store" });
      const body = (await res.json()) as ListResponse & { error?: string };
      if (!res.ok) {
        setError(typeof body.error === "string" ? body.error : `HTTP ${res.status}`);
        setRows([]);
        setMeta(null);
        return;
      }
      setRows(body.data ?? []);
      setMeta(body.meta ?? null);
    } catch {
      setError("Failed to load users.");
      setRows([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, [limit, page, debouncedQ, status, userType]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  function onTab(next: Tab) {
    setTab(next);
    setPage(1);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5">
          {(
            [
              ["SEEKER", "Seekers"],
              ["EMPLOYER", "Employers"],
              ["ADMIN", "Admins"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onTab(key)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === key
                  ? "bg-white text-zinc-900 shadow-sm"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <Can roles={["super_admin"]}>
          <Link
            href="/admin/users/new"
            className={cn(buttonVariants({ variant: "default", size: "sm" }), "inline-flex w-full sm:w-auto")}
          >
            New admin user
          </Link>
        </Can>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Search</span>
          <input
            className={inputClass}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Email, name, or phone"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Status</span>
          <select
            className={inputClass}
            value={status}
            onChange={(e) => setStatus(e.target.value as UserStatus | "")}
          >
            <option value="">Any</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="BANNED">Banned</option>
            <option value="PENDING">Pending</option>
          </select>
        </label>
        <Button type="button" variant="secondary" size="sm" onClick={() => void load(q.trim())}>
          Apply
        </Button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                  No users match these filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium text-zinc-900">
                    {row.name ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-zinc-700">{row.email ?? "—"}</td>
                  <td className="px-4 py-3 text-zinc-700">{row.phone ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-800">
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-600">
                    {new Date(row.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/users/${row.id}`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {meta && meta.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm text-zinc-600">
          <p>
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
