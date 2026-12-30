import { getApprovedFaculty, getEscalatedComplaints, reassignEscalatedComplaint } from '@/api/admin';
import PageTransition from '@/components/animated/PageTransition';
import { PageHeader, PageShell } from "@/components/app/PageShell";
import { COMPLAINT_STATUS, badgeClass, dotClass } from "@/lib/statusStyles";
import ResolutionNoteBlock from '@/components/complaints/ResolutionNoteBlock';
import { ComplaintHistory } from '@/components/complaints/ComplaintHistory';
import { ResolutionHistory } from '@/components/complaints/ResolutionHistory';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Complaint, User } from '@/types';
import {
    AlertOutlined,
    CloseOutlined,
    ExclamationCircleOutlined,
    FileTextOutlined,
    SearchOutlined,
    UserSwitchOutlined,
} from '@ant-design/icons';
import { Input, Modal, message } from 'antd';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import PaginationControls from '@/components/app/PaginationControls';
import { useClientPagination } from '@/hooks/useClientPagination';
import { useLabels } from '@/i18n';

const SuperAdminComplaints = () => {
  const { t } = useTranslation();
  const labels = useLabels();
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [reassignModal, setReassignModal] = useState<Complaint | null>(null);
  const [search, setSearch] = useState('');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [faculty, setFaculty] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [reassigning, setReassigning] = useState(false);
  const [assignedFaculty, setAssignedFaculty] = useState<string | null>(null);
  const [superAdminNote, setSuperAdminNote] = useState('');

  useEffect(() => {
    fetchComplaints();
    fetchFaculty();
  }, []);


  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const data = await getEscalatedComplaints();

      // Show every complaint that has been escalated at least once.
      const escalatedOnly = (data || []).filter((complaint: Complaint) =>
        (complaint.escalationCount ?? 0) > 0 && complaint.status !== 'RESOLVED'
      );

      // Sort by escalation count (highest first) and then by created date
      escalatedOnly.sort((a, b) => {
        const countDiff = (b.escalationCount ?? 0) - (a.escalationCount ?? 0);
        if (countDiff !== 0) return countDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      
      setComplaints(escalatedOnly);
    } catch (e: unknown) {
      const errorMsg = e instanceof Error ? e.message : t('superAdminComplaints.fetchError');
      console.error('Error fetching escalated complaints:', errorMsg);
      message.error(errorMsg);
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchFaculty = async () => {
    try {
      const data = await getApprovedFaculty();
      setFaculty(data || []);
    } catch (e: unknown) {
      console.error("Error fetching faculty:", e);
      const errorMsg = e instanceof Error ? e.message : t('superAdminComplaints.fetchFacultyError');
      message.error(errorMsg);
      setFaculty([]);
    }
  };

  const handleReassign = async () => {
    if (!assignedFaculty) {
      message.error(t('superAdminComplaints.selectFacultyError'));
      return;
    }
    if (!reassignModal) return;

    try {
      setReassigning(true);
      await reassignEscalatedComplaint(reassignModal.id, assignedFaculty, superAdminNote || undefined);
      message.success(t('superAdminComplaints.reassignSuccess'));
      setReassignModal(null);
      setAssignedFaculty(null);
      setSuperAdminNote('');
      setSelected(null);
      await fetchComplaints();
    } catch (e: unknown) {
      const errorMsg = e instanceof Error ? e.message : t('superAdminComplaints.reassignError');
      message.error(errorMsg);
    } finally {
      setReassigning(false);
    }
  };

  // Filter by search
  const filtered = complaints.filter((c) => {
    const matchSearch = !search || 
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase()) ||
      c.studentRejectionMessage?.toLowerCase().includes(search.toLowerCase());
    
    return matchSearch;
  });
  const pagination = useClientPagination(filtered, search);

  const reassignmentFacultyOptions = faculty
    .filter((f) => f.approvalStatus === 'APPROVED')
    .filter((f) => f.id !== reassignModal?.assignedTo?.id)
    .map((f) => ({ label: `${f.name} (${f.email})`, value: f.id }));

  return (
    <PageTransition>
      <PageShell>
        <PageHeader
          variant="hero"
          icon={<ExclamationCircleOutlined />}
          title={t('superAdminComplaints.title')}
          description={t('superAdminComplaints.subtitle', { count: complaints.length })}
        />

        {/* Info banner for SuperAdmin */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-violet-50 dark:bg-violet-900/20 border border-purple-200 dark:border-purple-700 rounded-xl p-4 flex items-start gap-3"
        >
          <AlertOutlined className="text-violet-600 dark:text-violet-400 text-lg mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-violet-900 dark:text-violet-200 text-sm mb-1">{t('superAdminComplaints.bannerTitle')}</h3>
            <p className="text-xs text-purple-700 dark:text-purple-300 leading-relaxed">
              {t('superAdminComplaints.bannerDesc')}
            </p>
          </div>
        </motion.div>

        {/* Search */}
        <div className="relative w-full sm:max-w-sm">
          <SearchOutlined className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('superAdminComplaints.searchPlaceholder')}
            className="w-full rounded-xl border-2 bg-card pl-9 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500"
          />
        </div>

        {/* List */}
        {loading ? (
          <div className="grid grid-cols-1 gap-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="rounded-2xl border bg-card p-4 shadow-sm">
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
          <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border-2 border-dashed bg-card">
            <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mb-3">
              <FileTextOutlined className="text-4xl text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold text-foreground mb-1">{t('superAdminComplaints.emptyTitle')}</p>
            <p className="text-xs text-muted-foreground">{t('superAdminComplaints.emptyDesc')}</p>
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
                      <span className={`mt-1.5 shrink-0 ${dotClass(st.tone)}`} />
                      <p className="font-semibold text-sm text-foreground min-w-0 flex-1 truncate">{c.title}</p>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {t('common.roomBlock', { room: c.classroomNumber, block: c.block })}
                      {c.category && ` · ${labels.category(c.category)}`}
                    </p>
                    {c.assignedTo ? (
                      <p className="text-xs text-muted-foreground mt-0.5">{t('superAdminComplaints.assignedTo', { name: c.assignedTo.name })}</p>
                    ) : c.status === 'ESCALATED_TO_SUPERADMIN' ? (
                      <p className="text-xs font-medium text-amber-700 dark:text-amber-300 mt-0.5">
                        {t('superAdminComplaints.unassignedWaiting')}
                      </p>
                    ) : null}
                    {c.escalationCount ? (
                      <p className="text-xs text-red-600 dark:text-red-400 font-medium mt-1">
                        <ExclamationCircleOutlined className="mr-1" aria-hidden="true" />
                        {t('superAdminComplaints.rejectedTimes', { count: c.escalationCount })}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:ml-auto sm:justify-end">
                    <span className={badgeClass(st.tone)}>{labels.status(c.status, st.label)}</span>
                    <span className="text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleDateString()}</span>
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
          {selected && !reassignModal ? (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 h-full"
                onClick={() => setSelected(null)}
              />
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                className="fixed right-0 top-0 h-full w-full max-w-md border-l border-border shadow-2xl z-50 overflow-y-auto bg-background"
              >
                <div className="sticky top-0 border-b border-border px-6 py-4 flex items-center justify-between z-10 bg-card">
                  <h2 className="font-bold text-foreground text-base truncate pr-4">{selected.title}</h2>
                  <button
                    onClick={() => setSelected(null)}
                    className="h-8 w-8 rounded-xl bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                  >
                    <CloseOutlined style={{ fontSize: 14 }} />
                  </button>
                </div>
                <div className="p-6 space-y-5 bg-card">
                  {/* Status + category pills */}
                  <div className="flex gap-2 flex-wrap">
                    {(() => {
                      const st = (COMPLAINT_STATUS[selected.status] ?? COMPLAINT_STATUS.RESOLVED);
                      return (
                        <span className={badgeClass(st.tone)}>{labels.status(selected.status, st.label)}</span>
                      );
                    })()}
                    <span className="rounded-full px-3 py-1 text-xs font-semibold bg-muted text-muted-foreground">{t('common.room')} {selected.classroomNumber}</span>
                    <span className="rounded-full px-3 py-1 text-xs font-semibold bg-muted text-muted-foreground">{t('common.blockName', { block: selected.block })}</span>
                    {selected.category && (
                      <span className="rounded-full px-3 py-1 text-xs font-semibold bg-cyan-100 text-primary dark:bg-cyan-900/20 dark:text-primary">{labels.category(selected.category)}</span>
                    )}
                    {selected.escalationCount ? (
                      <span className="rounded-full px-3 py-1 text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-700">
                        {t('superAdminComplaints.escalationBadge', { count: selected.escalationCount })}
                      </span>
                    ) : null}
                  </div>

                  {/* Description */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">{t('superAdminComplaints.description')}</p>
                    <p className="text-sm text-foreground leading-relaxed">{selected.description}</p>
                  </div>

                  {/* Rejection Reason */}
                  {/* {selected.studentRejectionMessage && (
                    <div className="rounded-xl border border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/40/20 p-4">
                      <p className="text-xs font-semibold text-red-700 dark:text-red-400 uppercase tracking-wide mb-2">Student Rejection Reason</p>
                      <p className="text-sm text-foreground">{selected.studentRejectionMessage}</p>
                    </div>
                  )} */}

                  {/* Raised by */}
                  <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{t('superAdminComplaints.raisedBy')}</p>
                    <p className="text-sm font-medium text-foreground">{selected.raisedBy?.name || t('superAdminComplaints.unknown')}</p>
                    <p className="text-xs text-muted-foreground">{selected.raisedBy?.email || 'N/A'}</p>
                    {selected.raisedBy?.studentProfile && (
                      <p className="text-xs text-muted-foreground">{selected.raisedBy.studentProfile.department} · {selected.raisedBy.studentProfile.branch}</p>
                    )}
                  </div>

                  {/* Current Faculty Assignment */}
                  {selected.assignedTo ? (
                    <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{t('superAdminComplaints.currentAssignment')}</p>
                      <p className="text-sm font-medium text-foreground">{selected.assignedTo.name}</p>
                      <p className="text-xs text-muted-foreground">{selected.assignedTo.email}</p>
                      {selected.assignedTo.facultyProfile && (
                        <p className="text-xs text-muted-foreground">{selected.assignedTo.facultyProfile.department}</p>
                      )}
                    </div>
                  ) : selected.status === 'ESCALATED_TO_SUPERADMIN' ? (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-900/20 p-4">
                      <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                        {t('superAdminComplaints.unassignedYourAction')}
                      </p>
                    </div>
                  ) : null}

                  <ComplaintHistory
                    assignmentHistory={selected.assignmentHistory}
                    rejectionHistory={selected.rejectionHistory}
                    createdAt={selected.createdAt}
                  />

                  {/* Resolution note from previous attempt */}
                  {selected.resolutionHistory?.length ? (
                    <ResolutionHistory attempts={selected.resolutionHistory} />
                  ) : selected.resolutionNote ? (
                    <ResolutionNoteBlock note={selected.resolutionNote} title={t('superAdminComplaints.previousAttempt')} variant="warning" />
                  ) : null}

                  <p className="text-xs text-muted-foreground">{t('superAdminComplaints.created', { date: new Date(selected.createdAt).toLocaleDateString() })}</p>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2 flex-wrap">
                    {(selected.escalationCount ?? 0) > 0 &&
                    ['RAISED', 'ASSIGNED', 'ESCALATED_TO_SUPERADMIN'].includes(selected.status) ? (
                      <button
                        onClick={() => {
                          setReassignModal(selected);
                          setAssignedFaculty(null);
                        }}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-linear-to-r from-purple-600 via-indigo-600 to-blue-600 text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer shadow-md shadow-purple-600/20"
                      >
                        <UserSwitchOutlined /> {t('superAdminComplaints.reassignButton')}
                      </button>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            </>
          ) : null}
        </AnimatePresence>

        {/* Reassign Modal */}
        <Modal
          open={!!reassignModal}
          onCancel={() => {
            setReassignModal(null);
            setAssignedFaculty(null);
            setSuperAdminNote('');
          }}
          title={t('superAdminComplaints.modalTitle')}
          onOk={handleReassign}
          okText={t('superAdminComplaints.modalOk')}
          cancelText={t('common.cancel')}
          confirmLoading={reassigning}
          okButtonProps={{ className: 'rounded-lg' }}
          cancelButtonProps={{ className: 'rounded-lg' }}
          width={550}
        >
          <div className="space-y-4">
            <p className="mb-3">{t('superAdminComplaints.modalIntro')} <strong>{reassignModal?.title}</strong></p>
            
            <div>
              <label className="block text-sm font-medium mb-2">{t('superAdminComplaints.selectFacultyLabel')} <span className="text-red-500">*</span></label>
              <Select
                value={assignedFaculty ?? undefined}
                onValueChange={setAssignedFaculty}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t('superAdminComplaints.selectFacultyPlaceholder')} />
                </SelectTrigger>
                <SelectContent className="z-[1100]">
                  {reassignmentFacultyOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {reassignModal?.assignedTo?.id && reassignmentFacultyOptions.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  {t('superAdminComplaints.noOtherFaculty')}
                </p>
              ) : null}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">{t('superAdminComplaints.notesLabel')}</label>
              <Input.TextArea
                rows={4}
                value={superAdminNote}
                onChange={(e) => setSuperAdminNote(e.target.value)}
                placeholder={t('superAdminComplaints.notesPlaceholder')}
              />
            </div>

            {/* {reassignModal?.studentRejectionMessage && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-3">
                <p className="text-xs font-semibold text-red-700 dark:text-red-400 uppercase mb-2">Student's Rejection Reason</p>
                <p className="text-sm text-foreground">{reassignModal.studentRejectionMessage}</p>
              </div>
            )} */}
          </div>
        </Modal>
      </PageShell>
    </PageTransition>
  );
};

export default SuperAdminComplaints;
