import {
  approveAnswerDraft,
  deleteAnswer,
  editAnswer,
  generateAnswerDraft,
  getAnswerDraft,
  getDoubtById,
  moderateAnswer,
  postAnswer,
  rejectAnswerDraft,
  upvoteDoubt,
  type AnswerDraft,
} from '@/api/faculty';
import PageTransition from '@/components/animated/PageTransition';
import { Badge } from "@/components/app/PageShell";
import { DOUBT_STATUS } from "@/lib/statusStyles";
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select as RadixSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { Doubt } from '@/types';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  HistoryOutlined,
  LikeOutlined,
  MessageOutlined,
  RobotOutlined,
  SafetyOutlined
} from '@ant-design/icons';
import { Alert, Avatar, Button, Card, Empty, Input, message, Modal, Tag, Tooltip } from 'antd';
import { motion } from 'framer-motion';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { PostBody } from '@/components/content/PostBody';
import { TagChipList } from '@/components/tags/TagChip';
import { AttachmentList } from '@/components/attachments/AttachmentList';
import { AttachmentUploader } from '@/components/attachments/AttachmentUploader';
const RichTextEditor = lazy(() => import('@/components/content/RichTextEditor'));
const RICH_TEXT_FORMAT = 'HTML' as const;
import { plainTextLength } from '@/lib/codeBlocks';
import { withoutInlineImages } from '@/lib/inlineImages';

const { TextArea } = Input;

const approvalColors: Record<string, string> = { PENDING: 'gold', APPROVED: 'green', REJECTED: 'red' };

