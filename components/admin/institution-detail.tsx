"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { DocumentViewer } from "@/components/admin/document-viewer";
import { VerificationStepper } from "@/components/admin/verification-stepper";
import { Can } from "@/components/auth/can";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type {
  EmployerVerificationStatus,
  InstitutionType,
  UserStatus,
} from "@/lib/generated/prisma/enums";

type GeoRef = {
  id: string;
  code: string | null;
  nameEn: string;
  nameBn: string;
};

export type InstitutionDetailEmployerProfile = {
  institutionNameBn: string | null;
  institutionNameEn: string | null;
  institutionType: InstitutionType | null;
  address: string | null;
  contactPhone: string | null;
  website: string | null;
  foundedYear: number | null;
  logoUrl: string | null;
  about: string | null;
  trustedBadge: boolean;
  verifiedAt: string | null;
  verificationStatus: EmployerVerificationStatus;
  verificationSubmittedAt: string | null;
  verificationDecisionReason: string | null;
  verificationDocuments: unknown | null;
  district: GeoRef | null;
  upazila: GeoRef | null;
};

export type InstitutionDetailData = {
  id: string;
  name: string | null;
  email: string | null;
  emailVerified: string | null;
  phone: string | null;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  employerProfile: InstitutionDetailEmployerProfile | null;
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-500";

type InstitutionDetailProps = {
  institutionUserId: string;
};

export function InstitutionDetail({ institutionUserId }: InstitutionDetailProps) {
  const [row, setRow] = useState<InstitutionDetailData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [rejectReason, setRejectReason] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/institutions/${institutionUserId}`, {
        credentials: "include",
        cache: "no-store",
      });
      const body = (await res.json()) as { data?: InstitutionDetailData; error?: string };
      if (!res.ok) {
        setError(typeof body.error === "string" ? body.error : `HTTP ${res.status}`);
        setRow(null);
        return;
      }
      setRow(body.data ?? null);
    } catch {
      setError("Failed to load institution.");
      setRow(null);
    } finally {
      setLoading(false);
    }
  }, [institutionUserId]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function onVerify() {
    setActionMsg(null);
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/institutions/${institutionUserId}/verify`, {
        method: "POST",
        credentials: "include",
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionMsg(body.error ?? "Verification failed.");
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
      const res = await fetch(`/api/admin/institutions/${institutionUserId}/reject-verification`, {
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

  if (loading) {
    return <p className="text-sm text-zinc-500">Loading…</p>;
  }

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  if (!row) {
    return <p className="text-sm text-zinc-500">Not found.</p>;
  }

  const p = row.employerProfile;
  const vStatus = p?.verificationStatus ?? "UNVERIFIED";
  const title =
    p?.institutionNameEn?.trim() ||
    p?.institutionNameBn?.trim() ||
    row.name ||
    row.email ||
    "Institution";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
          <p className="text-sm text-zinc-600">
            Account: {row.email ?? "—"} · {row.phone ?? "—"}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Status <span className="font-medium text-zinc-700">{row.status}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/institutions"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
          >
            Back to list
          </Link>
          <Link
            href="/admin/institutions/verification-queue"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
          >
            Queue
          </Link>
          <Link
            href={`/admin/users/${row.id}`}
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "inline-flex")}
          >
            Open in Users
          </Link>
        </div>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-zinc-50/40 p-4">
        <VerificationStepper
          status={vStatus}
          rejectionReason={p?.verificationDecisionReason ?? null}
        />
        {p?.trustedBadge ? (
          <p className="mt-3 text-xs font-medium text-amber-800">
            Trusted badge: <span className="text-emerald-700">issued</span> (toggle API planned)
          </p>
        ) : (
          <p className="mt-3 text-xs text-zinc-500">Trusted badge: not issued</p>
        )}
        {p?.verifiedAt ? (
          <p className="mt-1 text-xs text-zinc-600">
            Verified at: {new Date(p.verifiedAt).toLocaleString()}
          </p>
        ) : null}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-900">Profile</h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Type</dt>
            <dd className="text-zinc-800">{p?.institutionType ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Location</dt>
            <dd className="text-zinc-800">
              {[p?.upazila?.nameEn, p?.district?.nameEn].filter(Boolean).join(", ") || "—"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium uppercase text-zinc-500">Address</dt>
            <dd className="whitespace-pre-wrap text-zinc-800">{p?.address ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Contact phone</dt>
            <dd className="text-zinc-800">{p?.contactPhone ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Website</dt>
            <dd className="text-zinc-800">
              {p?.website ? (
                <a href={p.website} className="text-zinc-900 underline" target="_blank" rel="noreferrer">
                  {p.website}
                </a>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-zinc-500">Founded</dt>
            <dd className="text-zinc-800">{p?.foundedYear ?? "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium uppercase text-zinc-500">About</dt>
            <dd className="whitespace-pre-wrap text-zinc-800">{p?.about ?? "—"}</dd>
          </div>
        </dl>
      </section>

      <DocumentViewer
        logoUrl={p?.logoUrl ?? null}
        verificationDocuments={p?.verificationDocuments ?? null}
      />

      <Can permission="employer:verify">
        {vStatus === "PENDING" ? (
          <section className="space-y-3 rounded-lg border border-amber-100 bg-amber-50/40 p-4">
            <h3 className="text-sm font-semibold text-zinc-900">Review actions</h3>
            {actionMsg ? <p className="text-sm text-red-600">{actionMsg}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={actionBusy} onClick={() => void onVerify()}>
                Approve verification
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
                Reject verification
              </Button>
            </form>
          </section>
        ) : null}
      </Can>

      <section className="rounded-lg border border-zinc-200 border-dashed bg-zinc-50/30 p-4">
        <h3 className="text-sm font-semibold text-zinc-900">Posted jobs</h3>
        <p className="mt-1 text-sm text-zinc-600">
          Job history for this institution will appear here when the jobs module is connected.
        </p>
      </section>
    </div>
  );
}
