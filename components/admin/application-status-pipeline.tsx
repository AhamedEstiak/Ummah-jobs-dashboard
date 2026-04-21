"use client";

import { ApplicationStatus } from "@/lib/generated/prisma/enums";

type ApplicationStatusPipelineProps = {
  status: ApplicationStatus;
};

const MAIN_FLOW: ApplicationStatus[] = [
  ApplicationStatus.APPLIED,
  ApplicationStatus.UNDER_REVIEW,
  ApplicationStatus.SHORTLISTED,
  ApplicationStatus.SELECTED,
];

const STEP_LABEL: Record<ApplicationStatus, string> = {
  [ApplicationStatus.APPLIED]: "Applied",
  [ApplicationStatus.UNDER_REVIEW]: "Under review",
  [ApplicationStatus.SHORTLISTED]: "Shortlisted",
  [ApplicationStatus.SELECTED]: "Selected",
  [ApplicationStatus.REJECTED]: "Rejected",
};

function stepTone(phase: "done" | "current" | "todo" | "muted") {
  if (phase === "current") return "border-zinc-900 bg-zinc-900 text-white";
  if (phase === "done") return "border-emerald-200 bg-emerald-50 text-emerald-900";
  if (phase === "muted") return "border-zinc-200 bg-zinc-100 text-zinc-500";
  return "border-zinc-200 bg-zinc-50 text-zinc-500";
}

function mainFlowIndex(status: ApplicationStatus): number {
  const i = MAIN_FLOW.indexOf(status);
  return i >= 0 ? i : 0;
}

/**
 * Plan §2.5: Applied → Under review → Shortlisted → Selected, with Rejected as an alternate outcome.
 */
export function ApplicationStatusPipeline({ status }: ApplicationStatusPipelineProps) {
  const isRejected = status === ApplicationStatus.REJECTED;
  const activeIdx = isRejected ? -1 : mainFlowIndex(status);

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Status pipeline</p>
      <ol className="flex flex-wrap items-center gap-2">
        {MAIN_FLOW.map((step, idx) => {
          let phase: "done" | "current" | "todo" | "muted";
          if (isRejected) {
            phase = "muted";
          } else if (idx < activeIdx) {
            phase = "done";
          } else if (idx === activeIdx) {
            phase = "current";
          } else {
            phase = "todo";
          }
          return (
            <li key={step} className="flex items-center gap-2">
              {idx > 0 ? (
                <span className="text-zinc-300" aria-hidden>
                  →
                </span>
              ) : null}
              <span
                className={`rounded-full border px-3 py-1 text-xs font-medium ${stepTone(phase)}`}
              >
                {STEP_LABEL[step]}
              </span>
            </li>
          );
        })}
        {isRejected ? (
          <li className="flex items-center gap-2">
            <span className="text-zinc-300" aria-hidden>
              ·
            </span>
            <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-900">
              {STEP_LABEL[ApplicationStatus.REJECTED]}
            </span>
          </li>
        ) : null}
      </ol>
      {isRejected ? (
        <p className="text-sm text-zinc-600">
          This application is in the rejected state. Use allowed actions to move it back into the
          pipeline when appropriate.
        </p>
      ) : null}
    </div>
  );
}

export function applicationStatusLabel(status: ApplicationStatus): string {
  return STEP_LABEL[status];
}
