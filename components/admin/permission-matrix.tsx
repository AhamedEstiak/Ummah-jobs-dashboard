"use client";

import { useMemo, useState } from "react";

type PermissionRow = {
  id: string;
  slug: string;
  resource: string;
  action: string;
  description: string | null;
};

type PermissionMatrixProps = {
  roleId: string;
  roleName: string;
  permissions: PermissionRow[];
  assignedPermissionIds: string[];
};

export function PermissionMatrix({
  roleId,
  roleName,
  permissions,
  assignedPermissionIds,
}: PermissionMatrixProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set(assignedPermissionIds));
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const actions = useMemo(
    () =>
      [...new Set(permissions.map((permission) => permission.action))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [permissions],
  );

  const resources = useMemo(
    () =>
      [...new Set(permissions.map((permission) => permission.resource))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [permissions],
  );

  const permissionByCell = useMemo(() => {
    const map = new Map<string, PermissionRow>();
    for (const permission of permissions) {
      map.set(`${permission.resource}:${permission.action}`, permission);
    }
    return map;
  }, [permissions]);

  function togglePermission(permissionId: string) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(permissionId)) {
        next.delete(permissionId);
      } else {
        next.add(permissionId);
      }
      return next;
    });
  }

  async function saveChanges() {
    setIsSaving(true);
    setMessage(null);

    const response = await fetch(`/api/admin/roles/${roleId}/permissions`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        permissionIds: [...selected],
      }),
    });

    setIsSaving(false);

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setMessage(data?.error ?? "Failed to update role permissions.");
      return;
    }

    setMessage(`Saved permission mappings for ${roleName}.`);
  }

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-zinc-900">Permission Matrix</h2>
        <p className="text-sm text-zinc-600">
          Toggle permission mappings for <span className="font-medium">{roleName}</span>.
        </p>
      </div>

      <div className="overflow-x-auto rounded-md border border-zinc-200">
        <table className="min-w-full divide-y divide-zinc-200 text-sm">
          <thead className="bg-zinc-50">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-zinc-700">Resource</th>
              {actions.map((action) => (
                <th key={action} className="px-3 py-2 text-center font-medium text-zinc-700">
                  {action}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {resources.map((resource) => (
              <tr key={resource}>
                <td className="px-3 py-2 font-medium text-zinc-800">{resource}</td>
                {actions.map((action) => {
                  const permission = permissionByCell.get(`${resource}:${action}`);
                  if (!permission) {
                    return (
                      <td key={action} className="px-3 py-2 text-center text-zinc-300">
                        -
                      </td>
                    );
                  }

                  return (
                    <td key={action} className="px-3 py-2 text-center">
                      <input
                        type="checkbox"
                        aria-label={permission.slug}
                        checked={selected.has(permission.id)}
                        onChange={() => togglePermission(permission.id)}
                        className="h-4 w-4 accent-zinc-900"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-zinc-500">{selected.size} permissions selected</p>
        <button
          type="button"
          onClick={saveChanges}
          disabled={isSaving}
          className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          {isSaving ? "Saving..." : "Save mappings"}
        </button>
      </div>

      {message ? <p className="text-sm text-zinc-600">{message}</p> : null}
    </section>
  );
}
