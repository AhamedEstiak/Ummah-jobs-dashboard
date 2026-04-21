"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Can } from "@/components/auth/can";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { EmployerVerificationStatus, UserStatus } from "@/lib/generated/prisma/enums";

type GeoRef = {
  id: string;
  code: string | null;
  nameEn: string;
  nameBn: string;
};

export type InstitutionListRow = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  employerProfile: null | {
    institutionNameBn: string | null;
    institutionNameEn: string | null;
    verificationStatus: EmployerVerificationStatus;
    verificationSubmittedAt: string | null;
    district: GeoRef | null;
    upazila: GeoRef | null;
  };
};

type ListResponse = {
  data: InstitutionListRow[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-500";

const SEARCH_DEBOUNCE_MS = 300;

export function InstitutionsList() {
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q, SEARCH_DEBOUNCE_MS);
  const [verificationStatus, setVerificationStatus] = useState<EmployerVerificationStatus | "">("");
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [rows, setRows] = useState<InstitutionListRow[]>([]);
  const [meta, setMeta] = useState<ListResponse["meta"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (searchOverride?: string) => {
    setError(null);
    setLoading(true);
    try {
      const qForRequest = (searchOverride ?? debouncedQ).trim();
      const u = new URL("/api/admin/institutions", window.location.origin);
      u.searchParams.set("page", String(page));
      u.searchParams.set("limit", String(limit));
      if (qForRequest) u.searchParams.set("q", qForRequest);
      if (verificationStatus) u.searchParams.set("verificationStatus", verificationStatus);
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
      setError("Failed to load institutions.");
      setRows([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, [limit, page, debouncedQ, verificationStatus]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  function displayName(row: InstitutionListRow) {
    const p = row.employerProfile;
    const en = p?.institutionNameEn?.trim();
    const bn = p?.institutionNameBn?.trim();
    if (en) return en;
    if (bn) return bn;
    return row.name ?? "—";
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Can permission="employer:verify">
          <Link
            href="/admin/institutions/verification-queue"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex w-full sm:w-auto")}
          >
            Verification queue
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
            placeholder="Name, email, phone, institution"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Verification</span>
          <select
            className={inputClass}
            value={verificationStatus}
            onChange={(e) => setVerificationStatus(e.target.value as EmployerVerificationStatus | "")}
          >
            <option value="">Any</option>
            <option value="UNVERIFIED">Unverified</option>
            <option value="PENDING">Pending</option>
            <option value="VERIFIED">Verified</option>
            <option value="REJECTED">Rejected</option>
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
              <th className="px-4 py-3">Institution</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3">Status</th>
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
                  No institutions match these filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const loc =
                  row.employerProfile?.upazila?.nameEn ??
                  row.employerProfile?.district?.nameEn ??
                  "—";
                return (
                  <tr key={row.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-medium text-zinc-900">{displayName(row)}</td>
                    <td className="px-4 py-3 text-zinc-700">
                      <div>{row.email ?? "—"}</div>
                      <div className="text-xs text-zinc-500">{row.phone ?? ""}</div>
                    </td>
                    <td className="px-4 py-3 text-zinc-700">{loc}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-800">
                        {row.employerProfile?.verificationStatus ?? "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-800">
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/institutions/${row.id}`}
                        className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })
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
