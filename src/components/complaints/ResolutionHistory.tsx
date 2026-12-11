import type { ComplaintResolutionAttempt } from "@/types";

interface ResolutionHistoryProps {
  attempts: ComplaintResolutionAttempt[];
}

const formatDateTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

const statusLabel: Record<ComplaintResolutionAttempt["status"], string> = {
  AWAITING_CONFIRMATION: "Awaiting student confirmation",
  REJECTED: "Rejected by student",
  CONFIRMED: "Confirmed by student",
  CLOSED_BY_ADMIN: "Closed by admin",
  LEGACY: "Earlier notes · authors not recorded",
};

const statusClass: Record<ComplaintResolutionAttempt["status"], string> = {
  AWAITING_CONFIRMATION: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200",
  REJECTED: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200",
  CONFIRMED: "border-green-200 bg-green-50 text-green-800 dark:border-green-900 dark:bg-green-950/40 dark:text-green-200",
  CLOSED_BY_ADMIN: "border-purple-200 bg-purple-50 text-purple-800 dark:border-purple-900 dark:bg-purple-950/40 dark:text-purple-200",
  LEGACY: "border-border bg-muted/40 text-muted-foreground",
};

export function ResolutionHistory({ attempts }: ResolutionHistoryProps) {
  if (attempts.length === 0) return null;

  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Resolution responses
      </h3>
      <div className="space-y-3">
        {attempts.map((attempt, index) => (
          <article
            key={attempt.id || `${attempt.timestamp}-${index}`}
            className="rounded-xl border border-border bg-background p-4 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {attempt.responderName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {attempt.responderRole.replace(/_/g, " ")} · {formatDateTime(attempt.timestamp)}
                </p>
              </div>
              <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${statusClass[attempt.status]}`}>
                {statusLabel[attempt.status]}
              </span>
            </div>
            {attempt.note && (
              <p className="whitespace-pre-wrap text-sm text-foreground">
                {attempt.note}
              </p>
            )}
            {attempt.rejectionReason && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-900 dark:bg-amber-950/20">
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                  Student feedback{attempt.rejectedByName ? ` · ${attempt.rejectedByName}` : ""}
                  {attempt.rejectedAt ? ` · ${formatDateTime(attempt.rejectedAt)}` : ""}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                  {attempt.rejectionReason}
                </p>
              </div>
            )}
            {attempt.status === "CONFIRMED" && attempt.confirmedAt && (
              <p className="text-xs text-muted-foreground">
                Confirmed {formatDateTime(attempt.confirmedAt)}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
