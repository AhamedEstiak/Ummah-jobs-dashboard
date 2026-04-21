import Link from "next/link";

import { prisma } from "@/lib/db/prisma";
import { requireRole } from "@/lib/auth/require-role";

export default async function RolesPage() {
  await requireRole(["super_admin"]);

  const roles = await prisma.role.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: {
          userRoles: true,
          permissions: true,
        },
      },
    },
  });

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Roles</h1>
        <p className="text-sm text-zinc-600">
          Super admin role management. Open a role to edit permission mappings.
        </p>
      </div>

      <div className="overflow-x-auto rounded-md border border-zinc-200">
        <table className="min-w-full divide-y divide-zinc-200 text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Slug</th>
              <th className="px-3 py-2 font-medium">Users</th>
              <th className="px-3 py-2 font-medium">Permissions</th>
              <th className="px-3 py-2 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {roles.map((role) => (
              <tr key={role.id}>
                <td className="px-3 py-2 font-medium text-zinc-900">{role.name}</td>
                <td className="px-3 py-2 text-zinc-700">{role.slug}</td>
                <td className="px-3 py-2 text-zinc-700">{role._count.userRoles}</td>
                <td className="px-3 py-2 text-zinc-700">{role._count.permissions}</td>
                <td className="px-3 py-2">
                  <Link
                    href={`/admin/roles/${role.id}/permissions`}
                    className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-zinc-700 hover:bg-zinc-100"
                  >
                    Edit permissions
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
