import { GeographyUpazilasAdmin } from "@/components/admin/geography-upazilas-admin";
import { requirePermission } from "@/lib/auth/require-role";

export default async function AdminGeographyUpazilasPage() {
  await requirePermission("upazila:read");

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Upazilas</h1>
        <p className="text-sm text-zinc-600">
          Upazilas (উপজেলা) under each district. Select a district to filter the table, then create or
          edit entries.
        </p>
      </div>
      <GeographyUpazilasAdmin />
    </section>
  );
}
