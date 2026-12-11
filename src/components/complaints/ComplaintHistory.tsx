import type {
  ComplaintAssignmentHistoryEntry,
  RejectionHistoryEntry,
} from "@/types";

interface ComplaintHistoryProps {
  assignmentHistory?: ComplaintAssignmentHistoryEntry[];
  rejectionHistory?: RejectionHistoryEntry[];
  createdAt?: string;
}

export const ComplaintHistory = ({
  assignmentHistory = [],
  rejectionHistory = [],
  createdAt,
}: ComplaintHistoryProps) => {
  const entries = [
    ...(createdAt
      ? [
          {
            kind: "created" as const,
            key: `created-${createdAt}`,
            timestamp: createdAt,
            entry: null,
          },
        ]
      : []),
    ...assignmentHistory.map((entry, index) => ({
      kind: "assignment" as const,
      key: `assignment-${entry.timestamp}-${index}`,
      timestamp: entry.timestamp,
      entry,
    })),
    ...rejectionHistory.map((entry, index) => ({
      kind: "rejection" as const,
      key: `rejection-${entry.timestamp}-${index}`,
      timestamp: entry.timestamp,
      entry,
    })),
  ].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  return (
    <section className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
        Complaint History
      </h3>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No history recorded yet.
        </p>
      ) : (
        <ol className="space-y-3">
          {entries.map((item) => (
            <li
              key={item.key}
              className="border-l-2 border-primary/30 pl-3"
            >
              {item.kind === "created" ? (
                <>
                  <p className="text-sm font-medium text-foreground">
                    Complaint raised
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(item.timestamp).toLocaleString()}
                  </p>
                </>
              ) : item.kind === "assignment" ? (
                <>
                  <p className="text-sm font-medium text-foreground">
                    {item.entry.toAssigneeName
                      ? item.entry.fromAssigneeName
                        ? `Reassigned from ${item.entry.fromAssigneeName} to ${item.entry.toAssigneeName}`
                        : `Assigned to ${item.entry.toAssigneeName}`
                      : item.entry.fromAssigneeName
                        ? `Unassigned from ${item.entry.fromAssigneeName}`
                        : "Escalated to Super Admin queue (unassigned)"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {item.entry.mode.replace("_", " ")} by{" "}
                    {item.entry.performedByRole} ·{" "}
                    {new Date(item.timestamp).toLocaleString()}
                  </p>
                  {item.entry.note && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {item.entry.note}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-foreground">
                    Resolution rejected by {item.entry.studentName}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(item.timestamp).toLocaleString()}
                  </p>
                  <p className="text-sm text-foreground mt-2">
                    {item.entry.reason}
                  </p>
                </>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};
