import Link from "next/link";
import { getServerSession } from "next-auth";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { authOptions } from "@/lib/auth/options";

export default async function Home() {
  const session = await getServerSession(authOptions);
  const roles = session?.user?.roles ?? [];
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 p-6">
      <section className="w-full max-w-lg space-y-4 rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-semibold text-zinc-900">Admin Auth Check</h1>
        {!session ? (
          <div className="space-y-3">
            <p className="text-sm text-zinc-600">
              You are not signed in. Continue to admin login.
            </p>
            <Link className="text-sm font-medium text-zinc-900 underline" href="/login">
              Go to /login
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-zinc-700">
              Signed in as <span className="font-medium">{session.user.email}</span>
            </p>
            <p className="text-sm text-zinc-700">
              Roles:{" "}
              <span className="font-medium">
                {roles.length > 0 ? roles.join(", ") : "none"}
              </span>
            </p>
            <div className="space-y-1 text-sm">
              <Link className="block font-medium text-zinc-900 underline" href="/admin/protected-sample">
                Go to protected page sample
              </Link>
              <Link className="block font-medium text-zinc-900 underline" href="/api/admin/protected-sample">
                Call protected API sample
              </Link>
            </div>
            <SignOutButton />
          </div>
        )}
      </section>
    </main>
  );
}
