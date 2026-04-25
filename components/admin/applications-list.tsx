"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { applicationStatusLabel } from "@/components/admin/application-status-pipeline";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { ApplicationStatus } from "@/lib/generated/prisma/enums";

type EmployerRef = {
  institutionNameBn: string | null;
  institutionNameEn: string | null;
};

type JobListRef = {
  id: string;
  titleBn: string;
  titleEn: string | null;
  status: string;
  deletedAt: string | null;
  employerProfile: EmployerRef | null;
};

type SeekerRef = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  roles: string[];
  status: string;
};

export type ApplicationListRow = {
  id: string;
  jobId: string;
  seekerUserId: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
  job: JobListRef;
  seeker: SeekerRef;
};

type ListResponse = {
  data: ApplicationListRow[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-500";

const FILTER_DEBOUNCE_MS = 300;

const APPLICATION_STATUSES: ApplicationStatus[] = [
  "APPLIED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "SELECTED",
  "REJECTED",
];

function jobTitle(row: ApplicationListRow) {
  const en = row.job.titleEn?.trim();
  const bn = row.job.titleBn?.trim();
  if (en) return en;
  if (bn) return bn;
  return "Untitled job";
}

function seekerLabel(row: ApplicationListRow) {
  const n = row.seeker.name?.trim();
  if (n) return n;
  return row.seeker.email ?? row.seeker.phone ?? "Unnamed seeker";
}

export type ApplicationsListProps = {
  /** Deep-link filter from `?jobId=` (see server page). */
  initialJobId?: string;
};

export function ApplicationsList({ initialJobId = "" }: ApplicationsListProps) {
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q, FILTER_DEBOUNCE_MS);
  const [status, setStatus] = useState<ApplicationStatus | "">("");
  /** Deep-link filter from `?jobId=`; not shown as a CUID field in the UI. */
  const [jobId] = useState(initialJobId);
  const debouncedJobId = useDebouncedValue(jobId, FILTER_DEBOUNCE_MS);
  const [jobQ, setJobQ] = useState("");
  const debouncedJobQ = useDebouncedValue(jobQ, FILTER_DEBOUNCE_MS);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);

  const [rows, setRows] = useState<ApplicationListRow[]>([]);
  const [meta, setMeta] = useState<ListResponse["meta"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (overrides?: { q?: string; jobId?: string; jobQ?: string }) => {
    setError(null);
    setLoading(true);
    try {
      const qFor = (overrides?.q ?? debouncedQ).trim();
      const jobFor = (overrides?.jobId ?? debouncedJobId).trim();
      const jobTitleFor = (overrides?.jobQ ?? debouncedJobQ).trim();
      const sp = new URLSearchParams();
      sp.set("page", String(page));
      sp.set("limit", String(limit));
      if (status) sp.set("status", status);
      if (jobFor) sp.set("jobId", jobFor);
      if (jobTitleFor) sp.set("jobQ", jobTitleFor);
      if (qFor) sp.set("q", qFor);

      const res = await fetch(`/api/admin/applications?${sp.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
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
      setError("Failed to load applications.");
      setRows([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, [page, limit, status, debouncedJobId, debouncedJobQ, debouncedQ]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[200px] flex-1 flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Search seeker</span>
          <input
            className={inputClass}
            value={q}
            placeholder="Name, email, or phone"
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className="flex min-w-[160px] flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Status</span>
          <select
            className={inputClass}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ApplicationStatus | "");
              setPage(1);
            }}
          >
            <option value="">Any</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {applicationStatusLabel(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-[200px] flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Job title</span>
          <input
            className={inputClass}
            value={jobQ}
            placeholder="Search English or Bengali title"
            onChange={(e) => {
              setJobQ(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => void load({ q: q.trim(), jobId: jobId.trim(), jobQ: jobQ.trim() })}
        >
          Refresh
        </Button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-3">Seeker</th>
              <th className="px-4 py-3">Job</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Submitted</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                  No applications match these filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const inst =
                  row.job.employerProfile?.institutionNameEn?.trim() ||
                  row.job.employerProfile?.institutionNameBn?.trim() ||
                  "—";
                return (
                  <tr key={row.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-900">{seekerLabel(row)}</div>
                      {row.seeker.email || row.seeker.phone ? (
                        <div className="text-xs text-zinc-500">
                          {row.seeker.email ?? row.seeker.phone}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      <div>{jobTitle(row)}</div>
                      <div className="text-xs text-zinc-500">{inst}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          row.status === "REJECTED"
                            ? "bg-red-50 text-red-900"
                            : row.status === "SELECTED"
                              ? "bg-emerald-50 text-emerald-900"
                              : "bg-zinc-100 text-zinc-800",
                        )}
                      >
                        {applicationStatusLabel(row.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {new Date(row.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/applications/${row.id}`}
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
