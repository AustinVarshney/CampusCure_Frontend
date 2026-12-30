import { api } from '@/api/auth';
import { getMyComplaints, submitComplaintFeedback } from '@/api/student';
import PageTransition from '@/components/animated/PageTransition';
import ResolutionNoteBlock from '@/components/complaints/ResolutionNoteBlock';
import { ResolutionHistory } from '@/components/complaints/ResolutionHistory';
import { Badge, Dot, EmptyState, ListRow, PageHeader, PageShell, StatCard, StatGrid } from '@/components/app/PageShell';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select as RadixSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { COMPLAINT_STATUS, priorityMeta } from '@/lib/statusStyles';
import { Complaint, ComplaintStatus } from '@/types';
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  ExclamationCircleOutlined,
  FileTextOutlined,
  SearchOutlined,
  SyncOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { AttachmentList } from '@/components/attachments/AttachmentList';
import { useTranslation } from 'react-i18next';
import { useLabels } from '@/i18n';
import { useClientPagination } from '@/hooks/useClientPagination';
import PaginationControls from '@/components/app/PaginationControls';

const COMPLAINT_STATUS_ICONS: Record<ComplaintStatus, ReactNode> = {
  RAISED: <FileTextOutlined aria-hidden="true" />,
  ASSIGNED: <UserSwitchOutlined aria-hidden="true" />,
  IN_PROGRESS: <SyncOutlined aria-hidden="true" />,
  PENDING_CONFIRMATION: <ClockCircleOutlined aria-hidden="true" />,
  RESOLVED: <CheckCircleOutlined aria-hidden="true" />,
  ESCALATED_TO_SUPERADMIN: <ExclamationCircleOutlined aria-hidden="true" />,
};


