"use client";

import { useEffect, useState } from "react";

import { Can } from "@/components/auth/can";
import { Button } from "@/components/ui/button";

export type DistrictRow = {
  id: string;
  code: string;
  nameBn: string;
  nameEn: string;
  createdAt: string;
  updatedAt: string;
  upazilaCount: number;
};

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-zinc-500";

export function GeographyDistrictsAdmin() {
  const [rows, setRows] = useState<DistrictRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createCode, setCreateCode] = useState("");
  const [createNameEn, setCreateNameEn] = useState("");
  const [createNameBn, setCreateNameBn] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCode, setEditCode] = useState("");
  const [editNameEn, setEditNameEn] = useState("");
  const [editNameBn, setEditNameBn] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setError(null);
      setLoading(true);
      try {
        const res = await fetch("/api/admin/districts", { cache: "no-store" });
        const payload = (await res.json()) as { data?: DistrictRow[]; error?: string };
        if (cancelled) return;
        if (!res.ok) {
          setError(payload.error ?? "Failed to load districts.");
          setRows([]);
          return;
        }
        setRows(payload.data ?? []);
      } catch {
        if (!cancelled) {
          setError("Failed to load districts.");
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
  }, [refreshKey]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusyId("__create__");
    try {
      const res = await fetch("/api/admin/districts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: createCode,
          nameEn: createNameEn,
          nameBn: createNameBn,
        }),
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(payload.error ?? "Create failed.");
        return;
      }
      setCreateCode("");
      setCreateNameEn("");
      setCreateNameBn("");
      setRefreshKey((k) => k + 1);
    } finally {
      setBusyId(null);
    }
  }

  function startEdit(row: DistrictRow) {
    setEditingId(row.id);
    setEditCode(row.code);
    setEditNameEn(row.nameEn);
    setEditNameBn(row.nameBn);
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
      const res = await fetch(`/api/admin/districts/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: editCode,
          nameEn: editNameEn,
          nameBn: editNameBn,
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

  async function onDelete(id: string) {
    if (!window.confirm("Delete this district? All upazilas under it will be removed.")) {
      return;
    }
    setError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/districts/${id}`, { method: "DELETE" });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(payload.error ?? "Delete failed.");
        return;
      }
      if (editingId === id) setEditingId(null);
      setRefreshKey((k) => k + 1);
    } finally {
      setBusyId(null);
    }
  }

  async function onImport() {
    setError(null);
    setImportBusy(true);
    try {
      const res = await fetch("/api/admin/geography/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const payload = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok) {
        setError(payload.error ?? "Import failed.");
        return;
      }
      setRefreshKey((k) => k + 1);
    } finally {
      setImportBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      <Can permission="district:create">
        <Can permission="upazila:create">
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50/80 p-4">
            <p className="text-sm text-zinc-700">
              Bulk load districts and upazilas from bundled Bangladesh JSON (idempotent upsert).
            </p>
            <Button type="button" disabled={importBusy} onClick={() => void onImport()}>
              {importBusy ? "Importing…" : "Import Bangladesh geography"}
            </Button>
          </div>
        </Can>
      </Can>

      <Can permission="district:create">
        <form onSubmit={onCreate} className="space-y-3 rounded-md border border-zinc-200 bg-zinc-50/80 p-4">
          <h2 className="text-sm font-semibold text-zinc-900">New district</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Code</label>
              <input
                className={inputClass}
                value={createCode}
                onChange={(e) => setCreateCode(e.target.value)}
                placeholder="e.g. 40"
                required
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
          </div>
          <Button type="submit" disabled={busyId === "__create__"}>
            {busyId === "__create__" ? "Creating…" : "Create"}
          </Button>
        </form>
      </Can>

      {editingId ? (
        <Can permission="district:update">
          <form
            onSubmit={onSaveEdit}
            className="space-y-3 rounded-md border border-amber-200 bg-amber-50/60 p-4"
          >
            <h2 className="text-sm font-semibold text-zinc-900">Edit district</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Code</label>
                <input
                  className={inputClass}
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  required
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
              <th className="px-3 py-2 font-medium">Code</th>
              <th className="px-3 py-2 font-medium">Name (EN)</th>
              <th className="px-3 py-2 font-medium">Name (BN)</th>
              <th className="px-3 py-2 font-medium">Upazilas</th>
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-zinc-500">
                  Loading…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-zinc-500">
                  No districts yet. Use import or create one.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap px-3 py-2 font-medium text-zinc-900">{row.code}</td>
                  <td className="px-3 py-2 text-zinc-700">{row.nameEn}</td>
                  <td className="px-3 py-2 text-zinc-700">{row.nameBn}</td>
                  <td className="px-3 py-2 text-zinc-600">{row.upazilaCount}</td>
                  <td className="space-x-2 whitespace-nowrap px-3 py-2">
                    <Can permission="district:update">
                      <button
                        type="button"
                        className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                        onClick={() => startEdit(row)}
                        disabled={Boolean(busyId) || editingId === row.id}
                      >
                        Edit
                      </button>
                    </Can>
                    <Can permission="district:delete">
                      <button
                        type="button"
                        className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-red-800 hover:bg-red-100 disabled:opacity-50"
                        onClick={() => void onDelete(row.id)}
                        disabled={Boolean(busyId)}
                      >
                        Delete
                      </button>
                    </Can>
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
