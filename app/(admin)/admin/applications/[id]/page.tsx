import { ApplicationDetail } from "@/components/admin/application-detail";
import { requirePermission } from "@/lib/auth/require-role";

type AdminApplicationDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminApplicationDetailPage({ params }: AdminApplicationDetailPageProps) {
  await requirePermission("application:read");
  const { id } = await params;

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <h1 className="mb-4 text-xl font-semibold text-zinc-900">Application</h1>
      <ApplicationDetail applicationId={id} />
    </section>
  );
}
