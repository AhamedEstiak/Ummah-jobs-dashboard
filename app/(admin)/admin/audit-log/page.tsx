import Link from "next/link";

import { auditResourceMapKey, resolveAuditResourceLabels } from "@/lib/api/admin/audit-resource-labels";
import { prisma } from "@/lib/db/prisma";
import { requirePermission } from "@/lib/auth/require-role";

const DEFAULT_PAGE = 1;
const PAGE_SIZE = 20;

type AuditLogPageProps = {
  searchParams?: Promise<{
    page?: string;
  }>;
};

function parsePage(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_PAGE;
  }
  return parsed;
}

export default async function AuditLogPage({ searchParams }: AuditLogPageProps) {
  await requirePermission("audit_log:read");

  const resolvedSearchParams = await searchParams;
  const page = parsePage(resolvedSearchParams?.page);
  const skip = (page - 1) * PAGE_SIZE;

  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({
      skip,
      take: PAGE_SIZE,
      orderBy: { at: "desc" },
      include: {
        actor: {
          select: { id: true, email: true, name: true },
        },
      },
    }),
    prisma.auditLog.count(),
  ]);

  const resourceLabels = await resolveAuditResourceLabels(rows);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Audit log</h1>
        <p className="text-sm text-zinc-600">
          Read-only activity stream for admin write and auth events.
        </p>
      </div>

      <div className="overflow-x-auto rounded-md border border-zinc-200">
        <table className="min-w-full divide-y divide-zinc-200 text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr>
              <th className="px-3 py-2 font-medium">At</th>
              <th className="px-3 py-2 font-medium">Actor</th>
              <th className="px-3 py-2 font-medium">Action</th>
              <th className="px-3 py-2 font-medium">Resource</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-zinc-500">
                  No audit rows yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const actorLabel = row.actor
                  ? row.actor.name?.trim() ||
                    row.actor.email?.trim() ||
                    "Unnamed user"
                  : row.actorId
                    ? "(deleted user)"
                    : "system";
                const key = auditResourceMapKey(row.resourceType, row.resourceId);
                const resolved = key ? resourceLabels.get(key) : undefined;
                const resourceLabel =
                  !row.resourceId
                    ? "—"
                    : resolved
                      ? `${row.resourceType} — ${resolved}`
                      : `${row.resourceType} — (deleted)`;
                return (
                  <tr key={row.id} className="align-top">
                    <td className="whitespace-nowrap px-3 py-2 text-zinc-700">
                      {row.at.toISOString()}
                    </td>
                    <td className="px-3 py-2 text-zinc-700">{actorLabel}</td>
                    <td className="px-3 py-2 font-medium text-zinc-900">{row.action}</td>
                    <td className="px-3 py-2 text-zinc-700">{resourceLabel}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm">
        <p className="text-zinc-600">
          Page {page} of {totalPages} ({total} rows)
        </p>
        <div className="flex gap-2">
          {hasPrev ? (
            <Link
              href={`/admin/audit-log?page=${page - 1}`}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-zinc-700 hover:bg-zinc-100"
            >
              Previous
            </Link>
          ) : (
            <span className="rounded-md border border-zinc-200 px-3 py-1.5 text-zinc-400">
              Previous
            </span>
          )}
          {hasNext ? (
            <Link
              href={`/admin/audit-log?page=${page + 1}`}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-zinc-700 hover:bg-zinc-100"
            >
              Next
            </Link>
          ) : (
            <span className="rounded-md border border-zinc-200 px-3 py-1.5 text-zinc-400">
              Next
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
