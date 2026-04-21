"use client";

/**
 * MVP placeholder for institution verification documents.
 * When document URLs exist on the profile API, wire them here (PDF preview / new tab).
 */
type DocumentViewerProps = {
  title?: string;
  /** Optional logo from profile (not a verification doc, but a useful preview). */
  logoUrl?: string | null;
};

export function DocumentViewer({ title = "Verification documents", logoUrl }: DocumentViewerProps) {
  return (
    <div className="space-y-3 rounded-lg border border-dashed border-zinc-200 bg-zinc-50/50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{title}</p>
      {logoUrl ? (
        <div>
          <p className="mb-1 text-xs font-medium text-zinc-600">Institution logo</p>
          <a
            href={logoUrl}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-zinc-900 underline decoration-zinc-400 underline-offset-2 hover:decoration-zinc-900"
          >
            Open logo URL
          </a>
        </div>
      ) : null}
      <p className="text-sm text-zinc-600">
        No verification uploads are stored on this profile yet. This panel will list PDFs and images
        submitted for madrasa / mosque verification when the employer app attaches them.
      </p>
    </div>
  );
}
