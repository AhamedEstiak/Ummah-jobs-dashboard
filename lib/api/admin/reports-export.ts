import type { ReportsSummaryPayload } from "@/lib/api/admin/reports-summary";

export type ReportExportScope = "full" | "engagement" | "growth" | "listings";

function isScope(s: string | null): s is ReportExportScope {
  return s === "full" || s === "engagement" || s === "growth" || s === "listings";
}

export function resolveExportScope(param: string | null): ReportExportScope {
  if (param && isScope(param)) return param;
  return "full";
}

export function sliceReportForScope(
  data: ReportsSummaryPayload,
  scope: ReportExportScope,
): Record<string, unknown> {
  const { generatedAt } = data;
  switch (scope) {
    case "engagement":
      return { generatedAt, engagement: data.engagement, taxonomy: data.taxonomy };
    case "growth":
      return {
        generatedAt,
        users: data.users,
      };
    case "listings":
      return {
        generatedAt,
        jobs: data.jobs,
        applications: data.applications,
        employers: data.employers,
      };
    case "full":
    default:
      return { ...data };
  }
}

function csvEscape(value: string | number | boolean | null | undefined): string {
  const s = value == null ? "" : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

function flattenForCsv(
  obj: Record<string, unknown>,
  prefix = "",
  out: { path: string; value: string | number | boolean | null }[] = [],
): { path: string; value: string | number | boolean | null }[] {
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      flattenForCsv(v as Record<string, unknown>, path, out);
    } else if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i += 1) {
        const item = v[i];
        const p = `${path}[${i}]`;
        if (item !== null && typeof item === "object" && !Array.isArray(item)) {
          flattenForCsv(item as Record<string, unknown>, p, out);
        } else {
          out.push({ path: p, value: item as string | number | boolean | null });
        }
      }
    } else {
      out.push({ path, value: v as string | number | boolean | null });
    }
  }
  return out;
}

export function reportsPayloadToCsv(payload: Record<string, unknown>): string {
  const rows = flattenForCsv(payload);
  const header = "key,value";
  const lines = [header, ...rows.map((r) => `${csvEscape(r.path)},${csvEscape(r.value ?? "")}`)];
  return lines.join("\n");
}

export function exportFilenameBase(scope: ReportExportScope): string {
  const day = new Date().toISOString().slice(0, 10);
  return `ummah-jobs-report-${scope}-${day}`;
}