const FacultyDoubtDetail = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isApproved = user?.approvalStatus === 'APPROVED';
  const [doubt, setDoubt] = useState<Doubt | null>(null);
  const [loading, setLoading] = useState(false);
  const [answerText, setAnswerText] = useState('');
  const [answerFiles, setAnswerFiles] = useState<string[]>([]);
  const [answerUploaderKey, setAnswerUploaderKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const [editedAnswerText, setEditedAnswerText] = useState('');
  const [answerModerationModalOpen, setAnswerModerationModalOpen] = useState(false);
  const [answerModerationSubmitting, setAnswerModerationSubmitting] = useState(false);
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);
  const [doubtUpvoteLoading, setDoubtUpvoteLoading] = useState(false);
  // CC-12: AI draft awaiting review. Null is the normal state, not an error.
  const [draft, setDraft] = useState<AnswerDraft | null>(null);
  const [draftText, setDraftText] = useState('');
  const [draftBusy, setDraftBusy] = useState(false);
  const [draftSourcesOpen, setDraftSourcesOpen] = useState(false);
  const [answerModerationForm, setAnswerModerationForm] = useState({
    approvalStatus: 'APPROVED' as 'APPROVED' | 'REJECTED',
    moderationNote: '',
  });

  const fetchDoubt = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await getDoubtById(id);
      setDoubt(data);
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('doubtDetail.fetchError'));
      navigate('/faculty/doubts');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, t]);

  useEffect(() => {
    void fetchDoubt();
  }, [fetchDoubt]);

  /** CC-12: load any pending AI draft. Failure is silent — see getAnswerDraft. */
  const fetchDraft = async () => {
    if (!id) return;
    const found = await getAnswerDraft(id);
    setDraft(found);
    setDraftText(found?.content ?? '');
  };

  useEffect(() => {
    void fetchDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleGenerateDraft = async () => {
    if (!id) return;
    try {
      setDraftBusy(true);
      const result = await generateAnswerDraft(id);
      if (result.created) {
        await fetchDraft();
        message.success(t('doubtDetail.aiDraftGenerated'));
      } else {
        // Usually "no grounding material found" — the feature working as
        // designed rather than a failure.
        message.info(result.reason ?? t('doubtDetail.aiDraftUnavailable'));
      }
    } finally {
      setDraftBusy(false);
    }
  };

  /**
   * Approve the draft. Sends whatever is on screen, so edits are preserved and
   * the backend can record whether the text was changed at all.
   */
  const handleApproveDraft = async () => {
    if (!id || draftText.trim().length < 10) {
      message.warning(t('doubtDetail.answerMinWarning'));
      return;
    }
    try {
      setDraftBusy(true);
      const result = await approveAnswerDraft(id, draftText);
      message.success(
        result.editedOnApproval
          ? t('doubtDetail.aiDraftPublishedEdited')
          : t('doubtDetail.aiDraftPublished'),
      );
      setDraft(null);
      setDraftText('');
      fetchDoubt();
    } catch {
      message.error(t('doubtDetail.aiDraftPublishError'));
    } finally {
      setDraftBusy(false);
    }
  };

  const handleRejectDraft = async () => {
    if (!id) return;
    try {
      setDraftBusy(true);
      await rejectAnswerDraft(id);
      message.success(t('doubtDetail.aiDraftRejected'));
      setDraft(null);
      setDraftText('');
    } catch {
      message.error(t('doubtDetail.aiDraftRejectError'));
    } finally {
      setDraftBusy(false);
    }
  };

  const handlePostAnswer = async () => {
    if (plainTextLength(answerText) === 0) {
      message.warning(t('doubtDetail.enterAnswerWarning'));
      return;
    }
    if (plainTextLength(answerText) < 10) {
      message.warning(t('doubtDetail.answerMinWarning'));
      return;
    }
    if (!id) return;

    try {
      setSubmitting(true);
      await postAnswer(id, answerText.trim(), answerFiles, RICH_TEXT_FORMAT);
      message.success(t('doubtDetail.answerPosted'));
      setAnswerText('');
      setAnswerFiles([]);
      setAnswerUploaderKey((key) => key + 1);
      fetchDoubt(); // Refresh to show new answer
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('doubtDetail.answerPostError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditAnswer = async (answerId: string) => {
    if (plainTextLength(editedAnswerText) < 10) {
      message.warning(t('doubtDetail.answerMinWarning'));
      return;
    }

    try {
      await editAnswer(answerId, editedAnswerText);
      message.success(t('doubtDetail.answerUpdated'));
      setEditingAnswerId(null);
      setEditedAnswerText('');
      fetchDoubt();
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('doubtDetail.answerUpdateError'));
    }
  };

  const handleDeleteAnswer = async (answerId: string) => {
    Modal.confirm({
      title: t('doubtDetail.deleteAnswerTitle'),
      content: t('doubtDetail.deleteAnswerContentPerm'),
      okText: t('doubtDetail.deleteConfirm'),
      okType: 'danger',
      onOk: async () => {
        try {
          await deleteAnswer(answerId);
          message.success(t('doubtDetail.answerDeleted'));
          fetchDoubt();
        } catch (error) {
          message.error(error instanceof Error ? error.message : t('doubtDetail.answerDeleteError'));
        }
      },
    });
  };

  const openAnswerModerationModal = (
    answerId: string,
    approvalStatus: 'APPROVED' | 'REJECTED',
    currentNote?: string | null,
  ) => {
    setSelectedAnswerId(answerId);
    setAnswerModerationForm({
      approvalStatus,
      moderationNote: currentNote || '',
    });
    setAnswerModerationModalOpen(true);
  };

  const handleModerateAnswer = async () => {
    if (!selectedAnswerId) return;

    try {
      setAnswerModerationSubmitting(true);
      await moderateAnswer(selectedAnswerId, {
        approvalStatus: answerModerationForm.approvalStatus,
        moderationNote: answerModerationForm.moderationNote.trim() || undefined,
      });
      message.success(
        answerModerationForm.approvalStatus === 'APPROVED'
          ? t('doubtDetail.answerApproved')
          : t('doubtDetail.answerRejected'),
      );
      setAnswerModerationModalOpen(false);
      setSelectedAnswerId(null);
      fetchDoubt();
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('doubtDetail.moderateError'));
    } finally {
      setAnswerModerationSubmitting(false);
    }
  };

  const handleDoubtUpvote = async () => {
    if (!id) return;
    try {
      setDoubtUpvoteLoading(true);
      await upvoteDoubt(id);
      await fetchDoubt();
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('doubtDetail.upvoteToggleError'));
    } finally {
      setDoubtUpvoteLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 60) return t('doubtDetail.minsAgo', { count: diffMins });
    if (diffMins < 1440) return t('doubtDetail.hoursAgo', { count: Math.floor(diffMins / 60) });
    if (diffMins < 10080) return t('doubtDetail.daysAgo', { count: Math.floor(diffMins / 1440) });
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <PageTransition>
        <div className="space-y-4">
          <Card className="rounded-2xl">
            <div className="space-y-3">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
            </div>
          </Card>
          {Array.from({ length: 2 }).map((_, idx) => (
            <Card key={idx} className="rounded-xl">
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-10/12" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </Card>
          ))}
        </div>
      </PageTransition>
    );
  }

  if (!doubt) {
    return (
      <PageTransition>
        <Empty description={t('doubtDetail.notFound')} />
      </PageTransition>
    );
  }

  const sortedAnswers = [...(doubt.answers || [])].sort((a, b) => {
    if (a.isAccepted !== b.isAccepted) return a.isAccepted ? -1 : 1;
    if (a.isVerified !== b.isVerified) return a.isVerified ? -1 : 1;
    return b.upvotes - a.upvotes;
  });
  const canPostAnswer = isApproved;

  return (
    <PageTransition>
      <div className="space-y-6">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/faculty/doubts')}>
          {t('doubtDetail.backToDoubts')}
        </Button>

        <Card className="rounded-2xl">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between sm:items-start mb-4">
            <h1 className="text-2xl font-bold text-foreground wrap-break-word">{doubt.title}</h1>
            <div className="flex flex-wrap gap-2">
              <Badge tone={(DOUBT_STATUS[doubt.status] ?? DOUBT_STATUS.OPEN).tone}>{t(`doubtStatus.${doubt.status}`, { defaultValue: (DOUBT_STATUS[doubt.status] ?? DOUBT_STATUS.OPEN).label })}</Badge>
            </div>
          </div>

          <PostBody content={doubt.description} format={doubt.descriptionFormat} className="mb-4" />

          <div className="flex gap-2 mb-4 flex-wrap">
            <Badge tone="escalate">{doubt.subject}</Badge>
            <Tag>{t('doubtDetail.sem', { semester: doubt.semester })}</Tag>
            <TagChipList
              labels={doubt.labels}
              labelsNormalized={doubt.labelsNormalized}
            />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground pt-4 border-t">
            <span className="flex items-center gap-1"><EyeOutlined /> {t('doubtDetail.views', { count: doubt.views })}</span>
            <span className="flex items-center gap-1"><MessageOutlined /> {t('doubtDetail.answersCount', { count: doubt.answerCount })}</span>
            <Tooltip title={t('doubtDetail.upvoteDoubt')}>
              <Button
                icon={<LikeOutlined />}
                type={doubt.isUpvotedByUser ? 'primary' : 'default'}
                size="small"
                loading={doubtUpvoteLoading}
                onClick={handleDoubtUpvote}
                className="!px-2"
              >
                {doubt.upVoteCount}
              </Button>
            </Tooltip>
            <span>{t('doubtDetail.postedBy', { name: doubt.postedBy.name || doubt.postedBy.userID })}</span>
            <span>{formatDate(doubt.createdAt)}</span>
            {doubt.editHistory && doubt.editHistory.length > 0 && (
              <Tooltip title={t('doubtDetail.editedTimes', { count: doubt.editHistory.length })}>
                <HistoryOutlined className="text-orange-500" />
              </Tooltip>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold">
            {sortedAnswers.length === 1
              ? t('doubtDetail.answerHeadingOne', { count: sortedAnswers.length })
              : t('doubtDetail.answerHeadingMany', { count: sortedAnswers.length })}
          </h2>

          {sortedAnswers.length === 0 ? (
            <Empty description={t('doubtDetail.noAnswersYet')} />
          ) : (
            sortedAnswers.map((answer, i) => {
              const isMyAnswer = user && answer.answeredBy.id === user.id;
              const isEditing = editingAnswerId === answer.id;

              return (
                <motion.div
                  key={answer.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className={`rounded-xl ${answer.isAccepted ? 'border-green-500 border-2' : ''}`}>
                    {isEditing ? (
                      <div className="space-y-4 flex flex-col gap-2.5">
                        {answer.contentFormat === 'HTML' ? (
                          <Suspense fallback={<Skeleton className="h-[220px] w-full rounded-md" />}>
                            <RichTextEditor
                              value={editedAnswerText}
                              onChange={setEditedAnswerText}
                              placeholder={t('doubtDetail.editAnswerPlaceholder')}
                              imageEntity="ANSWER"
                            />
                          </Suspense>
                        ) : (
                          <TextArea
                            value={editedAnswerText}
                            onChange={(e) => setEditedAnswerText(e.target.value)}
                            rows={6}
                            placeholder={t('doubtDetail.editAnswerPlaceholder')}
                          />
                        )}
                        <div className="flex gap-2">
                          <Button type="primary" onClick={() => handleEditAnswer(answer.id)}>{t('doubtDetail.saveChanges')}</Button>
                          <Button onClick={() => {
                            setEditingAnswerId(null);
                            setEditedAnswerText('');
                          }}>
                            {t('common.cancel')}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1">
                        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-start">
                          <div className="min-w-0 flex-1">
                            <PostBody content={answer.content} format={answer.contentFormat} />
                            <AttachmentList
                              attachments={withoutInlineImages(answer.attachments, answer.content)}
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-start gap-2 sm:flex-col sm:items-end sm:justify-start shrink-0">
                            {/* <span className="text-lg font-semibold">{answer.upvotes}</span> */}
                            {answer.isAccepted && (
                              <Tag color="green" icon={<CheckCircleOutlined />}>{t('doubtDetail.accepted')}</Tag>
                            )}
                            {/* Verify control removed from UI per request; verification logic unchanged on backend */}
                          </div>
                        </div>
                        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-muted-foreground">
                            <Avatar size="small">{(answer.answeredBy.name || answer.answeredBy.userID || 'U')[0]}</Avatar>
                            <span className="font-medium wrap-break-word">
                              {answer.answeredBy.name || answer.answeredBy.userID}
                              &nbsp;&nbsp;&nbsp;
                              {answer.answeredBy.role === 'FACULTY' && <Tag color="gold" className="ml-2">{t('doubtDetail.facultyTag')}</Tag>}
                            </span>
                            <span>{formatDate(answer.createdAt)}</span>
                            {answer.editHistory && answer.editHistory.length > 0 && (
                              <Tooltip title={t('doubtDetail.editedTimes', { count: answer.editHistory.length })}>
                                <span className="text-muted-foreground">{t('doubtDetail.edited')}</span>
                              </Tooltip>
                            )}
                            {answer.aiAssisted && (
                              <Tag color="purple" icon={<RobotOutlined />}>{t('doubtDetail.aiAnswer')}</Tag>
                            )}
                            {answer.isVerified && (
                              <Tag color="blue" icon={<SafetyOutlined />}>{t('doubtDetail.verified')}</Tag>
                            )}
                            {answer.approvalStatus !== 'APPROVED' && (
                              <Tag color={approvalColors[answer.approvalStatus] || 'gold'}>
                                {answer.approvalStatus === 'PENDING' ? t('doubtDetail.pendingReview') : t('doubtDetail.rejected')}
                              </Tag>
                            )}
                            {answer.moderatedBy && (
                              <span>
                                {t('doubtDetail.moderatedBy', { name: answer.moderatedBy.name || answer.moderatedBy.userID })}
                                {answer.moderatedAt ? ` · ${formatDate(answer.moderatedAt)}` : ''}
                              </span>
                            )}
                          </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {answer.answeredBy.role !== 'FACULTY' && answer.approvalStatus === 'PENDING' && (
                                <>
                                  <Button size="small" type="primary" onClick={() => openAnswerModerationModal(answer.id, 'APPROVED', answer.moderationNote)}>
                                    {t('doubtDetail.approve')}
                                  </Button>
                                  <Button size="small" danger onClick={() => openAnswerModerationModal(answer.id, 'REJECTED', answer.moderationNote)}>
                                    {t('doubtDetail.reject')}
                                  </Button>
                                </>
                              )}
                              {answer.answeredBy.role !== 'FACULTY' &&
                                answer.approvalStatus !== 'PENDING' &&
                                answer.moderatedBy?.id === user?.id && (
                                <Button
                                  size="small"
                                  onClick={() =>
                                    openAnswerModerationModal(
                                      answer.id,
                                      answer.approvalStatus as 'APPROVED' | 'REJECTED',
                                      answer.moderationNote,
                                    )
                                  }
                                >
                                  {t('doubtDetail.updateModeration')}
                                </Button>
                              )}
                              {isMyAnswer && (
                                <>
                                  <Button
                                    icon={<EditOutlined />}
                                    size="small"
                                    disabled={!isApproved}
                                    onClick={() => {
                                      setEditingAnswerId(answer.id);
                                      setEditedAnswerText(answer.content);
                                    }}
                                  >
                                    {t('doubtDetail.edit')}
                                  </Button>
                                  <Button
                                    icon={<DeleteOutlined />}
                                    size="small"
                                    danger
                                    disabled={!isApproved}
                                    onClick={() => handleDeleteAnswer(answer.id)}
                                  >
                                    {t('doubtDetail.delete')}
                                  </Button>
                                </>
                              )}
                            </div>
                        </div>
                        {answer.moderationNote && (
                          <div
                            className={`mt-2 rounded-lg px-3 py-2 text-xs ${
                              answer.approvalStatus === 'REJECTED'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-accent text-blue-800'
                            }`}
                          >
                            <span className="font-medium">{t('doubtDetail.moderationNote')}</span> {answer.moderationNote}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                </motion.div>
              );
            })
          )}
        </div>

        {/* CC-12: AI-drafted answer awaiting review. Faculty only — students
            never see this, and nothing publishes until approved here. */}
        {draft && (
          <Card className="rounded-2xl border-amber-300 bg-amber-50/40">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <RobotOutlined /> {t('doubtDetail.aiDraftTitle')}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {draft.sources.length > 0
                    ? t('doubtDetail.aiDraftGrounded', { count: draft.sources.length })
                    : t('doubtDetail.aiDraftUngrounded')}
                </p>
              </div>
              <Tag color="orange">{t('doubtDetail.aiDraftHiddenTag')}</Tag>
            </div>

            <Alert
              type="warning"
              showIcon
              className="rounded-xl mb-3"
              message={t('doubtDetail.aiDraftAlertTitle')}
              description={t('doubtDetail.aiDraftAlertDesc')}
            />

            <TextArea
              rows={8}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              maxLength={4000}
              showCount
              disabled={!canPostAnswer || draftBusy}
            />

            {draft.sources.length > 0 && (
              <div className="mt-3">
                <Button
                  type="link"
                  size="small"
                  className="px-0"
                  onClick={() => setDraftSourcesOpen((open) => !open)}
                >
                  {draftSourcesOpen
                    ? t('doubtDetail.aiDraftHideSources', { count: draft.sources.length })
                    : t('doubtDetail.aiDraftShowSources', { count: draft.sources.length })}
                </Button>
                {draftSourcesOpen && (
                  <div className="mt-2 space-y-2">
                    {draft.sources.map((source) => (
                      <div
                        key={source.answerId}
                        className="rounded-xl bg-white/70 border border-amber-200 p-3"
                      >
                        <p className="text-xs font-medium text-muted-foreground">
                          {t('doubtDetail.aiDraftSourceReply', { title: source.doubtTitle })}
                        </p>
                        <p className="text-sm text-foreground mt-1">
                          {source.excerpt}…
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                type="primary"
                onClick={handleApproveDraft}
                loading={draftBusy}
                disabled={!canPostAnswer || draftText.trim().length < 10}
              >
                {t('doubtDetail.aiDraftPublish')}
              </Button>
              <Button onClick={handleRejectDraft} disabled={draftBusy}>
                {t('doubtDetail.aiDraftReject')}
              </Button>
              <span className="text-xs text-muted-foreground self-center ml-1">
                {draft.model}
              </span>
            </div>
          </Card>
        )}

        <Card className="rounded-2xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold">{t('doubtDetail.yourAnswer')}</h3>
            {/* Keep generation in the faculty detail view; an existing answer
                should not prevent a faculty member from requesting a draft. */}
            {!draft && canPostAnswer && (
              <Button
                size="small"
                icon={<RobotOutlined />}
                onClick={handleGenerateDraft}
                loading={draftBusy}
              >
                {t('doubtDetail.aiDraftSuggest')}
              </Button>
            )}
          </div>
          {!isApproved && (
            <Alert
              type="warning"
              icon={<ClockCircleOutlined />}
              showIcon
              message={t('common.pendingApprovalTitle')}
              description={t('doubtDetail.pendingPostAnswers')}
              className="rounded-xl"
            />
          )}
          <Suspense fallback={<Skeleton className="h-[220px] w-full rounded-md" />}>
            <RichTextEditor
              value={answerText}
              onChange={setAnswerText}
              placeholder={t('doubtDetail.answerPlaceholderFaculty')}
              disabled={!canPostAnswer || submitting}
              imageEntity="ANSWER"
            />
          </Suspense>
          <div className="mt-3">
            <AttachmentUploader
              key={answerUploaderKey}
              entityType="ANSWER"
              onChange={setAnswerFiles}
              disabled={!canPostAnswer || submitting}
            />
          </div>
          <div className="mt-3">
            <Button
              onClick={handlePostAnswer}
              loading={submitting}
              disabled={plainTextLength(answerText) < 10 || !canPostAnswer}
            >
              {t('doubtDetail.postAnswer')}
            </Button>
          </div>
        </Card>

        <Modal
          open={answerModerationModalOpen}
          onCancel={() => {
            setAnswerModerationModalOpen(false);
            setSelectedAnswerId(null);
          }}
          title={t('doubtDetail.moderationModalTitle')}
          onOk={handleModerateAnswer}
          okText={t('doubtDetail.moderationUpdateOk')}
          okButtonProps={{ danger: answerModerationForm.approvalStatus === 'REJECTED' }}
          confirmLoading={answerModerationSubmitting}
        >
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">{t('doubtDetail.decisionLabel')}</label>
              <RadixSelect
                value={answerModerationForm.approvalStatus}
                onValueChange={(value) =>
                  setAnswerModerationForm((prev) => ({
                    ...prev,
                    approvalStatus: value as 'APPROVED' | 'REJECTED',
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="z-[1100]">
                  <SelectItem value="APPROVED">{t('doubtDetail.approve')}</SelectItem>
                  <SelectItem value="REJECTED">{t('doubtDetail.reject')}</SelectItem>
                </SelectContent>
              </RadixSelect>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">{t('doubtDetail.moderationNoteLabel')}</label>
              <TextArea
                rows={3}
                value={answerModerationForm.moderationNote}
                onChange={(e) =>
                  setAnswerModerationForm((prev) => ({
                    ...prev,
                    moderationNote: e.target.value,
                  }))
                }
                placeholder={t('doubtDetail.moderationNotePlaceholder')}
              />
            </div>
          </div>
        </Modal>
      </div>
    </PageTransition>
  );
};

export default FacultyDoubtDetail;
