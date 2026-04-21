import Link from "next/link";

export default function AdminNotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg items-center justify-center p-6">
      <section className="w-full space-y-3 rounded-lg border border-zinc-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-zinc-900">404 Not Found</h1>
        <p className="text-sm text-zinc-600">
          The admin page you are looking for does not exist.
        </p>
        <Link
          href="/admin/dashboard"
          className="inline-flex rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
        >
          Back to dashboard
        </Link>
      </section>
    </main>
  );
}
