"use client";

/**
 * MVP placeholder for institution verification documents.
 * When document URLs exist on the profile API, wire them here (PDF preview / new tab).
 */
type DocumentViewerProps = {
  title?: string;
  /** Optional logo from profile (not a verification doc, but a useful preview). */
  logoUrl?: string | null;
  verificationDocuments?: unknown;
};

type VerificationDocumentsPayload = {
  document_urls?: unknown;
  notes?: unknown;
  submitted_at?: unknown;
};

function readVerificationPayload(input: unknown): {
  urls: string[];
  notes: string | null;
  submittedAt: string | null;
} {
  if (!input || typeof input !== "object") {
    return { urls: [], notes: null, submittedAt: null };
  }
  const payload = input as VerificationDocumentsPayload;
  const urls = Array.isArray(payload.document_urls)
    ? payload.document_urls.filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    : [];
  const notes = typeof payload.notes === "string" && payload.notes.trim().length > 0 ? payload.notes.trim() : null;
  const submittedAt =
    typeof payload.submitted_at === "string" && payload.submitted_at.trim().length > 0
      ? payload.submitted_at.trim()
      : null;
  return { urls, notes, submittedAt };
}

export function DocumentViewer({
  title = "Verification documents",
  logoUrl,
  verificationDocuments,
}: DocumentViewerProps) {
  const docs = readVerificationPayload(verificationDocuments);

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
      {docs.submittedAt ? (
        <p className="text-xs text-zinc-500">Submitted at: {new Date(docs.submittedAt).toLocaleString()}</p>
      ) : null}
      {docs.urls.length > 0 ? (
        <ul className="space-y-2">
          {docs.urls.map((url, index) => (
            <li key={`${url}-${index}`}>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-zinc-900 underline decoration-zinc-400 underline-offset-2 hover:decoration-zinc-900"
              >
                Open verification document {index + 1}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-600">
          No verification uploads are stored on this profile yet. This panel will list PDFs and images
          submitted for madrasa / mosque verification when the employer app attaches them.
        </p>
      )}
      {docs.notes ? (
        <div className="rounded-md border border-zinc-200 bg-white p-3">
          <p className="text-xs font-medium uppercase text-zinc-500">Employer note</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-700">{docs.notes}</p>
        </div>
      ) : null}
    </div>
  );
}
