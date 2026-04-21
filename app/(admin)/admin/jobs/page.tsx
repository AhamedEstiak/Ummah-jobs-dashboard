import { JobsList } from "@/components/admin/jobs-list";
import { requirePermission } from "@/lib/auth/require-role";

export default async function AdminJobsPage() {
  await requirePermission("job:read");

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Jobs</h1>
        <p className="text-sm text-zinc-600">
          List and filter from{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">GET /api/admin/jobs</code>.
        </p>
      </div>
      <JobsList />
    </section>
  );
}
