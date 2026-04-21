import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg items-center justify-center p-6">
      <section className="w-full space-y-3 rounded-lg border border-zinc-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-zinc-900">401 Unauthorized</h1>
        <p className="text-sm text-zinc-600">
          You need to sign in with an admin account to access this area.
        </p>
        <Link
          href="/login"
          className="inline-flex rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Go to login
        </Link>
      </section>
    </main>
  );
}
