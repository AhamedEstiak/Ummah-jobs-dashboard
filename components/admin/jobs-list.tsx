"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Can } from "@/components/auth/can";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { EmploymentType, JobStatus } from "@/lib/generated/prisma/enums";

type GeoRef = {
  id: string;
  code: string | null;
  nameEn: string;
  nameBn: string;
};

type CategoryOption = { id: string; nameEn: string; nameBn: string };
type DistrictOption = { id: string; nameEn: string; nameBn: string };

export type JobListRow = {
  id: string;
  employerUserId: string;
  titleBn: string;
  titleEn: string | null;
  status: JobStatus;
  employmentType: EmploymentType;
  postedAt: string | null;
  createdAt: string;
  updatedAt: string;
  isFeatured: boolean;
  isEmergency: boolean;
  approvedAt: string | null;
  category: { id: string; slug: string; nameBn: string; nameEn: string };
  district: GeoRef | null;
  upazila: GeoRef | null;
  employerProfile: {
    institutionNameBn: string | null;
    institutionNameEn: string | null;
    user: { id: string; email: string | null; phone: string | null };
  };
};

type ListResponse = {
  data: JobListRow[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

const inputClass =
  "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-500";

const JOB_STATUSES: JobStatus[] = [
  "DRAFT",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CLOSED",
  "EXPIRED",
];

const EMPLOYMENT_TYPES: EmploymentType[] = ["FULL_TIME", "PART_TIME", "SHIFT"];

function jobTitle(row: JobListRow) {
  const en = row.titleEn?.trim();
  const bn = row.titleBn?.trim();
  if (en) return en;
  if (bn) return bn;
  return "—";
}

const SEARCH_DEBOUNCE_MS = 300;

export function JobsList() {
  const [q, setQ] = useState("");
  const debouncedQ = useDebouncedValue(q, SEARCH_DEBOUNCE_MS);
  const [status, setStatus] = useState<JobStatus | "">("");
  const [categoryId, setCategoryId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [upazilaId, setUpazilaId] = useState("");
  const [employmentType, setEmploymentType] = useState<EmploymentType | "">("");
  const [page, setPage] = useState(1);
  const [limit] = useState(20);

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [upazilas, setUpazilas] = useState<{ id: string; nameEn: string; nameBn: string }[]>([]);
  const [taxonomyError, setTaxonomyError] = useState<string | null>(null);

  const [rows, setRows] = useState<JobListRow[]>([]);
  const [meta, setMeta] = useState<ListResponse["meta"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadTaxonomy() {
      setTaxonomyError(null);
      try {
        const [cRes, dRes] = await Promise.all([
          fetch("/api/admin/categories", { credentials: "include", cache: "no-store" }),
          fetch("/api/admin/districts", { credentials: "include", cache: "no-store" }),
        ]);
        if (!active) return;
        if (!cRes.ok || !dRes.ok) {
          setTaxonomyError("Could not load category or district lists (check permissions).");
          setCategories([]);
          setDistricts([]);
          return;
        }
        const cBody = (await cRes.json()) as {
          data?: { id: string; nameEn: string; nameBn: string }[];
        };
        const dBody = (await dRes.json()) as {
          data?: { id: string; nameEn: string; nameBn: string }[];
        };
        setCategories(cBody.data ?? []);
        setDistricts(dBody.data ?? []);
      } catch {
        if (active) {
          setTaxonomyError("Failed to load filters.");
          setCategories([]);
          setDistricts([]);
        }
      }
    }
    void loadTaxonomy();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!districtId) return;
    let active = true;
    async function loadUpazilas() {
      try {
        const u = new URL("/api/admin/upazilas", window.location.origin);
        u.searchParams.set("districtId", districtId);
        const res = await fetch(u.toString(), { credentials: "include", cache: "no-store" });
        const body = (await res.json()) as {
          data?: { id: string; nameEn: string; nameBn: string }[];
        };
        if (!active) return;
        if (!res.ok) {
          setUpazilas([]);
          return;
        }
        setUpazilas(body.data ?? []);
      } catch {
        if (active) setUpazilas([]);
      }
    }
    void loadUpazilas();
    return () => {
      active = false;
    };
  }, [districtId]);

  const jobsQuery = useMemo(
    () => ({
      page,
      limit,
      search: debouncedQ.trim(),
      status,
      categoryId,
      districtId,
      upazilaId,
      employmentType,
    }),
    [page, limit, debouncedQ, status, categoryId, districtId, upazilaId, employmentType],
  );

  const jobsFetchIdRef = useRef(0);

  const toJobsListUrl = useCallback(
    (qForRequest: string) => {
      const u = new URL("/api/admin/jobs", window.location.origin);
      u.searchParams.set("page", String(jobsQuery.page));
      u.searchParams.set("limit", String(jobsQuery.limit));
      if (qForRequest) u.searchParams.set("q", qForRequest);
      if (jobsQuery.status) u.searchParams.set("status", jobsQuery.status);
      if (jobsQuery.categoryId) u.searchParams.set("categoryId", jobsQuery.categoryId);
      if (jobsQuery.districtId) u.searchParams.set("districtId", jobsQuery.districtId);
      if (jobsQuery.upazilaId) u.searchParams.set("upazilaId", jobsQuery.upazilaId);
      if (jobsQuery.employmentType) u.searchParams.set("employmentType", jobsQuery.employmentType);
      return u.toString();
    },
    [jobsQuery],
  );

  useEffect(() => {
    const fetchId = ++jobsFetchIdRef.current;
    const controller = new AbortController();
    const url = toJobsListUrl(jobsQuery.search);

    void (async () => {
      setError(null);
      setLoading(true);
      try {
        const res = await fetch(url, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });
        const body = (await res.json()) as ListResponse & { error?: string };
        if (fetchId !== jobsFetchIdRef.current) return;
        if (!res.ok) {
          setError(typeof body.error === "string" ? body.error : `HTTP ${res.status}`);
          setRows([]);
          setMeta(null);
          return;
        }
        setRows(body.data ?? []);
        setMeta(body.meta ?? null);
      } catch (e) {
        if (fetchId !== jobsFetchIdRef.current) return;
        if (e instanceof DOMException && e.name === "AbortError") {
          return;
        }
        setError("Failed to load jobs.");
        setRows([]);
        setMeta(null);
      } finally {
        if (fetchId === jobsFetchIdRef.current) {
          setLoading(false);
        }
      }
    })();

    return () => {
      controller.abort();
      jobsFetchIdRef.current += 1;
    };
  }, [jobsQuery, toJobsListUrl]);

  const load = useCallback(
    async (searchOverride?: string) => {
      const manualId = ++jobsFetchIdRef.current;
      const qForRequest = (searchOverride ?? jobsQuery.search).trim();
      setError(null);
      setLoading(true);
      try {
        const res = await fetch(toJobsListUrl(qForRequest), {
          credentials: "include",
          cache: "no-store",
        });
        const body = (await res.json()) as ListResponse & { error?: string };
        if (manualId !== jobsFetchIdRef.current) return;
        if (!res.ok) {
          setError(typeof body.error === "string" ? body.error : `HTTP ${res.status}`);
          setRows([]);
          setMeta(null);
          return;
        }
        setRows(body.data ?? []);
        setMeta(body.meta ?? null);
      } catch {
        if (manualId !== jobsFetchIdRef.current) return;
        setError("Failed to load jobs.");
        setRows([]);
        setMeta(null);
      } finally {
        if (manualId === jobsFetchIdRef.current) {
          setLoading(false);
        }
      }
    },
    [jobsQuery.search, toJobsListUrl],
  );

  function onDistrictChange(next: string) {
    setDistrictId(next);
    setUpazilaId("");
    setUpazilas([]);
    setPage(1);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Can permission="job:approve">
          <Link
            href="/admin/jobs/moderation-queue"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex w-full sm:w-auto")}
          >
            Moderation queue
          </Link>
        </Can>
      </div>

      {taxonomyError ? <p className="text-sm text-amber-800">{taxonomyError}</p> : null}

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Search</span>
          <input
            className={inputClass}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Title or description"
          />
        </label>
        <label className="flex min-w-[140px] flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Status</span>
          <select
            className={inputClass}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as JobStatus | "");
              setPage(1);
            }}
          >
            <option value="">Any</option>
            {JOB_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-[160px] flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Category</span>
          <select
            className={inputClass}
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            disabled={categories.length === 0}
          >
            <option value="">Any</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameEn}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-[160px] flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">District</span>
          <select
            className={inputClass}
            value={districtId}
            onChange={(e) => onDistrictChange(e.target.value)}
            disabled={districts.length === 0}
          >
            <option value="">Any</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nameEn}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-[160px] flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Upazila</span>
          <select
            className={inputClass}
            value={upazilaId}
            onChange={(e) => {
              setUpazilaId(e.target.value);
              setPage(1);
            }}
            disabled={!districtId || upazilas.length === 0}
          >
            <option value="">Any</option>
            {upazilas.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nameEn}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-[140px] flex-col gap-1 text-xs">
          <span className="font-medium text-zinc-600">Employment</span>
          <select
            className={inputClass}
            value={employmentType}
            onChange={(e) => {
              setEmploymentType(e.target.value as EmploymentType | "");
              setPage(1);
            }}
          >
            <option value="">Any</option>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <Button type="button" variant="secondary" size="sm" onClick={() => void load(q.trim())}>
          Refresh
        </Button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-3">Job</th>
              <th className="px-4 py-3">Employer</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Type</th>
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
                  No jobs match these filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const inst =
                  row.employerProfile?.institutionNameEn?.trim() ||
                  row.employerProfile?.institutionNameBn?.trim() ||
                  row.employerProfile?.user.email ||
                  "—";
                const loc =
                  [row.upazila?.nameEn, row.district?.nameEn].filter(Boolean).join(", ") || "—";
                return (
                  <tr key={row.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-medium text-zinc-900">{jobTitle(row)}</td>
                    <td className="px-4 py-3 text-zinc-700">
                      <div>{inst}</div>
                      <div className="text-xs text-zinc-500">{row.category.nameEn}</div>
                    </td>
                    <td className="px-4 py-3 text-zinc-700">{loc}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-800">
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">{row.employmentType}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/jobs/${row.id}`}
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
