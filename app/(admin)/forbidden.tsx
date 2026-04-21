import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg items-center justify-center p-6">
      <section className="w-full space-y-3 rounded-lg border border-zinc-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-zinc-900">403 Forbidden</h1>
        <p className="text-sm text-zinc-600">
          Your account does not have permission to access this admin section.
        </p>
        <Link
          href="/"
          className="inline-flex rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
        >
          Return home
        </Link>
      </section>
    </main>
  );
}
