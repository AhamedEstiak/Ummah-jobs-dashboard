import type { ReportsSummaryPayload } from "@/lib/api/admin/reports-summary";
import { ReportsDownloadPanel } from "@/components/admin/reports-download-panel";
import { JobStatus, UserType } from "@/lib/generated/prisma/enums";

function formatShortDateTime(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatHumanLabel(key: string) {
  return key.replaceAll("_", " ");
}

function StatBlock({
  title,
  value,
  hint,
}: {
  title: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{title}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-zinc-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-zinc-500">{hint}</p> : null}
    </div>
  );
}

function MiniRegistrationBars({
  points,
}: {
  points: { date: string; count: number }[];
}) {
  if (points.length === 0) return null;
  const last7 = points.slice(-7);
  const max = Math.max(1, ...last7.map((p) => p.count));
  return (
    <div className="mt-3 flex h-10 items-end gap-0.5">
      {last7.map((p) => (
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

function DefinitionList({
  entries,
}: {
  entries: { label: string; value: string | number }[];
}) {
  return (
    <dl className="mt-3 space-y-2 text-sm">
      {entries.map(({ label, value }) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-zinc-600">{label}</dt>
          <dd className="tabular-nums font-medium text-zinc-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ReportsPage({
  data,
  canExport,
}: {
  data: ReportsSummaryPayload;
  canExport: boolean;
}) {
  const nf = new Intl.NumberFormat(undefined);
  const seekers = data.users.byType[UserType.SEEKER] ?? 0;
  const employers = data.users.byType[UserType.EMPLOYER] ?? 0;
  const approvedJobs = data.jobs.byStatus[JobStatus.APPROVED] ?? 0;

  return (
    <div className="space-y-10 print:space-y-6">
      <header className="space-y-1 border-b border-zinc-200 pb-6 print:border-zinc-300">
        <h1 className="text-xl font-semibold text-zinc-900">Platform reports</h1>
        <p className="text-sm text-zinc-600">
          Analytics workspace: totals, growth, listings mix, engagement, and exports. The home{" "}
          <span className="font-medium text-zinc-800">Dashboard</span> only shows moderation queues and audit
          snippets so operational and analytical views stay separate. Generated{" "}
          <time dateTime={data.generatedAt} className="font-medium text-zinc-800">
            {formatShortDateTime(data.generatedAt)}
          </time>{" "}
          (server time).
        </p>
      </header>

      <ReportsDownloadPanel canExport={canExport} />

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Executive summary
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatBlock title="Total users" value={nf.format(data.users.total)} hint={`${seekers} seekers · ${employers} employers`} />
          <StatBlock title="Total jobs (non-deleted)" value={nf.format(data.jobs.total)} hint={`${nf.format(approvedJobs)} approved`} />
          <StatBlock title="Total applications" value={nf.format(data.applications.total)} />
          <StatBlock title="Saved job bookmarks" value={nf.format(data.jobs.savedJobs)} hint="Seeker interest across listings" />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-800">User &amp; employer health</h2>
          <p className="mt-1 text-xs text-zinc-500">Accounts by platform role and account status.</p>
          <DefinitionList
            entries={Object.entries(data.users.byType).map(([k, v]) => ({
              label: formatHumanLabel(k),
              value: nf.format(v),
            }))}
          />
          <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">Account status</h3>
          <DefinitionList
            entries={Object.entries(data.users.byStatus).map(([k, v]) => ({
              label: formatHumanLabel(k),
              value: nf.format(v),
            }))}
          />
          <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Institution verification
          </h3>
          <DefinitionList
            entries={Object.entries(data.employers.verification).map(([k, v]) => ({
              label: formatHumanLabel(k),
              value: nf.format(v),
            }))}
          />
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-800">New registrations</h2>
          <p className="mt-1 text-xs text-zinc-500">UTC calendar days; last 7 days highlighted in the chart.</p>
          <p className="mt-3 text-sm text-zinc-700">
            <span className="font-semibold tabular-nums">{nf.format(data.users.newUsers.last7Days)}</span>{" "}
            in the last 7 days ·{" "}
            <span className="font-semibold tabular-nums">{nf.format(data.users.newUsers.last30Days)}</span> in
            the last 30 days
          </p>
          <MiniRegistrationBars points={data.users.registrationsLast30Days} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">Jobs &amp; listings</h2>
        <div className="grid gap-3 lg:grid-cols-3">
          <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm lg:col-span-2">
            <h3 className="text-sm font-semibold text-zinc-800">Moderation status</h3>
            <DefinitionList
              entries={Object.entries(data.jobs.byStatus).map(([k, v]) => ({
                label: formatHumanLabel(k),
                value: nf.format(v),
              }))}
            />
          </div>
          <div className="space-y-3">
            <StatBlock
              title="Featured listings"
              value={nf.format(data.jobs.featured)}
              hint="Among non-deleted jobs"
            />
            <StatBlock
              title="Emergency listings"
              value={nf.format(data.jobs.emergency)}
              hint="Among non-deleted jobs"
            />
          </div>
        </div>
        <div className="mt-3 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-zinc-800">Employment type</h3>
          <DefinitionList
            entries={Object.entries(data.jobs.byEmploymentType).map(([k, v]) => ({
              label: formatHumanLabel(k),
              value: nf.format(v),
            }))}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">Engagement</h2>
        <p className="mb-3 max-w-3xl text-sm text-zinc-600">
          &ldquo;Job engagement&rdquo; here means measurable interaction with postings: applications (primary
          signal), distinct jobs that received at least one application, and saved bookmarks (interest without
          applying).
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <StatBlock
            title="Jobs with ≥1 application"
            value={nf.format(data.engagement.jobsWithApplications)}
            hint="Distinct job postings"
          />
          <StatBlock
            title="Seekers who applied"
            value={nf.format(data.engagement.seekersWhoApplied)}
            hint="Distinct applicants"
          />
          <StatBlock
            title="Employers with active jobs"
            value={nf.format(data.engagement.employersWithJobs)}
            hint="At least one non-deleted job"
          />
          <StatBlock
            title="Applications per approved job"
            value={
              data.engagement.applicationsPerApprovedJob == null
                ? "—"
                : data.engagement.applicationsPerApprovedJob.toFixed(2)
            }
            hint="Total applications ÷ approved jobs (0 approved → n/a)"
          />
          <StatBlock
            title="Push users (distinct)"
            value={nf.format(data.engagement.pushUsersDistinct)}
            hint="Users with ≥1 device token"
          />
          <StatBlock
            title="Push device rows"
            value={nf.format(data.engagement.pushDeviceTokensTotal)}
            hint="Total registered tokens"
          />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-800">Application funnel</h2>
          <p className="mt-1 text-xs text-zinc-500">Counts by pipeline status.</p>
          <DefinitionList
            entries={Object.entries(data.applications.byStatus).map(([k, v]) => ({
              label: formatHumanLabel(k),
              value: nf.format(v),
            }))}
          />
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-800">Taxonomy &amp; geography</h2>
          <p className="mt-1 text-xs text-zinc-500">Reference data scale (non-archived categories).</p>
          <DefinitionList
            entries={[
              { label: "Active categories", value: nf.format(data.taxonomy.categoriesActive) },
              { label: "Districts", value: nf.format(data.taxonomy.districts) },
              { label: "Upazilas", value: nf.format(data.taxonomy.upazilas) },
              { label: "Skills", value: nf.format(data.taxonomy.skills) },
              { label: "Specializations", value: nf.format(data.taxonomy.specializations) },
            ]}
          />
        </div>
      </section>

      <footer className="rounded-lg border border-zinc-100 bg-zinc-50 p-4 text-xs text-zinc-600">
        <h2 className="font-semibold text-zinc-800">How these numbers are counted</h2>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>
            Users: non-deleted rows in <code className="rounded bg-zinc-200 px-1">user</code>; role mix uses
            unnested <code className="rounded bg-zinc-200 px-1">roles</code> array (a user may appear in more than
            one role type).
          </li>
          <li>
            Jobs: <code className="rounded bg-zinc-200 px-1">deleted_at IS NULL</code>; status from{" "}
            <code className="rounded bg-zinc-200 px-1">job.status</code>.
          </li>
          <li>
            Applications: all rows in <code className="rounded bg-zinc-200 px-1">application</code>; distinct job
            / seeker counts use unique keys on those columns.
          </li>
          <li>
            Applications per approved job: <code className="rounded bg-zinc-200 px-1">total applications</code>{" "}
            ÷ count of jobs in status <code className="rounded bg-zinc-200 px-1">{JobStatus.APPROVED}</code>.
          </li>
          <li>
            Saved bookmarks: rows in <code className="rounded bg-zinc-200 px-1">saved_job</code> (pairwise unique
            seeker/job).
          </li>
          <li>
            Programmatic access: <code className="rounded bg-zinc-200 px-1">GET /api/admin/reports/summary</code>{" "}
            (<code className="rounded bg-zinc-200 px-1">report:read</code>) and{" "}
            <code className="rounded bg-zinc-200 px-1">
              GET /api/admin/reports/export?format=csv|json
            </code>{" "}
            plus <code className="rounded bg-zinc-200 px-1">scope=full|engagement|growth|listings</code> (
            <code className="rounded bg-zinc-200 px-1">report:export</code>).
          </li>
        </ul>
      </footer>
    </div>
  );
}

export function ReportsAccessDenied() {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-6 text-sm text-amber-950">
      <h1 className="text-lg font-semibold">Reports unavailable</h1>
      <p className="mt-2">
        Your role does not include <code className="rounded bg-amber-100 px-1">report:read</code>. Ask a super
        admin to adjust permissions if you need access to platform reports.
      </p>
    </div>
  );
}
