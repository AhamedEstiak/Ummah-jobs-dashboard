"use client";

type ReportExportScope = "full" | "engagement" | "growth" | "listings";

const SCOPE_OPTIONS: { value: ReportExportScope; label: string; hint: string }[] = [
  { value: "full", label: "Full report", hint: "Users, jobs, applications, engagement, taxonomy" },
  { value: "engagement", label: "Engagement & reference", hint: "Distinct applicants, push reach, taxonomy counts" },
  { value: "growth", label: "User growth", hint: "Totals, by type/status, 30-day registration series" },
  { value: "listings", label: "Listings & pipeline", hint: "Job mix, application statuses, employer verification" },
];

export function ReportsDownloadPanel({ canExport }: { canExport: boolean }) {
  if (!canExport) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-4 text-sm text-zinc-600">
        <h2 className="font-semibold text-zinc-800">Downloadable exports</h2>
        <p className="mt-2">
          Exports require <code className="rounded bg-zinc-200 px-1 text-xs">report:export</code>. You can still
          view all metrics on this page with <code className="rounded bg-zinc-200 px-1 text-xs">report:read</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4">
      <h2 className="text-sm font-semibold text-emerald-950">Downloadable exports</h2>
      <p className="mt-1 text-xs text-emerald-900/80">
        Choose format and scope, then download. Files use server time at generation.
      </p>
      <form className="mt-4 flex flex-wrap items-end gap-3" action="/api/admin/reports/export" method="get">
        <div className="space-y-1">
          <label htmlFor="export-format" className="block text-xs font-medium text-emerald-950">
            Format
          </label>
          <select
            id="export-format"
            name="format"
            className="rounded-md border border-emerald-200 bg-white px-2 py-1.5 text-sm text-zinc-900 shadow-sm"
            defaultValue="csv"
          >
            <option value="csv">CSV (flattened key–value)</option>
            <option value="json">JSON</option>
          </select>
        </div>
        <div className="min-w-[200px] flex-1 space-y-1">
          <label htmlFor="export-scope" className="block text-xs font-medium text-emerald-950">
            Scope
          </label>
          <select
            id="export-scope"
            name="scope"
            className="w-full max-w-md rounded-md border border-emerald-200 bg-white px-2 py-1.5 text-sm text-zinc-900 shadow-sm"
            defaultValue="full"
          >
            {SCOPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value} title={o.hint}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
        >
          Download
        </button>
      </form>
      <ul className="mt-3 list-inside list-disc text-xs text-emerald-900/85">
        {SCOPE_OPTIONS.map((o) => (
          <li key={o.value}>
            <span className="font-medium">{o.label}:</span> {o.hint}
          </li>
        ))}
      </ul>
    </div>
  );
}
