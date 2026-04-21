import { SkillsAdmin } from "@/components/admin/skills-admin";
import { requirePermission } from "@/lib/auth/require-role";

export default async function AdminSkillsPage() {
  await requirePermission("skill:read");

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Skills</h1>
        <p className="text-sm text-zinc-600">
          Reusable skills (e.g. Hadith, Fiqh) attached to jobs. Bilingual labels; stable slug.
        </p>
      </div>
      <SkillsAdmin />
    </section>
  );
}
