import { InstitutionDetail } from "@/components/admin/institution-detail";
import { requirePermission } from "@/lib/auth/require-role";

type InstitutionDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminInstitutionDetailPage({ params }: InstitutionDetailPageProps) {
  await requirePermission("employer:read");
  const { id } = await params;

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <h1 className="mb-4 text-xl font-semibold text-zinc-900">Institution</h1>
      <InstitutionDetail institutionUserId={id} />
    </section>
  );
}
