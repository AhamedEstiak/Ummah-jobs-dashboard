"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import {
  ApplicationStatusPipeline,
  applicationStatusLabel,
} from "@/components/admin/application-status-pipeline";
import { Can } from "@/components/auth/can";
import { Button, buttonVariants } from "@/components/ui/button";
import { nextApplicationStatuses } from "@/lib/api/admin/application-shared";
import { cn } from "@/lib/utils";

import type { ApplicationStatus, EmploymentType, JobStatus, UserStatus } from "@/lib/generated/prisma/enums";

type GeoRef = {
  id: string;
  code: string | null;
  nameEn: string;
  nameBn: string;
};

export type ApplicationDetailData = {
  id: string;
  jobId: string;
  seekerUserId: string;
  status: ApplicationStatus;
  coverLetter: string | null;
  createdAt: string;
  updatedAt: string;
  job: {
    id: string;
    titleBn: string;
    titleEn: string | null;
    status: JobStatus;
    deletedAt: string | null;
    employmentType: EmploymentType;
    district: GeoRef | null;
    upazila: GeoRef | null;
    category: { id: string; slug: string; nameBn: string; nameEn: string };
    employerProfile: {
      institutionNameBn: string | null;
      institutionNameEn: string | null;
      user: { id: string; name: string | null; email: string | null; phone: string | null };
    };
  };
  seeker: {
    id: string;
    name: string | null;
    email: string | null;
    phone: string | null;
    roles: string[];
    status: UserStatus;
    createdAt: string;
  };
};

type ApplicationDetailProps = {
  applicationId: string;
};

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function jobTitle(d: ApplicationDetailData) {
  const en = d.job.titleEn?.trim();
  const bn = d.job.titleBn?.trim();
  if (en) return en;
  if (bn) return bn;
  return "Untitled job";
}

export function ApplicationDetail({ applicationId }: ApplicationDetailProps) {
  const [row, setRow] = useState<ApplicationDetailData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/applications/${applicationId}`, {
        credentials: "include",
        cache: "no-store",
      });
      const body = (await res.json()) as { data?: ApplicationDetailData; error?: string };
      if (!res.ok) {
        setError(typeof body.error === "string" ? body.error : `HTTP ${res.status}`);
        setRow(null);
        return;
      }
      setRow(body.data ?? null);
    } catch {
      setError("Failed to load application.");
      setRow(null);
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function transitionTo(next: ApplicationStatus) {
    if (!row) return;
    setActionMsg(null);
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/applications/${applicationId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: next }),
      });
      const body = (await res.json()) as { data?: ApplicationDetailData; error?: string };
      if (!res.ok) {
        setActionMsg(body.error ?? `Update failed (${res.status}).`);
        return;
      }
      if (body.data) {
        setRow(body.data);
      } else {
        await load();
      }
    } catch {
      setActionMsg("Request failed.");
    } finally {
      setActionBusy(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-zinc-500">Loading…</p>;
  }

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  if (!row) {
    return <p className="text-sm text-zinc-500">Not found.</p>;
  }

  const inst =
    row.job.employerProfile.institutionNameEn?.trim() ||
    row.job.employerProfile.institutionNameBn?.trim() ||
    "—";
  const loc = [row.job.upazila?.nameEn, row.job.district?.nameEn].filter(Boolean).join(", ") || "—";
  const nextStatuses = nextApplicationStatuses(row.status);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">{jobTitle(row)}</h2>
          <p className="text-sm text-zinc-600">
            {inst} · Job status <span className="font-medium text-zinc-800">{row.job.status}</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Seeker:{" "}
            <Link href={`/admin/users/${row.seekerUserId}`} className="text-zinc-700 underline">
              {row.seeker.name?.trim() ||
                row.seeker.email?.trim() ||
                row.seeker.phone?.trim() ||
                "Unnamed seeker"}
            </Link>
            {" · Submitted "}
            {fmtDate(row.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/applications"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
          >
            All applications
          </Link>
          <Link
            href={`/admin/jobs/${row.jobId}`}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
          >
            View job
          </Link>
        </div>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-zinc-50/30 p-4">
        <ApplicationStatusPipeline status={row.status} />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900">Timeline</h3>
        <ul className="space-y-2 text-sm text-zinc-700">
          <li className="flex gap-2">
            <span className="font-medium text-zinc-500">Submitted</span>
            <span>{fmtDate(row.createdAt)}</span>
          </li>
          <li className="flex gap-2">
            <span className="font-medium text-zinc-500">Last updated</span>
            <span>{fmtDate(row.updatedAt)}</span>
          </li>
          <li className="flex gap-2">
            <span className="font-medium text-zinc-500">Current status</span>
            <span>{applicationStatusLabel(row.status)}</span>
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900">Seeker</h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Name</dt>
            <dd className="text-zinc-800">{row.seeker.name ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Email</dt>
            <dd className="text-zinc-800">{row.seeker.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Phone</dt>
            <dd className="text-zinc-800">{row.seeker.phone ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Account status</dt>
            <dd className="text-zinc-800">{row.seeker.status}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900">Job</h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Title</dt>
            <dd className="text-zinc-800">{jobTitle(row)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Category</dt>
            <dd className="text-zinc-800">{row.job.category.nameEn}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Employment</dt>
            <dd className="text-zinc-800">{row.job.employmentType}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Location</dt>
            <dd className="text-zinc-800">{loc}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900">Cover letter</h3>
        {row.coverLetter?.trim() ? (
          <p className="whitespace-pre-wrap rounded-lg border border-zinc-200 bg-zinc-50/40 p-4 text-sm text-zinc-800">
            {row.coverLetter}
          </p>
        ) : (
          <p className="text-sm text-zinc-500">No cover letter on file.</p>
        )}
      </section>

      <section className="rounded-lg border border-dashed border-zinc-200 bg-zinc-50/20 p-4">
        <h3 className="text-sm font-semibold text-zinc-900">Internal notes</h3>
        <p className="mt-1 text-sm text-zinc-600">
          The admin API does not yet expose an internal-notes field. When it does, notes will appear
          here.
        </p>
      </section>

      <Can
        permission="application:update"
        fallback={
          <section className="rounded-lg border border-zinc-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-zinc-900">Status changes</h3>
            <p className="mt-1 text-sm text-zinc-600">
              You do not have permission to change application status. Contact an administrator if
              you need <code className="rounded bg-zinc-100 px-1 text-xs">application:update</code>.
            </p>
          </section>
        }
      >
        <section className="space-y-3 rounded-lg border border-zinc-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-zinc-900">Change status</h3>
          <p className="text-sm text-zinc-600">
            Only transitions allowed by the lifecycle rules are shown. The server rejects invalid
            moves with HTTP 409.
          </p>
          {actionMsg ? <p className="text-sm text-red-600">{actionMsg}</p> : null}
          {nextStatuses.length === 0 ? (
            <p className="text-sm text-zinc-500">No further transitions are available from this state.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {nextStatuses.map((s) => (
                <Button
                  key={s}
                  type="button"
                  variant={s === "REJECTED" ? "destructive" : "secondary"}
                  size="sm"
                  disabled={actionBusy}
                  onClick={() => void transitionTo(s)}
                >
                  Move to {applicationStatusLabel(s)}
                </Button>
              ))}
            </div>
          )}
        </section>
      </Can>
    </div>
  );
}
