import { notFound } from "next/navigation";

import { PermissionMatrix } from "@/components/admin/permission-matrix";
import { prisma } from "@/lib/db/prisma";
import { requireRole } from "@/lib/auth/require-role";

type RolePermissionPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function RolePermissionsPage({ params }: RolePermissionPageProps) {
  await requireRole(["super_admin"]);

  const { id } = await params;
  const role = await prisma.role.findUnique({
    where: { id },
    include: {
      permissions: {
        select: {
          permissionId: true,
        },
      },
    },
  });

  if (!role) {
    notFound();
  }

  const permissions = await prisma.permission.findMany({
    orderBy: [{ resource: "asc" }, { action: "asc" }],
  });

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-zinc-200 bg-white p-5">
        <h1 className="text-xl font-semibold text-zinc-900">{role.name}</h1>
        <p className="mt-1 text-sm text-zinc-600">Role slug: {role.slug}</p>
      </section>

      <PermissionMatrix
        roleId={role.id}
        roleName={role.name}
        permissions={permissions}
        assignedPermissionIds={role.permissions.map((entry) => entry.permissionId)}
      />
    </div>
  );
}