const MyComplaints = () => {
  const { t } = useTranslation();
  const labels = useLabels();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectionInput, setShowRejectionInput] = useState(false);
  const [feedbackRatingInput, setFeedbackRatingInput] = useState<number>(0);
  const [feedbackCommentInput, setFeedbackCommentInput] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);

  const filtered = complaints.filter((c) => {
    const matchStatus = !statusFilter || c.status === statusFilter;
    const matchSearch = !search || c.title.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });
  const pagination = useClientPagination(filtered, `${search}:${statusFilter ?? ''}`);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        setLoading(true);
        const data = await getMyComplaints();
        setComplaints(data);
      } catch (error) {
        console.error('Error fetching complaints:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchComplaints();
  }, []);

  useEffect(() => {
    setFeedbackRatingInput(0);
    setFeedbackCommentInput('');
  }, [selected?.id]);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const handleConfirmResolution = async () => {
    if (!selected) return;
    try {
      setConfirmLoading(true);
      await api.post(`/students/complaints/${selected.id}/confirm-resolution`);

      // Update the complaint status in the list
      setComplaints(complaints.map(c => c.id === selected.id ? { ...c, status: 'RESOLVED', studentConfirmed: true } : c));
      setSelected({ ...selected, status: 'RESOLVED', studentConfirmed: true });

      // Show success notification
      setTimeout(() => setSelected(null), 1500);
    } catch (error) {
      console.error('Error confirming resolution:', error);
      const errorMsg = error instanceof Error ? error.message : 'Failed to confirm resolution';
      alert(errorMsg);
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleRejectResolution = async () => {
    if (!selected) return;
    try {
      setConfirmLoading(true);
      await api.post(`/students/complaints/${selected.id}/reject-resolution`, { rejectionReason });

      const nextStatus: ComplaintStatus = selected.assignedTo ? 'ASSIGNED' : 'RAISED';

      // Update the complaint status in the list
      setComplaints(complaints.map(c => c.id === selected.id ? {
        ...c,
        status: nextStatus,
        escalationCount: (c.escalationCount ?? 0) + 1,
      } : c));
      setSelected({
        ...selected,
        status: nextStatus,
        escalationCount: (selected.escalationCount ?? 0) + 1,
      });
      setRejectionReason('');
      setShowRejectionInput(false);

      // Show success notification
      setTimeout(() => setSelected(null), 1500);
    } catch (error) {
      console.error('Error rejecting resolution:', error);
      const errorMsg = error instanceof Error ? error.message : 'Failed to reject resolution';
      alert(errorMsg);
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!selected) return;

    if (selected.status !== 'RESOLVED') {
      alert(t('my.feedbackNotResolved'));
      return;
    }

    if (feedbackRatingInput < 1 || feedbackRatingInput > 5) {
      alert(t('my.pickRating'));
      return;
    }

    try {
      setFeedbackSubmitting(true);
      const normalizedComment = feedbackCommentInput.trim();
      await submitComplaintFeedback(
        selected.id,
        feedbackRatingInput,
        normalizedComment || undefined,
      );

      setComplaints((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? {
                ...c,
                feedbackRating: feedbackRatingInput,
                feedbackComment: normalizedComment || undefined,
              }
            : c,
        ),
      );
      setSelected((prev) =>
        prev
          ? {
              ...prev,
              feedbackRating: feedbackRatingInput,
              feedbackComment: normalizedComment || undefined,
            }
          : prev,
      );
      setFeedbackRatingInput(0);
      setFeedbackCommentInput('');
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : 'Failed to submit feedback';
      alert(errorMsg);
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <PageShell>
        <PageHeader
          icon={<FileTextOutlined />}
          title={t('my.title')}
          description={t('my.subtitle')}
          actions={
            <span className="flex items-center gap-3 text-sm">
              <span className="text-muted-foreground">
                {t('my.total', { count: complaints.length })}
              </span>
              <span className="h-4 w-px bg-border" />
              <span className="font-semibold text-success">
                {t('my.resolved', { count: complaints.filter((c) => c.status === 'RESOLVED').length })}
              </span>
            </span>
          }
        />

        {/* Doubles as the status filter — tapping a tile scopes the list. */}
        <StatGrid cols={5}>
          {(['RAISED', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_CONFIRMATION', 'RESOLVED'] as ComplaintStatus[]).map((st, i) => {
            const meta = COMPLAINT_STATUS[st];
            return (
              <StatCard
                key={st}
                index={i}
                tone={meta.tone}
                icon={COMPLAINT_STATUS_ICONS[st]}
                value={complaints.filter((c) => c.status === st).length}
                label={labels.status(st, meta.label)}
                active={statusFilter === st}
                onClick={() => setStatusFilter(statusFilter === st ? null : st)}
              />
            );
          })}
        </StatGrid>

        {/* Animated status filter pills synced with the stat cards and dropdown */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <div className="isolate inline-flex items-center gap-1 rounded-2xl border border-border bg-muted/40 p-1">
            {([
              { value: null, label: t('my.allStatuses') },
              ...(['RAISED', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_CONFIRMATION', 'RESOLVED'] as ComplaintStatus[]).map((st) => ({
                value: st,
                label: labels.status(st, COMPLAINT_STATUS[st].label),
              })),
            ]).map((tab) => {
              const isActive = statusFilter === tab.value;
              return (
                <button
                  key={tab.value ?? '__all__'}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`relative whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors duration-200 cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="complaint-status-pill"
                      className="absolute inset-0 z-0 rounded-xl cc-fill-brand shadow-sm"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search + filter */}
        <div className="flex gap-3 flex-wrap">
          <div className="relative w-full sm:w-auto">
            <SearchOutlined className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm z-10 pointer-events-none" />
            <input
              type="text"
              placeholder={t('my.search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-4 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-500/16 sm:w-64"
            />
          </div>
          <RadixSelect
            value={statusFilter ?? '__all__'}
            onValueChange={(value) =>
              setStatusFilter(value === '__all__' ? null : value)
            }
          >
            <SelectTrigger className="w-full sm:min-w-37.5 sm:w-auto">
              <SelectValue placeholder={t('my.allStatuses')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">{t('my.allStatuses')}</SelectItem>
              {(['RAISED', 'ASSIGNED', 'IN_PROGRESS', 'PENDING_CONFIRMATION', 'RESOLVED'] as ComplaintStatus[]).map((status) => (
                <SelectItem key={status} value={status}>
                  {labels.status(status, COMPLAINT_STATUS[status].label)}
                </SelectItem>
              ))}
            </SelectContent>
          </RadixSelect>
        </div>

        {/* Card list */}
        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="rounded-2xl border bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileTextOutlined />}
            title={t('my.emptyTitle')}
            description={t('my.emptyDesc')}
          />
        ) : (
          <div className="space-y-2.5">
            {pagination.items.map((c, i) => {
              const meta = COMPLAINT_STATUS[c.status] ?? COMPLAINT_STATUS.RESOLVED;
              const pri = c.priority ? priorityMeta(c.priority) : null;
              return (
                <ListRow key={c.id} index={i} onClick={() => setSelected(c)}>
                  <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <Dot tone={meta.tone} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{c.title}</p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {t('common.roomBlock', { room: c.classroomNumber, block: c.block })}
                          {c.category ? ` · ${labels.category(c.category)}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
                      {pri && (
                        <Badge tone={pri.tone} className="hidden sm:inline-flex">
                          {labels.priority(c.priority!)}
                        </Badge>
                      )}
                      {Number(c.escalationCount ?? 0) > 0 && (
                        <Badge tone="danger">{t('my.escalated', { count: Number(c.escalationCount) })}</Badge>
                      )}
                      <Badge tone={meta.tone}>{labels.status(c.status, meta.label)}</Badge>
                      <span className="hidden text-xs text-muted-foreground md:block">
                        {formatDate(c.createdAt)}
                      </span>
                    </div>
                  </div>
                </ListRow>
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

        {/* Slide-in detail panel */}
        <AnimatePresence>
          {selected && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 h-screen"
                onClick={() => setSelected(null)}
              />
              <motion.div
                initial={{ opacity: 0, x: 60 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 60 }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="fixed bg-card right-0 top-0 h-full w-full max-w-md border-l shadow-2xl z-50 overflow-y-auto"
              >
                <div className="p-6 flex flex-col gap-5 min-h-full bg-card">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-bold text-foreground leading-snug">{selected.title}</h2>
                    <button
                      onClick={() => setSelected(null)}
                      className="shrink-0 h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <CloseOutlined style={{ fontSize: 13 }} />
                    </button>
                  </div>

                  <div className="flex gap-2 flex-wrap">
                    {(() => { const m = COMPLAINT_STATUS[selected.status] ?? COMPLAINT_STATUS.RESOLVED; return <Badge tone={m.tone} dot>{labels.status(selected.status, m.label)}</Badge>; })()}
                    {selected.priority && (() => { const m = priorityMeta(selected.priority); return <Badge tone={m.tone}>{labels.priority(selected.priority!)}</Badge>; })()}
                    {selected.category && <span className="rounded-full px-3 py-1 text-xs font-semibold bg-muted text-muted-foreground">{labels.category(selected.category)}</span>}
                  </div>

                  <div className="rounded-xl bg-muted/30 border p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    {[
                      { label: t('common.room'), value: selected.classroomNumber },
                      { label: t('common.block'), value: t('common.blockName', { block: selected.block }) },
                      { label: t('my.submittedAt'), value: formatDate(selected.createdAt) },
                      { label: t('my.updatedAt'), value: formatDate(selected.updatedAt) },
                    ].map(({ label, value }) => (
                      <div key={label}>
                        <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
                        <p className="font-semibold text-foreground">{value}</p>
                      </div>
                    ))}
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{t('common.description')}</p>
                    <p className="text-sm text-foreground leading-relaxed">{selected.description}</p>
                  </div>

                  {/* CC-02: evidence the student attached when filing. */}
                  <AttachmentList
                    attachments={selected.attachments}
                    label={
                      selected.resolutionAttachments?.length
                        ? t('my.before')
                        : t('my.photos')
                    }
                  />

                  {selected.assignedTo && (
                    <div className="rounded-xl border p-4">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">{t('my.assignedTo')}</p>
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full cc-fill-brand flex items-center justify-center text-white text-sm font-bold shrink-0">
                          {selected.assignedTo.name[0]}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{selected.assignedTo.name}</p>
                          {selected.assignedTo.facultyProfile && (
                            <p className="text-xs text-muted-foreground">{selected.assignedTo.facultyProfile.department}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {selected.resolutionHistory?.length ? (
                    <ResolutionHistory attempts={selected.resolutionHistory} />
                  ) : selected.resolutionNote ? (
                    <ResolutionNoteBlock note={selected.resolutionNote} title={t('my.resolutionNote')} variant="success" />
                  ) : null}

                  {/* CC-30: the "after" half, placed immediately ABOVE the
                      confirm/reject buttons on purpose. This is the evidence
                      the decision rests on, and a photo below the buttons is a
                      photo half the students never scroll to. */}
                  <AttachmentList
                    attachments={selected.resolutionAttachments}
                    label={t('my.after')}
                  />

                  {selected.status === 'PENDING_CONFIRMATION' && (
                    <div className="rounded-xl bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-900 p-4 space-y-3">
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                        {t('my.confirmPrompt')}
                      </p>
                      
                      {!showRejectionInput ? (
                        <div className="flex gap-2">
                          <button
                            onClick={handleConfirmResolution}
                            disabled={confirmLoading}
                            className="flex-1 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {confirmLoading ? t('my.confirming') : t('my.yesFixed')}
                          </button>
                          <button
                            onClick={() => setShowRejectionInput(true)}
                            disabled={confirmLoading}
                            className="flex-1 px-4 py-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 font-medium text-sm hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {t('my.notFixed')}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <textarea
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder={t('my.notFixedPlaceholder')}
                            className="w-full p-2 rounded-lg border border-red-200 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                            rows={3}
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={handleRejectResolution}
                              disabled={confirmLoading}
                              className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {confirmLoading ? t('common.submitting') : t('common.submit')}
                            </button>
                            <button
                              onClick={() => {
                                setShowRejectionInput(false);
                                setRejectionReason('');
                              }}
                              disabled={confirmLoading}
                              className="px-4 py-2 rounded-lg border border-muted bg-card hover:bg-muted text-foreground font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {t('common.cancel')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {selected.feedbackRating && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{t('my.yourRating')}</p>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span key={star} className={`text-xl ${star <= selected.feedbackRating! ? 'text-yellow-400' : 'text-muted-foreground/20'}`}>★</span>
                        ))}
                      </div>
                      {selected.feedbackComment && (
                        <div className="mt-3 rounded-lg border bg-muted/20 p-3">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">{t('my.yourComment')}</p>
                          <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{selected.feedbackComment}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {selected.status === 'RESOLVED' && !selected.feedbackRating && (
                    <div className="rounded-xl border p-4 space-y-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t('my.rate')}</p>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackRatingInput(star)}
                            className={`text-2xl leading-none cursor-pointer transition-colors ${star <= feedbackRatingInput ? 'text-yellow-400' : 'text-muted-foreground/30 hover:text-yellow-300'}`}
                            aria-label={t('my.rateStars', { count: star })}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                      <div>
                        <p className="mt-8 not-only-of-type:text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{t('my.commentOptional')}</p>
                        <textarea
                          value={feedbackCommentInput}
                          onChange={(e) => setFeedbackCommentInput(e.target.value)}
                          placeholder={t('my.commentPlaceholder')}
                          rows={3}
                          maxLength={1000}
                          className="w-full p-2 rounded-sm border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                        />
                        <p className="text-[11px] text-muted-foreground mt-1 text-right">{feedbackCommentInput.length}/1000</p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSubmitFeedback}
                        disabled={feedbackSubmitting || feedbackRatingInput === 0}
                        className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {feedbackSubmitting ? t('common.submitting') : t('my.submitFeedback')}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </PageShell>
    </PageTransition>
  );
};

export default MyComplaints;