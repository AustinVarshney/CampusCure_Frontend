import {
  assignComplaint,
  getAllComplaints,
  getApprovedFaculty,
  getAssignmentCandidates,
  MATCH_REASON_LABEL,
  type AssignmentCandidate,
  getDuplicateClusters,
  updateComplaintStatus,
  type DuplicateCluster,
} from "@/api/admin";
import PageTransition from "@/components/animated/PageTransition";
import { PageHeader, PageShell } from "@/components/app/PageShell";
import { COMPLAINT_STATUS, badgeClass, dotClass } from "@/lib/statusStyles";
import ResolutionNoteBlock from "@/components/complaints/ResolutionNoteBlock";
import { ComplaintHistory } from "@/components/complaints/ComplaintHistory";
import { ResolutionHistory } from "@/components/complaints/ResolutionHistory";
import { AttachmentUploader } from "@/components/attachments/AttachmentUploader";
import { AttachmentList } from "@/components/attachments/AttachmentList";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Complaint, ComplaintStatus, User } from "@/types";
import {
  CloseOutlined,
  FileTextOutlined,
  SearchOutlined,
  UserSwitchOutlined,
} from "@ant-design/icons";
import { Input, Modal, message } from "antd";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import PaginationControls from "@/components/app/PaginationControls";
import { useClientPagination } from "@/hooks/useClientPagination";
import { useLabels } from "@/i18n";


const ALL_STATUSES: ComplaintStatus[] = [
  "RAISED",
  "ASSIGNED",
  "IN_PROGRESS",
  "PENDING_CONFIRMATION",
  "ESCALATED_TO_SUPERADMIN",
  "RESOLVED",
];

const ADMIN_UPDATABLE_STATUSES = ALL_STATUSES.filter(
  (status) => status !== "ESCALATED_TO_SUPERADMIN",
);

const wasRejectedByStudent = (complaint: Complaint): boolean =>
  Boolean(complaint.studentRejectionMessage) ||
  (complaint.rejectionHistory?.length ?? 0) > 0;

