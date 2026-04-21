import { CreateAdminUserForm } from "@/components/admin/create-admin-user-form";
import { requireRole } from "@/lib/auth/require-role";

export default async function AdminNewUserPage() {
  await requireRole(["super_admin"]);

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">New admin user</h1>
        <p className="text-sm text-zinc-600">
          Creates an <code className="rounded bg-zinc-100 px-1 text-xs">ADMIN</code> user with credentials and a
          panel role. Only super admins may use this page (
          <code className="rounded bg-zinc-100 px-1 text-xs">POST /api/admin/users</code>
          ).
        </p>
      </div>
      <CreateAdminUserForm />
    </section>
  );
}
