import { InstitutionVerificationQueue } from "@/components/admin/institution-verification-queue";
import { requirePermission } from "@/lib/auth/require-role";

export default async function AdminInstitutionVerificationQueuePage() {
  await requirePermission("employer:verify");

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-zinc-900">Institution verification queue</h1>
        <p className="text-sm text-zinc-600">
          Pending employer verifications from{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs">
            GET /api/admin/institutions/verification-queue
          </code>
          . Approve or reject from each institution detail page.
        </p>
      </div>
      <InstitutionVerificationQueue />
    </section>
  );
}
