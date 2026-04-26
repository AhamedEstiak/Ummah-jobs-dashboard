import Link from "next/link";

import type { DashboardOperationalSnapshot } from "@/lib/api/admin/dashboard-operational";

export type DashboardAuditRow = {
  id: string;
  atIso: string;
  action: string;
  resourceType: string;
  /** Resolved human label for the audited resource, or null when there is no resource id. */
  resourceLabel: string | null;
  actorLabel: string;
};

function formatShortDate(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function DashboardHome({
  operational,
  operationalError,
  auditRows,
  canReadAudit,
  canReadReports,
}: {
  operational: DashboardOperationalSnapshot | null;
  operationalError: string | null;
  auditRows: DashboardAuditRow[];
  canReadAudit: boolean;
  canReadReports: boolean;
}) {
  const pendingJobs = operational?.pendingJobsModeration ?? 0;
  const pendingVerification = operational?.pendingInstitutionVerification ?? 0;
  const showPendingWidget = pendingJobs > 0 || pendingVerification > 0;

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Dashboard</h1>
        <p className="text-sm text-zinc-600">
          Operational command center: queues that need action and recent admin activity. Volume metrics,
          registrations, and downloadable analytics live under{" "}
          {canReadReports ? (
            <Link href="/admin/reports" className="font-medium text-emerald-700 hover:underline">
              Reports
            </Link>
          ) : (
            <span className="font-medium text-zinc-800">Reports</span>
          )}{" "}
          (requires <code className="rounded bg-zinc-100 px-1 text-[11px]">report:read</code>).
        </p>
      </div>

      {operationalError ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-medium">Could not load queue counts.</p>
          <p className="mt-1 text-amber-900/90">{operationalError}</p>
        </div>
      ) : null}

      {!canReadReports ? (
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
          <p className="font-medium text-zinc-900">Platform metrics</p>
          <p className="mt-1">
            Your role does not include report access. Ask an administrator if you need the analytics workspace.
          </p>
        </div>
      ) : (
        <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-800">Platform metrics</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Totals, growth charts, engagement KPIs, and CSV/JSON exports are on the dedicated{" "}
            <Link href="/admin/reports" className="font-medium text-emerald-700 hover:underline">
              Reports
            </Link>{" "}
            page so this dashboard stays focused on day-to-day operations.
          </p>
        </section>
      )}

      {showPendingWidget ? (
        <section className="rounded-lg border border-orange-200 bg-orange-50/80 p-4">
          <h2 className="text-sm font-semibold text-orange-950">Pending approvals</h2>
          <ul className="mt-3 space-y-2 text-sm text-orange-950/90">
            {pendingJobs > 0 ? (
              <li className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <span className="font-semibold tabular-nums">{pendingJobs}</span> job
                  {pendingJobs === 1 ? "" : "s"} awaiting moderation
                </span>
                <Link
                  href="/admin/jobs/moderation-queue"
                  className="shrink-0 rounded-md bg-orange-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-800"
                >
                  Open queue
                </Link>
              </li>
            ) : null}
            {pendingVerification > 0 ? (
              <li className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <span className="font-semibold tabular-nums">{pendingVerification}</span>{" "}
                  institution verification
                  {pendingVerification === 1 ? "" : "s"} pending
                </span>
                <Link
                  href="/admin/institutions/verification-queue"
                  className="shrink-0 rounded-md bg-orange-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-orange-800"
                >
                  Open queue
                </Link>
              </li>
            ) : null}
          </ul>
        </section>
      ) : operational && !operationalError ? (
        <section className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-4 text-sm text-zinc-700">
          <p className="font-medium text-zinc-900">Queues clear</p>
          <p className="mt-1">No jobs awaiting moderation and no pending institution verifications.</p>
        </section>
      ) : null}

      <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-zinc-800">Recent activity</h2>
          {canReadAudit ? (
            <Link href="/admin/audit-log" className="text-xs font-medium text-emerald-700 hover:underline">
              Full log
            </Link>
          ) : null}
        </div>
        {!canReadAudit ? (
          <p className="mt-3 text-sm text-zinc-600">
            Recent admin actions appear here when your role includes{" "}
            <code className="rounded bg-zinc-100 px-1 text-xs">audit_log:read</code>. The audit log page remains
            available from the sidebar when permitted.
          </p>
        ) : auditRows.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-600">No audit events recorded yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-100">
            {auditRows.map((row) => (
              <li key={row.id} className="py-2.5 text-sm">
                <p className="font-medium text-zinc-900">{row.action}</p>
                <p className="text-xs text-zinc-500">
                  {formatShortDate(row.atIso)} · {row.actorLabel} · {row.resourceType}
                  {row.resourceLabel != null ? ` — ${row.resourceLabel}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
