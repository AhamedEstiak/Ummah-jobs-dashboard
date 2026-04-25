import { DashboardHome, type DashboardAuditRow } from "@/components/admin/dashboard-home";
import { auditResourceMapKey, resolveAuditResourceLabels } from "@/lib/api/admin/audit-resource-labels";
import { fetchAdminStatsFromApi } from "@/lib/api/admin/dashboard-server-fetch";
import { hasPermission } from "@/lib/auth/permissions";
import { requireRole } from "@/lib/auth/require-role";
import { prisma } from "@/lib/db/prisma";

const ADMIN_ROLES = [
  "super_admin",
  "admin",
  "moderator",
  "verification_mgr",
  "support",
  "viewer",
] as const;

export default async function AdminDashboardPage() {
  const session = await requireRole(ADMIN_ROLES);
  const stats = await fetchAdminStatsFromApi();

  const canReadAudit = await hasPermission(
    { id: session.user.id, roles: session.user.roles ?? [] },
    "audit_log:read",
  );

  let auditRows: DashboardAuditRow[] = [];
  if (canReadAudit) {
    const rows = await prisma.auditLog.findMany({
      take: 8,
      orderBy: { at: "desc" },
      include: {
        actor: { select: { id: true, email: true, name: true } },
      },
    });
    const resourceLabels = await resolveAuditResourceLabels(rows);
    auditRows = rows.map((row) => {
      const actorLabel = row.actor
        ? row.actor.name?.trim() || row.actor.email?.trim() || "Unnamed user"
        : row.actorId
          ? "(deleted user)"
          : "system";
      const key = auditResourceMapKey(row.resourceType, row.resourceId);
      const resolved = key ? resourceLabels.get(key) : undefined;
      const resourceLabel =
        row.resourceId == null ? null : resolved ?? "(deleted)";
      return {
        id: row.id,
        atIso: row.at.toISOString(),
        action: row.action,
        resourceType: row.resourceType,
        resourceLabel,
        actorLabel,
      };
    });
  }

  return (
    <DashboardHome
      overview={stats.overview}
      jobs={stats.jobs}
      applications={stats.applications}
      users={stats.users}
      errors={stats.errors}
      auditRows={auditRows}
      canReadAudit={canReadAudit}
    />
  );
}
