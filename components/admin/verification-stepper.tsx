"use client";

import { EmployerVerificationStatus } from "@/lib/generated/prisma/enums";

type VerificationStepperProps = {
  status: EmployerVerificationStatus;
  rejectionReason?: string | null;
};

const stepClass = (phase: "done" | "current" | "todo") => {
  if (phase === "current") return "border-zinc-900 bg-zinc-900 text-white";
  if (phase === "done") return "border-emerald-200 bg-emerald-50 text-emerald-900";
  return "border-zinc-200 bg-zinc-50 text-zinc-500";
};

export function VerificationStepper({ status, rejectionReason }: VerificationStepperProps) {
  const s1: "done" | "current" | "todo" =
    status === "UNVERIFIED" ? "current" : "done";
  const s2: "done" | "current" | "todo" =
    status === "UNVERIFIED" ? "todo" : status === "PENDING" ? "current" : "done";
  const s3: "done" | "current" | "todo" =
    status === "VERIFIED" || status === "REJECTED"
      ? "current"
      : status === "PENDING"
        ? "todo"
        : "todo";

  const outcomeLabel =
    status === "VERIFIED" ? "Approved" : status === "REJECTED" ? "Rejected" : "Decision";

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        Verification status
      </p>
      <ol className="flex flex-wrap items-center gap-2">
        <li className={`rounded-full border px-3 py-1 text-xs font-medium ${stepClass(s1)}`}>
          Not submitted
        </li>
        <span className="text-zinc-300" aria-hidden>
          →
        </span>
        <li className={`rounded-full border px-3 py-1 text-xs font-medium ${stepClass(s2)}`}>
          In review
        </li>
        <span className="text-zinc-300" aria-hidden>
          →
        </span>
        <li
          className={`rounded-full border px-3 py-1 text-xs font-medium ${
            status === "REJECTED" && s3 === "current"
              ? "border-red-200 bg-red-50 text-red-900"
              : stepClass(s3)
          }`}
        >
          {outcomeLabel}
        </li>
      </ol>
      {status === "REJECTED" && rejectionReason ? (
        <p className="rounded-md border border-red-100 bg-red-50/80 p-3 text-sm text-red-900">
          <span className="font-medium">Reason: </span>
          {rejectionReason}
        </p>
      ) : null}
    </div>
  );
}
