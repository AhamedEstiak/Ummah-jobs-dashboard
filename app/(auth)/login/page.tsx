"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const hasSensitiveParams =
      searchParams.has("email") || searchParams.has("password");
    if (!hasSensitiveParams) {
      return;
    }

    const sanitizedParams = new URLSearchParams(searchParams.toString());
    sanitizedParams.delete("email");
    sanitizedParams.delete("password");
    const sanitizedQuery = sanitizedParams.toString();
    router.replace(sanitizedQuery ? `/login?${sanitizedQuery}` : "/login");
  }, [router, searchParams]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const callbackUrl = searchParams.get("callbackUrl") ?? "/";

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
      callbackUrl,
    });

    setIsSubmitting(false);

    if (!result || result.error) {
      setError("Invalid admin credentials.");
      return;
    }

    router.push(result.url ?? callbackUrl);
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 p-6">
      <form
        onSubmit={onSubmit}
        method="post"
        className="w-full max-w-sm space-y-4 rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
      >
        <div className="flex justify-center">
          <Image
            src="/ummah-jobs-lockup.png"
            alt="Ummah Jobs"
            width={320}
            height={68}
            className="h-14 w-auto sm:h-16"
            priority
          />
        </div>
        <p className="text-center">
          <Link
            href="/"
            className="text-sm font-medium text-teal-800 underline-offset-4 hover:underline"
          >
            ← Back to home
          </Link>
        </p>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-zinc-900">Admin sign in</h1>
          <p className="text-sm text-zinc-600">
            Use an admin account with a valid role.
          </p>
        </div>

        <label className="block text-sm font-medium text-zinc-700">
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-500"
          />
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          Password
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-500"
          />
        </label>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Signing in..." : "Sign in"}
        </Button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-zinc-50 p-6">
          <p className="text-sm text-zinc-600">Loading…</p>
        </main>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
