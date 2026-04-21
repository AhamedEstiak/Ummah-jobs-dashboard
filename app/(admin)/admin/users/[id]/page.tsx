import { UserDetail } from "@/components/admin/user-detail";
import { requirePermission } from "@/lib/auth/require-role";

type UserDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminUserDetailPage({ params }: UserDetailPageProps) {
  await requirePermission("user:read");
  const { id } = await params;

  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <h1 className="mb-4 text-xl font-semibold text-zinc-900">User</h1>
      <UserDetail userId={id} />
    </section>
  );
}
