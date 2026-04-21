"use client";

import { useEffect, useState } from "react";

import { Can } from "@/components/auth/can";
import { Button } from "@/components/ui/button";

type CategoryParent = { id: string; slug: string; nameEn: string };

export type CategoryRow = {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  icon: string | null;
  sortOrder: number;
  parentId: string | null;
  archivedAt: string | null;
  parent: CategoryParent | null;
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-500";

export function CategoriesAdmin() {
  const [rows, setRows] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [includeArchived, setIncludeArchived] = useState(false);

  const [createSlug, setCreateSlug] = useState("");
  const [createNameEn, setCreateNameEn] = useState("");
  const [createNameBn, setCreateNameBn] = useState("");
  const [createIcon, setCreateIcon] = useState("");
  const [createSort, setCreateSort] = useState(0);
  const [createParentId, setCreateParentId] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSlug, setEditSlug] = useState("");
  const [editNameEn, setEditNameEn] = useState("");
  const [editNameBn, setEditNameBn] = useState("");
  const [editIcon, setEditIcon] = useState("");
  const [editSort, setEditSort] = useState(0);
  const [editParentId, setEditParentId] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setError(null);
      setLoading(true);
      try {
        const res = await fetch(
          `/api/admin/categories?includeArchived=${includeArchived ? "true" : "false"}`,
          { cache: "no-store" },
        );
        const payload = (await res.json()) as { data?: CategoryRow[]; error?: string };
        if (cancelled) return;
        if (!res.ok) {
          setError(payload.error ?? "Failed to load categories.");
          setRows([]);
          return;
        }
        setRows(payload.data ?? []);
      } catch {
        if (!cancelled) {
          setError("Failed to load categories.");
          setRows([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [includeArchived, refreshKey]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusyId("__create__");
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: createSlug,
          nameEn: createNameEn,
          nameBn: createNameBn,
          icon: createIcon || undefined,
          sortOrder: createSort,
          parentId: createParentId || undefined,
        }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(payload.error ?? "Create failed.");
        return;
      }
      setCreateSlug("");
      setCreateNameEn("");
      setCreateNameBn("");
      setCreateIcon("");
      setCreateSort(0);
      setCreateParentId("");
      setRefreshKey((k) => k + 1);
    } finally {
      setBusyId(null);
    }
  }

  function startEdit(row: CategoryRow) {
    setEditingId(row.id);
    setEditSlug(row.slug);
    setEditNameEn(row.nameEn);
    setEditNameBn(row.nameBn);
    setEditIcon(row.icon ?? "");
    setEditSort(row.sortOrder);
    setEditParentId(row.parentId ?? "");
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function onSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    setError(null);
    setBusyId(editingId);
    try {
      const res = await fetch(`/api/admin/categories/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: editSlug,
          nameEn: editNameEn,
          nameBn: editNameBn,
          icon: editIcon || null,
          sortOrder: editSort,
          parentId: editParentId || null,
        }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(payload.error ?? "Update failed.");
        return;
      }
      setEditingId(null);
      setRefreshKey((k) => k + 1);
    } finally {
      setBusyId(null);
    }
  }

  async function onArchive(id: string) {
    if (!window.confirm("Archive this category? It will be hidden from default lists.")) {
      return;
    }
    setError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(payload.error ?? "Archive failed.");
        return;
      }
      if (editingId === id) setEditingId(null);
      setRefreshKey((k) => k + 1);
    } finally {
      setBusyId(null);
    }
  }

  async function onRestore(id: string) {
    setError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived: false }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(payload.error ?? "Restore failed.");
        return;
      }
      setRefreshKey((k) => k + 1);
    } finally {
      setBusyId(null);
    }
  }

  const parentOptions = rows.filter((r) => !r.archivedAt && r.id !== editingId);

  return (
    <div className="space-y-6">
      {error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
        <input
          type="checkbox"
          checked={includeArchived}
          onChange={(e) => setIncludeArchived(e.target.checked)}
          className="rounded border-zinc-300"
        />
        Show archived categories
      </label>

      <Can permission="category:create">
        <form onSubmit={onCreate} className="space-y-3 rounded-md border border-zinc-200 bg-zinc-50/80 p-4">
          <h2 className="text-sm font-semibold text-zinc-900">New category</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Slug</label>
              <input
                className={inputClass}
                value={createSlug}
                onChange={(e) => setCreateSlug(e.target.value)}
                placeholder="e.g. imam"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Sort order</label>
              <input
                type="number"
                className={inputClass}
                value={createSort}
                onChange={(e) => setCreateSort(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Name (EN)</label>
              <input
                className={inputClass}
                value={createNameEn}
                onChange={(e) => setCreateNameEn(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Name (BN)</label>
              <input
                className={inputClass}
                value={createNameBn}
                onChange={(e) => setCreateNameBn(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Icon (optional)</label>
              <input
                className={inputClass}
                value={createIcon}
                onChange={(e) => setCreateIcon(e.target.value)}
                placeholder="URL or icon key"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Parent (optional)</label>
              <select
                className={inputClass}
                value={createParentId}
                onChange={(e) => setCreateParentId(e.target.value)}
              >
                <option value="">— None —</option>
                {parentOptions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nameEn} ({r.slug})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Button type="submit" disabled={busyId === "__create__"}>
            {busyId === "__create__" ? "Creating…" : "Create"}
          </Button>
        </form>
      </Can>

      {editingId ? (
        <Can permission="category:update">
          <form
            onSubmit={onSaveEdit}
            className="space-y-3 rounded-md border border-amber-200 bg-amber-50/60 p-4"
          >
            <h2 className="text-sm font-semibold text-zinc-900">Edit category</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Slug</label>
                <input
                  className={inputClass}
                  value={editSlug}
                  onChange={(e) => setEditSlug(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Sort order</label>
                <input
                  type="number"
                  className={inputClass}
                  value={editSort}
                  onChange={(e) => setEditSort(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Name (EN)</label>
                <input
                  className={inputClass}
                  value={editNameEn}
                  onChange={(e) => setEditNameEn(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Name (BN)</label>
                <input
                  className={inputClass}
                  value={editNameBn}
                  onChange={(e) => setEditNameBn(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Icon</label>
                <input
                  className={inputClass}
                  value={editIcon}
                  onChange={(e) => setEditIcon(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Parent</label>
                <select
                  className={inputClass}
                  value={editParentId}
                  onChange={(e) => setEditParentId(e.target.value)}
                >
                  <option value="">— None —</option>
                  {parentOptions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nameEn} ({r.slug})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busyId === editingId}>
                {busyId === editingId ? "Saving…" : "Save changes"}
              </Button>
              <Button type="button" variant="outline" onClick={cancelEdit}>
                Cancel
              </Button>
            </div>
          </form>
        </Can>
      ) : null}

      <div className="overflow-x-auto rounded-md border border-zinc-200">
        <table className="min-w-full divide-y divide-zinc-200 text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr>
              <th className="px-3 py-2 font-medium">Order</th>
              <th className="px-3 py-2 font-medium">Slug</th>
              <th className="px-3 py-2 font-medium">Name (EN)</th>
              <th className="px-3 py-2 font-medium">Name (BN)</th>
              <th className="px-3 py-2 font-medium">Parent</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-zinc-500">
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-zinc-500">
                  No categories yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className={row.archivedAt ? "bg-zinc-50/80" : undefined}>
                  <td className="whitespace-nowrap px-3 py-2 text-zinc-700">{row.sortOrder}</td>
                  <td className="px-3 py-2 font-medium text-zinc-900">{row.slug}</td>
                  <td className="px-3 py-2 text-zinc-700">{row.nameEn}</td>
                  <td className="px-3 py-2 text-zinc-700">{row.nameBn}</td>
                  <td className="px-3 py-2 text-zinc-600">{row.parent?.nameEn ?? "—"}</td>
                  <td className="px-3 py-2 text-zinc-700">
                    {row.archivedAt ? (
                      <span className="rounded bg-zinc-200 px-2 py-0.5 text-xs">Archived</span>
                    ) : (
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-900">
                        Active
                      </span>
                    )}
                  </td>
                  <td className="space-x-2 whitespace-nowrap px-3 py-2">
                    <Can permission="category:update">
                      <button
                        type="button"
                        className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                        onClick={() => startEdit(row)}
                        disabled={Boolean(busyId) || editingId === row.id}
                      >
                        Edit
                      </button>
                    </Can>
                    {!row.archivedAt ? (
                      <Can permission="category:delete">
                        <button
                          type="button"
                          className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-red-800 hover:bg-red-100 disabled:opacity-50"
                          onClick={() => void onArchive(row.id)}
                          disabled={Boolean(busyId)}
                        >
                          Archive
                        </button>
                      </Can>
                    ) : (
                      <Can permission="category:update">
                        <button
                          type="button"
                          className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                          onClick={() => void onRestore(row.id)}
                          disabled={Boolean(busyId)}
                        >
                          Restore
                        </button>
                      </Can>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
