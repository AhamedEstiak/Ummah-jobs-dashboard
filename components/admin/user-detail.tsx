"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";

import { Can } from "@/components/auth/can";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { UserStatus, UserType } from "@/lib/generated/prisma/enums";

type RoleRef = { id: string; slug: string; name: string };

export type UserDetailData = {
  id: string;
  name: string | null;
  email: string | null;
  emailVerified: string | null;
  image: string | null;
  phone: string | null;
  roles: UserType[];
  status: UserStatus;
  locale: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  userRoles: {
    grantedAt: string;
    grantedBy: string | null;
    role: RoleRef;
  }[];
  adminUser: null | {
    primaryRoleId: string | null;
    primaryRole: RoleRef | null;
  };
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-500";

type UserDetailProps = {
  userId: string;
};

export function UserDetail({ userId }: UserDetailProps) {
  const { data: session } = useSession();
  const selfId = session?.user?.id;

  const [user, setUser] = useState<UserDetailData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editLocale, setEditLocale] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);

  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        credentials: "include",
        cache: "no-store",
      });
      const body = (await res.json()) as { data?: UserDetailData; error?: string };
      if (!res.ok) {
        setError(typeof body.error === "string" ? body.error : `HTTP ${res.status}`);
        setUser(null);
        return;
      }
      const u = body.data ?? null;
      setUser(u);
      if (u) {
        setEditName(u.name ?? "");
        setEditEmail(u.email ?? "");
        setEditPhone(u.phone ?? "");
        setEditLocale(u.locale ?? "");
      }
    } catch {
      setError("Failed to load user.");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load]);

  async function onSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: editName.trim() || null,
          email: editEmail.trim() || null,
          phone: editPhone.trim() || null,
          locale: editLocale.trim() || null,
        }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setProfileMsg(body.error ?? "Update failed.");
        return;
      }
      setProfileMsg("Saved.");
      await load();
    } finally {
      setProfileBusy(false);
    }
  }

  async function postSuspend() {
    setActionMsg(null);
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/suspend`, {
        method: "POST",
        credentials: "include",
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionMsg(body.error ?? "Suspend failed.");
        return;
      }
      setActionMsg("User suspended.");
      await load();
    } finally {
      setActionBusy(false);
    }
  }

  async function postReactivate() {
    setActionMsg(null);
    setActionBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/reactivate`, {
        method: "POST",
        credentials: "include",
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setActionMsg(body.error ?? "Reactivate failed.");
        return;
      }
      setActionMsg("User reactivated.");
      await load();
    } finally {
      setActionBusy(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-zinc-600">Loading user…</p>;
  }

  if (error || !user) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">{error ?? "User not found."}</p>
        <Link href="/admin/users" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}>
          Back to users
        </Link>
      </div>
    );
  }

  const isSelf = selfId === user.id;
  const canSuspend = user.status === "ACTIVE" && !isSelf;
  const canReactivate = user.status === "SUSPENDED";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">
            {user.name ?? user.email ?? user.phone ?? "Unnamed user"}
          </h2>
          <p className="text-sm text-zinc-600">
            {user.roles.join(", ")} · {user.status}
            {user.email ? ` · ${user.email}` : ""}
          </p>
        </div>
        <Link href="/admin/users" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "inline-flex")}>
          Back to list
        </Link>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-zinc-900">Profile</h3>
        <Can
          permission="user:update"
          fallback={
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-zinc-500">Name</dt>
                <dd className="text-zinc-900">{user.name ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-zinc-500">Email</dt>
                <dd className="text-zinc-900">{user.email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-zinc-500">Phone</dt>
                <dd className="text-zinc-900">{user.phone ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-zinc-500">Locale</dt>
                <dd className="text-zinc-900">{user.locale ?? "—"}</dd>
              </div>
            </dl>
          }
        >
          <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={onSaveProfile}>
            <label className="flex flex-col gap-1 text-xs sm:col-span-2">
              <span className="font-medium text-zinc-600">Name</span>
              <input className={inputClass} value={editName} onChange={(e) => setEditName(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-zinc-600">Email</span>
              <input
                className={inputClass}
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-zinc-600">Phone</span>
              <input className={inputClass} value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-zinc-600">Locale</span>
              <input className={inputClass} value={editLocale} onChange={(e) => setEditLocale(e.target.value)} />
            </label>
            <div className="flex items-end gap-2 sm:col-span-2">
              <Button type="submit" size="sm" disabled={profileBusy}>
                {profileBusy ? "Saving…" : "Save changes"}
              </Button>
              {profileMsg ? <span className="text-xs text-zinc-600">{profileMsg}</span> : null}
            </div>
          </form>
        </Can>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-zinc-900">Roles</h3>
        {user.userRoles.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">No roles assigned.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm text-zinc-800">
            {user.userRoles.map((ur) => (
              <li key={ur.role.id}>
                <span className="font-medium">{ur.role.name}</span>{" "}
                <span className="text-zinc-500">({ur.role.slug})</span>
              </li>
            ))}
          </ul>
        )}
        {user.adminUser?.primaryRole ? (
          <p className="mt-2 text-xs text-zinc-600">
            Primary admin role: {user.adminUser.primaryRole.name} ({user.adminUser.primaryRole.slug})
          </p>
        ) : null}
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-zinc-900">Actions</h3>
        <p className="mt-1 text-xs text-zinc-500">
          Suspend and reactivate use the admin user APIs. Other actions (reset password, impersonate, delete) are not
          wired yet.
        </p>
        <Can
          permission="user:update"
          fallback={<p className="mt-2 text-sm text-zinc-500">You do not have permission to change account status.</p>}
        >
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={actionBusy || !canSuspend}
              onClick={() => void postSuspend()}
            >
              Suspend
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={actionBusy || !canReactivate}
              onClick={() => void postReactivate()}
            >
              Reactivate
            </Button>
          </div>
        </Can>
        {isSelf ? (
          <p className="mt-2 text-xs text-amber-700">You cannot suspend your own account.</p>
        ) : null}
        {actionMsg ? <p className="mt-2 text-sm text-zinc-700">{actionMsg}</p> : null}
      </section>

      <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
        <h3 className="text-sm font-semibold text-zinc-900">Activity & documents</h3>
        <p className="mt-1 text-sm text-zinc-600">No timeline or uploads are available in this build.</p>
      </section>
    </div>
  );
}
