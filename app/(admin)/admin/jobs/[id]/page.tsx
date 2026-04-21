import { JobDetail } from "@/components/admin/job-detail";
import { requirePermission } from "@/lib/auth/require-role";

type AdminJobDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminJobDetailPage({ params }: AdminJobDetailPageProps) {
  await requirePermission("job:read");
  const { id } = await params;

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <h1 className="mb-4 text-xl font-semibold text-zinc-900">Job</h1>
      <JobDetail jobId={id} />
    </section>
  );
}
