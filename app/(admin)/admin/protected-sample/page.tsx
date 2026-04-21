import { Can } from "@/components/auth/can";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/require-role";

export default async function ProtectedSamplePage() {
  const session = await requirePermission("job:read");

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <h1 className="text-xl font-semibold text-zinc-900">Protected Page Sample</h1>
      <p className="text-sm text-zinc-700">
        Server guard passed for <code>job:read</code>.
      </p>
      <p className="text-sm text-zinc-600">
        Current roles: {(session.user.roles ?? []).join(", ") || "none"}
      </p>

      <Can permission="job:approve" fallback={<p className="text-sm text-zinc-500">Approve action hidden (missing permission).</p>}>
        <Button type="button">Approve Job (UI visible via &lt;Can /&gt;)</Button>
      </Can>
    </section>
  );
}
