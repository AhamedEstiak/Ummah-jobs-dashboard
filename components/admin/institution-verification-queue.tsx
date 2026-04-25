"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { InstitutionType, UserStatus } from "@/lib/generated/prisma/enums";

type GeoRef = {
  id: string;
  code: string | null;
  nameEn: string;
  nameBn: string;
};

type QueueUser = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
};

export type VerificationQueueRow = {
  userId: string;
  institutionNameBn: string | null;
  institutionNameEn: string | null;
  institutionType: InstitutionType | null;
  verificationSubmittedAt: string | null;
  district: GeoRef | null;
  upazila: GeoRef | null;
  user: QueueUser;
};

export function InstitutionVerificationQueue() {
  const [rows, setRows] = useState<VerificationQueueRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/institutions/verification-queue", {
        credentials: "include",
        cache: "no-store",
      });
      const body = (await res.json()) as { data?: VerificationQueueRow[]; error?: string };
      if (!res.ok) {
        setError(typeof body.error === "string" ? body.error : `HTTP ${res.status}`);
        setRows([]);
        return;
      }
      setRows(body.data ?? []);
    } catch {
      setError("Failed to load verification queue.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  function title(row: VerificationQueueRow) {
    const en = row.institutionNameEn?.trim();
    const bn = row.institutionNameBn?.trim();
    if (en) return en;
    if (bn) return bn;
    return row.user.name ?? row.user.email ?? "Unnamed institution";
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => void load()}>
          Refresh
        </Button>
        <Link
          href="/admin/institutions"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
        >
          All institutions
        </Link>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-3">Institution</th>
              <th className="px-4 py-3">Account</th>
              <th className="px-4 py-3">Submitted</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                  No pending institution verifications.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.userId} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium text-zinc-900">{title(row)}</td>
                  <td className="px-4 py-3 text-zinc-700">
                    <div>{row.user.email ?? "—"}</div>
                    <div className="text-xs text-zinc-500">{row.user.phone ?? ""}</div>
                  </td>
                  <td className="px-4 py-3 text-zinc-600">
                    {row.verificationSubmittedAt
                      ? new Date(row.verificationSubmittedAt).toLocaleString()
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/institutions/${row.userId}`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
                    >
                      Review
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
