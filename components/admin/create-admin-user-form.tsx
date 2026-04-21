"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-500";

type RoleOption = {
  id: string;
  slug: string;
  name: string;
};

export function CreateAdminUserForm() {
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [rolesError, setRolesError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [roleId, setRoleId] = useState("");
  const [locale, setLocale] = useState("bn");

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadRoles() {
      setRolesError(null);
      try {
        const res = await fetch("/api/admin/roles", { credentials: "include", cache: "no-store" });
        const body = (await res.json()) as { data?: RoleOption[]; error?: string };
        if (cancelled) return;
        if (!res.ok) {
          setRolesError(typeof body.error === "string" ? body.error : "Could not load roles.");
          setRoles([]);
          return;
        }
        const list = body.data ?? [];
        setRoles(list);
        setRoleId((prev) => {
          if (prev) return prev;
          const pick = list.find((r) => r.slug === "admin") ?? list[0];
          return pick?.id ?? "";
        });
      } catch {
        if (!cancelled) {
          setRolesError("Could not load roles.");
          setRoles([]);
        }
      }
    }

    void loadRoles();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setCreatedId(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
          name: name.trim() || undefined,
          roleId,
          locale: locale.trim() || undefined,
        }),
      });
      const body = (await res.json()) as { data?: { id: string }; error?: string };
      if (!res.ok) {
        setMsg(body.error ?? "Create failed.");
        return;
      }
      setMsg("Admin user created.");
      setCreatedId(body.data?.id ?? null);
      setPassword("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="max-w-lg space-y-4" onSubmit={onSubmit}>
      {rolesError ? <p className="text-sm text-red-600">{rolesError}</p> : null}

      <label className="flex flex-col gap-1 text-xs">
        <span className="font-medium text-zinc-600">Email</span>
        <input
          className={inputClass}
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1 text-xs">
        <span className="font-medium text-zinc-600">Temporary password</span>
        <input
          className={inputClass}
          type="password"
          required
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>

      <label className="flex flex-col gap-1 text-xs">
        <span className="font-medium text-zinc-600">Display name (optional)</span>
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
      </label>

      <label className="flex flex-col gap-1 text-xs">
        <span className="font-medium text-zinc-600">Admin role</span>
        <select className={inputClass} required value={roleId} onChange={(e) => setRoleId(e.target.value)}>
          <option value="" disabled>
            Select a role
          </option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.slug})
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-xs">
        <span className="font-medium text-zinc-600">Locale</span>
        <input className={inputClass} value={locale} onChange={(e) => setLocale(e.target.value)} />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={busy || !roleId}>
          {busy ? "Creating…" : "Create admin"}
        </Button>
        <Link href="/admin/users" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}>
          Cancel
        </Link>
      </div>

      {msg ? <p className="text-sm text-zinc-700">{msg}</p> : null}
      {createdId ? (
        <p className="text-sm">
          <Link className="text-primary underline" href={`/admin/users/${createdId}`}>
            Open new user
          </Link>
        </p>
      ) : null}
    </form>
  );
}