const AdminComplaints = () => {
  const { t } = useTranslation();
  const labels = useLabels();
  const [selected, setSelected] = useState<Complaint | null>(null);
  // CC-27: ranked for THIS complaint's category, so the electrician is not
  // buried among eighty lecturers in name order.
  const [candidates, setCandidates] = useState<AssignmentCandidate[] | null>(null);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [assignModal, setAssignModal] = useState<Complaint | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | null>(
    null,
  );
  const [assignedFaculty, setAssignedFaculty] = useState<string | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [faculty, setFaculty] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<ComplaintStatus | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");
  // CC-30: "after" photos, uploaded before the status change is submitted.
  const [resolutionFiles, setResolutionFiles] = useState<string[]>([]);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  // CC-13: open complaints that look like the same fault. Empty is the normal
  // state — it means no duplicates, not a failure.
  const [duplicateClusters, setDuplicateClusters] = useState<DuplicateCluster[]>(
    [],
  );
  const [clustersOpen, setClustersOpen] = useState(false);

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const data = await getAllComplaints();
      setComplaints(data);
    } catch (e: unknown) {
      const errorMsg =
        e instanceof Error ? e.message : t("adminComplaints.fetchError");
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  /**
   * CC-27: load ranked candidates when the assign modal opens.
   *
   * Falls back to the old flat faculty list if this fails. Ranking is a
   * convenience - losing it must not make a complaint unassignable.
   */
  const loadCandidates = async (complaintId: string) => {
    setCandidatesLoading(true);
    setCandidates(null);
    try {
      const { candidates: ranked } = await getAssignmentCandidates(complaintId);
      setCandidates(ranked);
    } catch {
      setCandidates(null);
    } finally {
      setCandidatesLoading(false);
    }
  };

  const fetchFaculty = async () => {
    try {
      const data = await getApprovedFaculty();
      console.log("Faculty data received:", data);
      console.log("Faculty array length:", data ? data.length : 0);
      if (data && Array.isArray(data)) {
        console.log(
          "Faculty items:",
          data.map((f) => ({ id: f.id, name: f.name, email: f.email })),
        );
      }
      setFaculty(data || []);
    } catch (e: unknown) {
      console.error("Error fetching faculty:", e);
      const errorMsg =
        e instanceof Error ? e.message : t("adminComplaints.fetchFacultyError");
      message.error(errorMsg);
      setFaculty([]);
    }
  };

  useEffect(() => {
    fetchComplaints();
    fetchFaculty();
    // Never awaited or error-handled here: getDuplicateClusters swallows
    // failures and returns [], so this cannot break the page.
    void getDuplicateClusters().then(setDuplicateClusters);
  }, []);

  const handleAssign = async () => {
    if (!assignedFaculty) {
      message.error(t("adminComplaints.selectFacultyError"));
      return;
    }
    if (!assignModal) return;

    try {
      setAssigning(true);
      await assignComplaint(assignModal.id, assignedFaculty);
      message.success(t("adminComplaints.assignSuccess"));
      setAssignModal(null);
      setAssignedFaculty(null);
      await fetchComplaints();
    } catch (e: unknown) {
      const errorMsg =
        e instanceof Error ? e.message : t("adminComplaints.assignError");
      message.error(errorMsg);
    } finally {
      setAssigning(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selected || !newStatus) {
      message.error(t("adminComplaints.selectStatusError"));
      return;
    }

    if (selected.status === "RESOLVED") {
      message.error(t("adminComplaints.resolvedCannotUpdate"));
      return;
    }

    // Validate resolution note for RESOLVED status
    if (newStatus === "RESOLVED" && !resolutionNote.trim()) {
      message.error(t("adminComplaints.resolutionNoteRequired"));
      return;
    }

    try {
      setUpdatingStatus(true);
      await updateComplaintStatus(
        selected.id,
        newStatus,
        resolutionNote.trim() || undefined,
        resolutionFiles,
      );
      message.success(t("adminComplaints.statusUpdated"));
      setStatusModalOpen(false);
      setNewStatus(null);
      setResolutionNote("");
      setResolutionFiles([]);
      // Remount, so the next complaint does not inherit these files.
      setUploaderKey((k) => k + 1);
      setSelected(null);
      await fetchComplaints();
    } catch (e: unknown) {
      const errorMsg =
        e instanceof Error ? e.message : t("adminComplaints.statusError");
      message.error(errorMsg);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const filtered = complaints.filter((c) => {
    const matchSearch =
      !search || c.title.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || c.status === statusFilter;
    return matchSearch && matchStatus;
  });
  const pagination = useClientPagination(filtered, `${search}:${statusFilter ?? ''}`);
  const duplicatePagination = useClientPagination(duplicateClusters);
  const assignableCandidates = candidates?.filter(
    (candidate) => candidate.id !== assignModal?.assignedTo?.id,
  );
  const assignableFaculty = faculty.filter(
    (member) => member.id !== assignModal?.assignedTo?.id,
  );

  const statusCounts = ALL_STATUSES.reduce(
    (acc, s) => {
      acc[s] = complaints.filter((c) => c.status === s).length;
      return acc;
    },
    {} as Record<ComplaintStatus, number>,
  );

  return (
    <PageTransition>
      <PageShell>
        <PageHeader
          variant="hero"
          icon={<FileTextOutlined />}
          title={t("adminComplaints.title")}
          description={t("adminComplaints.subtitle", { count: complaints.length })}
        />

        {/* CC-13: possible duplicate reports of the same fault. Advisory and
            read-only — nothing here merges or closes a complaint. */}
        {duplicateClusters.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-amber-300 bg-amber-50 p-4"
          >
            <button
              type="button"
              onClick={() => setClustersOpen((open) => !open)}
              className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div>
                <h2 className="text-sm font-semibold text-amber-900">
                  {duplicateClusters.length === 1
                    ? t("adminComplaints.dupTitleOne", { count: duplicateClusters.length })
                    : t("adminComplaints.dupTitleMany", { count: duplicateClusters.length })}
                </h2>
                <p className="text-xs text-amber-700/80 mt-0.5">
                  {duplicateClusters.length === 1
                    ? t("adminComplaints.dupSubtitleOne", {
                        complaints: duplicateClusters.reduce((sum, c) => sum + c.size, 0),
                      })
                    : t("adminComplaints.dupSubtitleMany", {
                        complaints: duplicateClusters.reduce((sum, c) => sum + c.size, 0),
                      })}
                </p>
              </div>
              <span className="text-xs font-medium text-amber-800 shrink-0">
                {clustersOpen ? t("adminComplaints.hide") : t("adminComplaints.review")}
              </span>
            </button>

            {clustersOpen && (
              <div className="mt-4 space-y-3">
                {duplicatePagination.items.map((cluster) => (
                  <div
                    key={`${cluster.block}-${cluster.classroomNumber}-${cluster.complaints[0]?.id}`}
                    className="rounded-xl bg-card border border-amber-200 p-3"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold text-foreground">
                        {cluster.block} / {cluster.classroomNumber}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t("adminComplaints.dupMeta", {
                          count: cluster.size,
                          percent: (cluster.topSimilarity * 100).toFixed(0),
                        })}
                      </span>
                    </div>
                    <ol className="space-y-1">
                      {cluster.complaints.map((member, index) => (
                        <li key={member.id} className="text-sm flex gap-2">
                          <span className="text-muted-foreground shrink-0">
                            {index === 0 ? t("adminComplaints.first") : `#${index + 1}`}
                          </span>
                          <span className="text-foreground">{member.title}</span>
                          <span className="text-muted-foreground text-xs self-center">
                            {member.raisedBy ?? t("adminComplaints.unknown")} ·{" "}
                            {new Date(member.createdAt).toLocaleDateString()} ·{" "}
                            {labels.status(member.status)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
                <PaginationControls
                  currentPage={duplicatePagination.currentPage}
                  total={duplicatePagination.total}
                  onChange={duplicatePagination.setPage}
                />
                <p className="text-xs text-amber-700/70">
                  {t("adminComplaints.dupHint")}
                </p>
              </div>
            )}
          </motion.div>
        )}

        {/* Status Strip */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setStatusFilter(null)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
              !statusFilter
                ? "bg-foreground text-background border-foreground shadow-sm"
                : "bg-card text-muted-foreground border-border hover:border-foreground/30"
            }`}
          >
            {t("adminComplaints.allCount", { count: complaints.length })}
          </button>
          {ALL_STATUSES.map((s) => {
            const st = (COMPLAINT_STATUS[s] ?? COMPLAINT_STATUS.RESOLVED);
            const active = statusFilter === s;
            return (
              <button
                key={s}
                onClick={() => setStatusFilter(active ? null : s)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                  active
                    ? `${badgeClass(st.tone)} border-current shadow-sm`
                    : "bg-card text-muted-foreground border-border hover:border-foreground/30"
                }`}
              >
                <span className={dotClass(st.tone)} />
                {labels.status(s, st.label)} ({statusCounts[s]})
              </button>
            );
          })}
        </div>    

        {/* Search */}
        <div className="relative w-full sm:max-w-sm">
          <SearchOutlined className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("adminComplaints.searchPlaceholder")}
            className="w-full rounded-xl border-2 bg-card pl-9 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-3 focus:ring-brand-500/16 focus:border-brand-500"
          />
        </div>

        {/* List */}
        {loading ? (
          <div className="grid grid-cols-1 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border bg-card p-4 shadow-sm"
              >
                <div className="space-y-2">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border-2 bg-card">
            <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
              <FileTextOutlined className="text-2xl text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold text-foreground mb-1">
              {t("adminComplaints.emptyTitle")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("adminComplaints.emptyDesc")}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {pagination.items.map((c, i) => {
              const st = (COMPLAINT_STATUS[c.status] ?? COMPLAINT_STATUS.RESOLVED);
              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  whileHover={{ scale: 1.01 }}
                  onClick={() => setSelected(c)}
                  className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-sm cursor-pointer hover:border-brand-500/40 transition-all"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <span
                        className={`mt-1.5 shrink-0 ${dotClass(st.tone)}`}
                      />
                      <p className="font-semibold text-sm text-foreground min-w-0 flex-1 truncate">
                        {c.title}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {t("common.roomBlock", { room: c.classroomNumber, block: c.block })}
                      {c.category && ` · ${labels.category(c.category)}`}
                    </p>
                    {c.assignedTo && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {t("adminComplaints.assignedTo", { name: c.assignedTo.name })}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:ml-auto sm:justify-end">
                    {wasRejectedByStudent(c) && c.status !== "RESOLVED" && (
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                        {t("adminComplaints.rejectedSuperAdmin")}
                      </span>
                    )}
                    {c.status === "ESCALATED_TO_SUPERADMIN" ? (
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-800">
                        {t("adminComplaints.awaitingSuperAdmin")}
                      </span>
                    ) : c.handledBySuperAdmin ? (
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                        {t("adminComplaints.handledBySuperAdmin")}
                      </span>
                    ) : null}
                    <span
                      className={badgeClass(st.tone)}
                    >
                      {labels.status(c.status, st.label)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
        {!loading && filtered.length > 0 && (
          <PaginationControls
            currentPage={pagination.currentPage}
            total={pagination.total}
            onChange={pagination.setPage}
          />
        )}

        {/* Slide-in Detail Panel */}
        <AnimatePresence>
          {selected && !statusModalOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 h-screen"
                onClick={() => setSelected(null)}
              />
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 28, stiffness: 300 }}
                className="fixed right-0 top-0 h-full w-full max-w-md border-l border-border shadow-2xl z-50 overflow-y-auto bg-card"
              >
                <div className="sticky top-0 bg-card/90 backdrop-blur-sm border-b border-border px-6 py-4 flex items-center justify-between">
                  <h2 className="font-bold text-foreground text-base truncate pr-4">
                    {selected.title}
                  </h2>
                  <button
                    onClick={() => setSelected(null)}
                    className="h-8 w-8 rounded-xl bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                  >
                    <CloseOutlined style={{ fontSize: 14 }} />
                  </button>
                </div>
                <div className="p-6 space-y-5">
                  {/* Status + category pills */}
                  <div className="flex gap-2 flex-wrap">
                    {(() => {
                      const st = (COMPLAINT_STATUS[selected.status] ?? COMPLAINT_STATUS.RESOLVED);
                      return (
                        <span
                          className={badgeClass(st.tone)}
                        >
                          {labels.status(selected.status, st.label)}
                        </span>
                      );
                    })()}
                    <span className="rounded-full px-3 py-1 text-xs font-semibold bg-muted text-muted-foreground">
                      {t("common.room")} {selected.classroomNumber}
                    </span>
                    <span className="rounded-full px-3 py-1 text-xs font-semibold bg-muted text-muted-foreground">
                      {t("common.blockName", { block: selected.block })}
                    </span>
                    {selected.category && (
                      <span className="rounded-full px-3 py-1 text-xs font-semibold bg-cyan-100 text-primary dark:bg-cyan-900/20 dark:text-primary">
                        {labels.category(selected.category)}
                      </span>
                    )}
                    {Number(selected.escalationCount ?? 0) > 0 &&
                      selected.status !== "RESOLVED" && (
                        <span className="rounded-full px-3 py-1 text-[11px] font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40/40 dark:text-indigo-900">
                          {t("adminComplaints.escalatedCount", { count: selected.escalationCount })}
                        </span>
                      )}
                  </div>

                  {wasRejectedByStudent(selected) &&
                    selected.status !== "RESOLVED" && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20">
                        <p className="text-sm font-semibold text-red-800 dark:text-red-200">
                          {t("adminComplaints.rejectedByStudent")}
                        </p>
                        {selected.studentRejectionMessage && (
                          <p className="mt-1 text-sm text-foreground">
                            {selected.studentRejectionMessage}
                          </p>
                        )}
                        <p className="mt-2 text-xs text-red-700 dark:text-red-300">
                          {t("adminComplaints.escalatedInfo")}
                        </p>
                      </div>
                    )}

                  {/* Description */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">
                      {t("adminComplaints.description")}
                    </p>
                    <p className="text-sm text-foreground leading-relaxed">
                      {selected.description}
                    </p>
                  </div>

                  {/* Raised by */}
                  <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      {t("adminComplaints.raisedBy")}
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {selected.raisedBy.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selected.raisedBy.email}
                    </p>
                    {selected.raisedBy.studentProfile && (
                      <p className="text-xs text-muted-foreground">
                        {selected.raisedBy.studentProfile.department} ·{" "}
                        {selected.raisedBy.studentProfile.branch}
                      </p>
                    )}
                  </div>

                  {/* Assigned to */}
                  {selected.assignedTo ? (
                    <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {t("adminComplaints.assignedToLabel")}
                      </p>
                      <p className="text-sm font-medium text-foreground">
                        {selected.assignedTo.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {selected.assignedTo.email}
                      </p>
                      {selected.assignedTo.facultyProfile && (
                        <p className="text-xs text-muted-foreground">
                          {selected.assignedTo.facultyProfile.department}
                        </p>
                      )}
                    </div>
                  ) : selected.status === "ESCALATED_TO_SUPERADMIN" ? (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-900/20 p-4">
                      <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                        {t("adminComplaints.unassignedSuperAdmin")}
                      </p>
                    </div>
                  ) : null}

                  {/* Resolution note */}
                  {/* CC-30: admins triage and reassign from here, so they
                      need the same evidence the faculty member will get. */}
                  <AttachmentList
                    attachments={selected.attachments}
                    label={t("adminComplaints.studentPhotos")}
                  />
                  <AttachmentList
                    attachments={selected.resolutionAttachments}
                    label={t("adminComplaints.resolutionPhotos")}
                  />

                  <ComplaintHistory
                    assignmentHistory={selected.assignmentHistory}
                    rejectionHistory={selected.rejectionHistory}
                    createdAt={selected.createdAt}
                  />

                  {selected.resolutionHistory?.length ? (
                    <ResolutionHistory attempts={selected.resolutionHistory} />
                  ) : selected.resolutionNote ? (
                    <ResolutionNoteBlock
                      note={selected.resolutionNote}
                      title={t("adminComplaints.resolutionNote")}
                      variant="success"
                    />
                  ) : null}

                  <p className="text-xs text-muted-foreground">
                    {t("adminComplaints.created", { date: new Date(selected.createdAt).toLocaleDateString() })}
                  </p>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2 flex-wrap">
                    {!wasRejectedByStudent(selected) &&
                      !selected.handledBySuperAdmin &&
                      ["RAISED", "ASSIGNED", "IN_PROGRESS"].includes(
                        selected.status,
                      ) && (
                        <button
                          onClick={() => {
                            setAssignModal(selected);
                            setAssignedFaculty(null);
                            // CC-27: rank against THIS complaint's category.
                            void loadCandidates(selected.id);
                            setSelected(null);
                          }}
                          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-border bg-background text-sm font-semibold text-foreground hover:bg-muted transition-colors cursor-pointer"
                        >
                          <UserSwitchOutlined />{" "}
                          {selected.assignedTo
                            ? t("adminComplaints.reassignToFaculty")
                            : t("adminComplaints.assignToFaculty")}
                        </button>
                      )}
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Assign Modal */}
        <Modal
          open={!!assignModal}
          onCancel={() => {
            setAssignModal(null);
            setAssignedFaculty(null);
          }}
          title={assignModal?.assignedTo ? t("adminComplaints.reassignModalTitle") : t("adminComplaints.assignModalTitle")}
          onOk={handleAssign}
          okText={assignModal?.assignedTo ? t("adminComplaints.reassignOk") : t("adminComplaints.assignOk")}
          confirmLoading={assigning}
          okButtonProps={{
            className: "rounded-lg",
            disabled:
              !assignedFaculty ||
              (assignableCandidates !== undefined &&
                assignableCandidates.length === 0) ||
              (assignableCandidates === undefined &&
                assignableFaculty.length === 0),
          }}
        >
          <p className="mb-3">
            {assignModal?.assignedTo ? t("adminComplaints.assignIntroReassign") : t("adminComplaints.assignIntroAssign")}{" "}
            <strong>{assignModal?.title}</strong>
          </p>
          {candidatesLoading && (
            <p className="mb-2 text-xs text-muted-foreground">
              {t("adminComplaints.loadingRecommended")}
            </p>
          )}
          <Select
            value={assignedFaculty ?? undefined}
            onValueChange={setAssignedFaculty}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder={t("adminComplaints.selectFacultyPlaceholder")} />
            </SelectTrigger>
            <SelectContent className="z-[1100]">
              {candidates !== null
                ? (assignableCandidates ?? []).map((candidate) => (
                    <SelectItem key={candidate.id} value={candidate.id}>
                      <span>
                        {candidate.name} ({candidate.email})
                      </span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {MATCH_REASON_LABEL[candidate.reason]} ·{" "}
                        {t("adminComplaints.openLoad", { count: candidate.openLoad })}
                      </span>
                    </SelectItem>
                  ))
                : assignableFaculty.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name} ({f.email})
                    </SelectItem>
                  ))}
            </SelectContent>
          </Select>
          {!candidatesLoading &&
            (assignableCandidates?.length ?? assignableFaculty.length) === 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                {t("adminComplaints.noOtherFaculty")}
              </p>
            )}
        </Modal>

        {/* Status Modal */}
        <Modal
          open={statusModalOpen}
          onCancel={() => {
            setStatusModalOpen(false);
            setNewStatus(null);
            setResolutionNote("");
          }}
          title={t("adminComplaints.statusModalTitle")}
          onOk={handleStatusUpdate}
          okText={t("adminComplaints.updateStatusOk")}
          confirmLoading={updatingStatus}
          okButtonProps={{ className: "rounded-lg" }}
          width={500}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                {t("adminComplaints.newStatusLabel")} <span className="text-red-500">*</span>
              </label>
              <Select
                value={newStatus ?? undefined}
                onValueChange={(value) => setNewStatus(value as ComplaintStatus)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("adminComplaints.selectStatusPlaceholder")} />
                </SelectTrigger>
                <SelectContent className="z-[1100]">
                  {ADMIN_UPDATABLE_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {labels.status(status)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {newStatus === "RESOLVED" && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("adminComplaints.resolutionNoteLabel")} <span className="text-red-500">*</span>
                </label>
                <Input.TextArea
                  rows={4}
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder={t("adminComplaints.resolutionNotePlaceholder")}
                />
              </div>
            )}

            {/* CC-30. Offered on both statuses the server accepts evidence
                for, and optional on both - see resolutionEvidence.ts for why
                requiring it would be worse than not having it. */}
            {(newStatus === "RESOLVED" ||
              newStatus === "PENDING_CONFIRMATION") && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("adminComplaints.repairPhotoLabel")}
                </label>
                <AttachmentUploader
                  key={uploaderKey}
                  entityType="COMPLAINT_RESOLUTION"
                  onChange={setResolutionFiles}
                  disabled={updatingStatus}
                />
              </div>
            )}
          </div>
        </Modal>
      </PageShell>
    </PageTransition>
  );
};

export default AdminComplaints;
