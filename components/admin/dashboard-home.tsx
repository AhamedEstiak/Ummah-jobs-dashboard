import Link from "next/link";

import type {
  StatsApplicationsPayload,
  StatsEndpointError,
  StatsJobsPayload,
  StatsOverviewPayload,
  StatsUsersPayload,
} from "@/lib/api/admin/dashboard-server-fetch";
import { EmployerVerificationStatus, JobStatus, UserType } from "@/lib/generated/prisma/enums";

export type DashboardAuditRow = {
  id: string;
  atIso: string;
  action: string;
  resourceType: string;
  /** Resolved human label for the audited resource, or null when there is no resource id. */
  resourceLabel: string | null;
  actorLabel: string;
};

function StatCard({
  title,
  value,
  hint,
  href,
}: {
  title: string;
  value: string | number;
  hint?: string;
  href?: string;
}) {
  const inner = (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{title}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-zinc-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-zinc-500">{hint}</p> : null}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block transition hover:opacity-90">
        {inner}
      </Link>
    );
  }
  return inner;
}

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

function MiniRegistrationBars({
  points,
}: {
  points: { date: string; count: number }[];
}) {
  if (points.length === 0) return null;
  const max = Math.max(1, ...points.map((p) => p.count));
  return (
    <div className="mt-3 flex h-10 items-end gap-0.5">
      {points.map((p) => (
        <div
          key={p.date}
          title={`${p.date}: ${p.count}`}
          className="min-w-0 flex-1 rounded-sm bg-emerald-500/80"
          style={{ height: `${Math.max(8, (p.count / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

export function DashboardHome({
  overview,
  jobs,
  applications,
  users,
  errors,
  auditRows,
  canReadAudit,
}: {
  overview: StatsOverviewPayload | null;
  jobs: StatsJobsPayload | null;
  applications: StatsApplicationsPayload | null;
  users: StatsUsersPayload | null;
  errors: StatsEndpointError[];
  auditRows: DashboardAuditRow[];
  canReadAudit: boolean;
}) {
  const pendingJobs =
    overview?.jobs.byStatus[JobStatus.PENDING] ?? jobs?.byStatus[JobStatus.PENDING] ?? 0;
  const pendingVerification =
    overview?.employers.verification[EmployerVerificationStatus.PENDING] ?? 0;
  const showPendingWidget = pendingJobs > 0 || pendingVerification > 0;

  const seekers = overview?.users.byType[UserType.SEEKER] ?? users?.summary.byType[UserType.SEEKER];
  const employers =
    overview?.users.byType[UserType.EMPLOYER] ?? users?.summary.byType[UserType.EMPLOYER];

  const last7Regs = users?.registrationsLast30Days.slice(-7) ?? [];

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Dashboard</h1>
        <p className="text-sm text-zinc-600">
          Overview metrics from admin stats APIs. Use the sidebar to drill into each module.
        </p>
      </div>

      {errors.length > 0 ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-medium">Some statistics could not be loaded.</p>
          <ul className="mt-1 list-inside list-disc text-amber-900/90">
            {errors.map((e) => (
              <li key={`${e.path}-${e.status}`}>
                {e.path} returned {e.status}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-zinc-800">Key metrics</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Users"
            value={overview?.users.total ?? users?.summary.total ?? "—"}
            hint={
              seekers !== undefined && employers !== undefined
                ? `${seekers} seekers · ${employers} employers`
                : users?.newUsers
                  ? `${users.newUsers.last7Days} new (7d)`
                  : undefined
            }
            href="/admin/users"
          />
          <StatCard
            title="Jobs"
            value={overview?.jobs.total ?? jobs?.total ?? "—"}
            hint={
              jobs
                ? `${jobs.featured} featured · ${jobs.emergency} emergency`
                : overview
                  ? `${overview.jobs.byStatus[JobStatus.APPROVED] ?? 0} approved`
                  : undefined
            }
            href="/admin/jobs"
          />
          <StatCard
            title="Applications"
            value={overview?.applications.total ?? applications?.total ?? "—"}
            href="/admin/applications"
          />
          <StatCard
            title="Saved job bookmarks"
            value={jobs?.savedJobs ?? "—"}
            hint="Across all seekers"
          />
        </div>
      </section>

      {users && last7Regs.length > 0 ? (
        <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-zinc-800">New registrations</h2>
              <p className="text-xs text-zinc-500">
                Last 7 UTC days (from{" "}
                <code className="rounded bg-zinc-100 px-1 text-[11px]">/api/admin/stats/users</code>)
              </p>
            </div>
            <p className="text-sm text-zinc-700">
              <span className="font-semibold tabular-nums">{users.newUsers.last7Days}</span> this week
              ·{" "}
              <span className="font-semibold tabular-nums">{users.newUsers.last30Days}</span> last 30
              days
            </p>
          </div>
          <MiniRegistrationBars points={last7Regs} />
        </section>
      ) : null}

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
      ) : null}

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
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
              Connect recent admin actions here once your role includes{" "}
              <code className="rounded bg-zinc-100 px-1 text-xs">audit_log:read</code>. The audit log
              page remains available from the sidebar when permitted.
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
                    {row.resourceLabel != null
                      ? ` — ${row.resourceLabel}`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-800">Application funnel</h2>
          <p className="text-xs text-zinc-500">
            From <code className="rounded bg-zinc-100 px-1 text-[11px]">/api/admin/stats/applications</code>
          </p>
          {applications ? (
            <dl className="mt-3 space-y-2 text-sm">
              {Object.entries(applications.byStatus).map(([status, count]) => (
                <div key={status} className="flex justify-between gap-4">
                  <dt className="text-zinc-600">{status.replaceAll("_", " ")}</dt>
                  <dd className="tabular-nums font-medium text-zinc-900">{count}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-3 text-sm text-zinc-600">Application breakdown unavailable.</p>
          )}
        </div>
      </section>
    </div>
  );
}
