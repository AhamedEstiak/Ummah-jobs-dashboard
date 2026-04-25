"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Can } from "@/components/auth/can";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { EmploymentType, InstitutionType, JobStatus, UserStatus } from "@/lib/generated/prisma/enums";

type GeoRef = {
  id: string;
  code: string | null;
  nameEn: string;
  nameBn: string;
};

export type JobDetailData = {
  id: string;
  employerUserId: string;
  titleBn: string;
  titleEn: string | null;
  descriptionBn: string;
  descriptionEn: string | null;
  categoryId: string;
  districtId: string | null;
  upazilaId: string | null;
  employmentType: EmploymentType;
  isResidential: boolean;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  experienceMinYears: number | null;
  genderRequirement: string | null;
  vacancies: number;
  applicationDeadline: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  status: JobStatus;
  isFeatured: boolean;
  isEmergency: boolean;
  postedAt: string | null;
  approvedAt: string | null;
  moderationRejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  category: { id: string; slug: string; nameBn: string; nameEn: string };
  district: GeoRef | null;
  upazila: GeoRef | null;
  employerProfile: {
    institutionNameBn: string | null;
    institutionNameEn: string | null;
    institutionType: InstitutionType | null;
    user: {
      id: string;
      name: string | null;
      email: string | null;
      phone: string | null;
      status: UserStatus;
    };
  };
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-500";

type JobDetailProps = {
  jobId: string;
};

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function JobDetail({ jobId }: JobDetailProps) {
  const router = useRouter();
  const [row, setRow] = useState<JobDetailData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [rejectReason, setRejectReason] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/jobs/${jobId}`, {
        credentials: "include",
        cache: "no-store",
      });
      const body = (await res.json()) as { data?: JobDetailData; error?: string };
      if (!res.ok) {
        setError(typeof body.error === "string" ? body.error : `HTTP ${res.status}`);
        setRow(null);
        return;
      }
      setRow(body.data ?? null);
    } catch {
      setError("Failed to load job.");
      setRow(null);
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function onApprove() {
    setActionMsg(null);
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/jobs/${jobId}/approve`, {
        method: "POST",
        credentials: "include",
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionMsg(body.error ?? "Approve failed.");
        return;
      }
      await load();
    } catch {
      setActionMsg("Request failed.");
    } finally {
      setActionBusy(false);
    }
  }

  async function onReject(e: React.FormEvent) {
    e.preventDefault();
    setActionMsg(null);
    const reason = rejectReason.trim();
    if (!reason) {
      setActionMsg("Enter a rejection reason.");
      return;
    }
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/jobs/${jobId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ reason }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionMsg(body.error ?? "Reject failed.");
        return;
      }
      setRejectReason("");
      await load();
    } catch {
      setActionMsg("Request failed.");
    } finally {
      setActionBusy(false);
    }
  }

  async function onSoftDelete() {
    if (!window.confirm("Soft-delete this job? It will be hidden from admin lists.")) {
      return;
    }
    setActionMsg(null);
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/jobs/${jobId}`, { method: "DELETE", credentials: "include" });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionMsg(body.error ?? "Delete failed.");
        return;
      }
      router.push("/admin/jobs");
      router.refresh();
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

  const ep = row.employerProfile;
  const title = row.titleEn?.trim() || row.titleBn?.trim() || "Untitled job";
  const inst =
    ep?.institutionNameEn?.trim() || ep?.institutionNameBn?.trim() || ep?.user.email || "—";
  const employerLinkLabel =
    ep?.user.name?.trim() || ep?.user.email?.trim() || ep?.user.phone?.trim() || "Unnamed employer";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
          <p className="text-sm text-zinc-600">
            {inst} · Status <span className="font-medium text-zinc-800">{row.status}</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Employer:{" "}
            <Link href={`/admin/users/${row.employerUserId}`} className="text-zinc-700 underline">
              {employerLinkLabel}
            </Link>
            {ep?.user.email ? ` · ${ep.user.email}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/jobs"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
          >
            Back to jobs
          </Link>
          <Link
            href="/admin/jobs/moderation-queue"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
          >
            Moderation queue
          </Link>
        </div>
      </div>

      {row.status === "REJECTED" && row.moderationRejectionReason ? (
        <section className="rounded-lg border border-red-100 bg-red-50/50 p-4">
          <h3 className="text-sm font-semibold text-red-900">Moderation rejection</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm text-red-900/90">{row.moderationRejectionReason}</p>
        </section>
      ) : null}

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900">Descriptions</h3>
        <div className="rounded-lg border border-zinc-200 bg-zinc-50/40 p-4 text-sm">
          <p className="text-xs font-medium uppercase text-zinc-500">Bengali</p>
          <p className="mt-1 whitespace-pre-wrap text-zinc-800">{row.descriptionBn}</p>
        </div>
        {row.descriptionEn ? (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50/40 p-4 text-sm">
            <p className="text-xs font-medium uppercase text-zinc-500">English</p>
            <p className="mt-1 whitespace-pre-wrap text-zinc-800">{row.descriptionEn}</p>
          </div>
        ) : null}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900">Details</h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Category</dt>
            <dd className="text-zinc-800">{row.category.nameEn}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Employment</dt>
            <dd className="text-zinc-800">{row.employmentType}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Residential</dt>
            <dd className="text-zinc-800">{row.isResidential ? "Yes" : "No"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Location</dt>
            <dd className="text-zinc-800">
              {[row.upazila?.nameEn, row.district?.nameEn].filter(Boolean).join(", ") || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Salary</dt>
            <dd className="text-zinc-800">
              {row.salaryMin != null || row.salaryMax != null
                ? `${row.salaryMin ?? "—"} – ${row.salaryMax ?? "—"} ${row.salaryCurrency}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Experience (min years)</dt>
            <dd className="text-zinc-800">{row.experienceMinYears ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Gender requirement</dt>
            <dd className="text-zinc-800">{row.genderRequirement ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Vacancies</dt>
            <dd className="text-zinc-800">{row.vacancies}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Application deadline</dt>
            <dd className="text-zinc-800">{fmtDate(row.applicationDeadline)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Contact</dt>
            <dd className="text-zinc-800">
              {[row.contactPhone, row.contactEmail].filter(Boolean).join(" · ") || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Posted</dt>
            <dd className="text-zinc-800">{fmtDate(row.postedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Approved</dt>
            <dd className="text-zinc-800">{fmtDate(row.approvedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Flags</dt>
            <dd className="text-zinc-800">
              Featured: {row.isFeatured ? "yes" : "no"} · Emergency: {row.isEmergency ? "yes" : "no"}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-lg border border-zinc-200 border-dashed bg-zinc-50/30 p-4">
        <h3 className="text-sm font-semibold text-zinc-900">Applications</h3>
        <p className="mt-1 text-sm text-zinc-600">
          View applications for this job in the admin applications list (filtered by job id).
        </p>
        <Link
          href={`/admin/applications?jobId=${encodeURIComponent(row.id)}`}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-3 inline-flex")}
        >
          Open applications
        </Link>
      </section>

      <Can permission="job:approve">
        {row.status === "PENDING" ? (
          <section className="space-y-3 rounded-lg border border-amber-100 bg-amber-50/40 p-4">
            <h3 className="text-sm font-semibold text-zinc-900">Moderation</h3>
            {actionMsg ? <p className="text-sm text-red-600">{actionMsg}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={actionBusy} onClick={() => void onApprove()}>
                Approve job
              </Button>
            </div>
            <form onSubmit={onReject} className="space-y-2">
              <label className="block text-xs font-medium text-zinc-600">
                Rejection reason
                <textarea
                  className={`${inputClass} mt-1 min-h-[88px]`}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Required when rejecting"
                />
              </label>
              <Button type="submit" variant="destructive" size="sm" disabled={actionBusy}>
                Reject job
              </Button>
            </form>
          </section>
        ) : null}
      </Can>

      <Can permission="job:delete">
        <section className="rounded-lg border border-zinc-200 p-4">
          <h3 className="text-sm font-semibold text-zinc-900">Danger zone</h3>
          {actionMsg ? <p className="mt-2 text-sm text-red-600">{actionMsg}</p> : null}
          <p className="mt-1 text-sm text-zinc-600">Soft-delete hides the job from standard admin queries.</p>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="mt-3"
            disabled={actionBusy}
            onClick={() => void onSoftDelete()}
          >
            Soft delete job
          </Button>
        </section>
      </Can>
    </div>
  );
}
