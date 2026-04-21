import { JobsModerationQueue } from "@/components/admin/jobs-moderation-queue";
import { requirePermission } from "@/lib/auth/require-role";

export default async function AdminJobsModerationQueuePage() {
  await requirePermission("job:read");

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Job moderation queue</h1>
        <p className="text-sm text-zinc-600">
          Pending posts from{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">GET /api/admin/jobs/moderation-queue</code>.
          Approve or reject inline, or open a job for full detail.
        </p>
      </div>
      <JobsModerationQueue />
    </section>
  );
}
