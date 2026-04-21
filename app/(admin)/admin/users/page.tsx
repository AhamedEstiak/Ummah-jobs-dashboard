import { UsersList } from "@/components/admin/users-list";
import { requirePermission } from "@/lib/auth/require-role";

export default async function AdminUsersPage() {
  await requirePermission("user:read");

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Users</h1>
        <p className="text-sm text-zinc-600">
          Job seekers, employers, and admin panel accounts. Data from{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">GET /api/admin/users</code>.
        </p>
      </div>
      <UsersList />
    </section>
  );
}
