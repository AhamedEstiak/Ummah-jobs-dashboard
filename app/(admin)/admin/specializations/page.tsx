import { SpecializationsAdmin } from "@/components/admin/specializations-admin";
import { requirePermission } from "@/lib/auth/require-role";

export default async function AdminSpecializationsPage() {
  await requirePermission("specialization:read");

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Specializations</h1>
        <p className="text-sm text-zinc-600">
          Areas of focus (e.g. Hadith, Fiqh, Tafsir). Bilingual labels; stable slug.
        </p>
      </div>
      <SpecializationsAdmin />
    </section>
  );
}
