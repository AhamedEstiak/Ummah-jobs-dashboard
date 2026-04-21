import { GeographyDistrictsAdmin } from "@/components/admin/geography-districts-admin";
import { requirePermission } from "@/lib/auth/require-role";

export default async function AdminGeographyDistrictsPage() {
  await requirePermission("district:read");

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Districts</h1>
        <p className="text-sm text-zinc-600">
          Bangladesh districts (জেলা). Import bundled data or manage rows manually. Deleting a
          district removes its upazilas.
        </p>
      </div>
      <GeographyDistrictsAdmin />
    </section>
  );
}
