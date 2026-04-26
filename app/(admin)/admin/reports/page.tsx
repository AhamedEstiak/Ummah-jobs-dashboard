import { ReportsAccessDenied, ReportsPage } from "@/components/admin/reports-page";
import { fetchReportsSummaryData } from "@/lib/api/admin/reports-summary";
import { hasPermission } from "@/lib/auth/permissions";
import { requireRole } from "@/lib/auth/require-role";

const ADMIN_ROLES = [
  "super_admin",
  "admin",
  "moderator",
  "verification_mgr",
  "support",
  "viewer",
] as const;

export default async function AdminReportsPage() {
  const session = await requireRole(ADMIN_ROLES);

  const [canReadReports, canExportReports] = await Promise.all([
    hasPermission({ id: session.user.id, roles: session.user.roles ?? [] }, "report:read"),
    hasPermission({ id: session.user.id, roles: session.user.roles ?? [] }, "report:export"),
  ]);

  if (!canReadReports) {
    return <ReportsAccessDenied />;
  }

  const data = await fetchReportsSummaryData();
  return <ReportsPage data={data} canExport={canExportReports} />;
}
