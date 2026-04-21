import Link from "next/link";

export default function AdminDashboardPage() {
  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <h1 className="text-xl font-semibold">Dashboard</h1>
      <p className="text-sm text-zinc-600">
        This is the admin dashboard placeholder for task A-9.
      </p>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link
          href="/admin/protected-sample"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-zinc-700 hover:bg-zinc-100"
        >
          Open protected sample
        </Link>
        <Link
          href="/admin/audit-log"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-zinc-700 hover:bg-zinc-100"
        >
          Open audit log
        </Link>
      </div>
    </section>
  );
}
