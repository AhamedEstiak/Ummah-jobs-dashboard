import { ApplicationsList } from "@/components/admin/applications-list";
import { requirePermission } from "@/lib/auth/require-role";

type AdminApplicationsPageProps = {
  searchParams?: Promise<{ jobId?: string | string[] }>;
};

export default async function AdminApplicationsPage({ searchParams }: AdminApplicationsPageProps) {
  await requirePermission("application:read");

  const sp = (await searchParams) ?? {};
  const raw = sp.jobId;
  const jobIdFromUrl = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Applications</h1>
        <p className="text-sm text-zinc-600">
          List and filter from{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">GET /api/admin/applications</code>. Status
          changes use{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">PATCH /api/admin/applications/:id/status</code>{" "}
          and require <code className="rounded bg-zinc-100 px-1 text-xs">application:update</code>.
        </p>
      </div>
      <ApplicationsList key={jobIdFromUrl || "all"} initialJobId={jobIdFromUrl} />
    </section>
  );
}
