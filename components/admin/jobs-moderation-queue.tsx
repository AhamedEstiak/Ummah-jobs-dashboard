"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import type { JobListRow } from "@/components/admin/jobs-list";
import { Can } from "@/components/auth/can";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function jobTitle(row: JobListRow) {
  const en = row.titleEn?.trim();
  const bn = row.titleBn?.trim();
  if (en) return en;
  if (bn) return bn;
  return "—";
}

export function JobsModerationQueue() {
  const [rows, setRows] = useState<JobListRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [rejectJobId, setRejectJobId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/jobs/moderation-queue", {
        credentials: "include",
        cache: "no-store",
      });
      const body = (await res.json()) as { data?: JobListRow[]; error?: string };
      if (!res.ok) {
        setError(typeof body.error === "string" ? body.error : `HTTP ${res.status}`);
        setRows([]);
        return;
      }
      setRows(body.data ?? []);
    } catch {
      setError("Failed to load moderation queue.");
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

  async function approve(id: string) {
    setActionMsg(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/jobs/${id}/approve`, {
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
      setBusyId(null);
    }
  }

  async function reject(id: string) {
    setActionMsg(null);
    const reason = rejectReason.trim();
    if (!reason) {
      setActionMsg("Enter a rejection reason.");
      return;
    }
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/jobs/${id}/reject`, {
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
      setRejectJobId(null);
      setRejectReason("");
      await load();
    } catch {
      setActionMsg("Request failed.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => void load()}>
          Refresh
        </Button>
        <Link
          href="/admin/jobs"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}
        >
          All jobs
        </Link>
      </div>

      {actionMsg ? <p className="text-sm text-red-600">{actionMsg}</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-3">Job</th>
              <th className="px-4 py-3">Employer</th>
              <th className="px-4 py-3">Posted</th>
              <th className="px-4 py-3">Actions</th>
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
                  No jobs awaiting moderation.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const inst =
                  row.employerProfile?.institutionNameEn?.trim() ||
                  row.employerProfile?.institutionNameBn?.trim() ||
                  row.employerProfile?.user.email ||
                  "—";
                const busy = busyId === row.id;
                return (
                  <tr key={row.id} className="align-top hover:bg-zinc-50">
                    <td className="px-4 py-3 font-medium text-zinc-900">{jobTitle(row)}</td>
                    <td className="px-4 py-3 text-zinc-700">
                      <div>{inst}</div>
                      <div className="text-xs text-zinc-500">{row.category.nameEn}</div>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {row.postedAt ? new Date(row.postedAt).toLocaleString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                        <Link
                          href={`/admin/jobs/${row.id}`}
                          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex w-fit")}
                        >
                          Open
                        </Link>
                        <Can permission="job:approve">
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() => void approve(row.id)}
                          >
                            Approve
                          </Button>
                          {rejectJobId === row.id ? (
                            <div className="flex min-w-[220px] flex-col gap-2 rounded-md border border-zinc-200 bg-zinc-50 p-2">
                              <textarea
                                className="min-h-[72px] rounded border border-zinc-300 bg-white px-2 py-1.5 text-xs text-zinc-900"
                                placeholder="Rejection reason"
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                              />
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => void reject(row.id)}
                                >
                                  Submit reject
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => {
                                    setRejectJobId(null);
                                    setRejectReason("");
                                    setActionMsg(null);
                                  }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                setRejectJobId(row.id);
                                setRejectReason("");
                                setActionMsg(null);
                              }}
                            >
                              Reject…
                            </Button>
                          )}
                        </Can>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
