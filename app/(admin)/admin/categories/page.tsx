import { CategoriesAdmin } from "@/components/admin/categories-admin";
import { requirePermission } from "@/lib/auth/require-role";

export default async function AdminCategoriesPage() {
  await requirePermission("category:read");

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Categories</h1>
        <p className="text-sm text-zinc-600">
          Position categories (khedmot). Create, edit, or archive entries. Archived categories are
          hidden from default lists unless you enable &quot;Show archived&quot;.
        </p>
      </div>
      <CategoriesAdmin />
    </section>
  );
}
