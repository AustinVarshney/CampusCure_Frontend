import {
  CommonDoubtsWindow,
  CommonDoubtTopic,
  getCommonAcademicDoubts,
  getDoubts,
  getSimilarDoubtSuggestions,
  getStudentPostingSettings,
  postDoubt,
  readDoubtFromImage,
  SimilarDoubtSuggestion,
} from '@/api/student';
import PageTransition from '@/components/animated/PageTransition';
import { DOUBT_STATUS } from "@/lib/statusStyles";
import { Badge, PageHeader, PageShell } from "@/components/app/PageShell";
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
import { ClockCircleOutlined, QuestionCircleOutlined, EyeOutlined, MessageOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Alert, Button, Checkbox, Empty, Input, message, Modal, Tag } from 'antd';
import { motion } from 'framer-motion';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { stripCodeBlocks, plainTextLength, htmlToPlainText } from '@/lib/codeBlocks';
const RichTextEditor = lazy(() => import('@/components/content/RichTextEditor'));
const RICH_TEXT_FORMAT = 'HTML' as const;
import { TagChipList } from '@/components/tags/TagChip';
import { TagInput } from '@/components/tags/TagInput';
import { BookmarkButton } from '@/components/bookmarks/BookmarkButton';
import PaginationControls from '@/components/app/PaginationControls';
import { AttachmentUploader } from '@/components/attachments/AttachmentUploader';
import { useClientPagination } from '@/hooks/useClientPagination';


const doubtSchema = z.object({
  title: z.string().trim().min(10, 'Title must be at least 10 characters').max(200, 'Title too long'),
  // CC-23: the editor produces HTML, so a raw length check would measure
  // markup. <p></p> is seven characters of nothing.
  description: z
    .string()
    .refine((value) => plainTextLength(value) >= 20, 'Description must be at least 20 characters')
    .refine((value) => plainTextLength(value) <= 2000, 'Description too long'),
  subject: z.string().trim().min(1, 'Subject is required'),
  semester: z.number().min(1, 'Semester must be 1-8').max(8),
  labels: z.array(z.string()).optional(),
});

const fallbackDoubtSubjects = ['DSA', 'DBMS', 'OS', 'NETWORKS'];
type DoubtTab = 'doubts' | 'my-doubts' | 'subjectwise-doubts';

const parseTab = (tabValue: string | null): DoubtTab => {
  if (tabValue === 'common-doubts' || tabValue === 'subjectwise-doubts') {
    return 'subjectwise-doubts';
  }
  if (tabValue === 'my-doubts' || tabValue === 'doubts') {
    return tabValue;
  }
  return 'doubts';
};

/**
 * Debounce for duplicate-doubt suggestions.
 *
 * Raised from 350ms in CC-11: the endpoint now embeds the query through a
 * free-tier provider, so each keystroke burst that slips through costs a real
 * API call. 600ms still feels responsive while typing a title.
 */
const SUGGESTION_DEBOUNCE_MS = 600;

const DoubtCommunity = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isApproved = user?.approvalStatus === 'APPROVED';
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<DoubtTab>(() => parseTab(searchParams.get('tab')));
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);
  const [askModal, setAskModal] = useState(false);
  const [newDoubt, setNewDoubt] = useState({ title: '', description: '', subject: '', semester: '', labels: [] as string[] });
  const [filterSuggestionsBySubject, setFilterSuggestionsBySubject] = useState(true);
  // CC-24: ids of files already uploaded; the form never carries bytes.
  const [doubtFiles, setDoubtFiles] = useState<string[]>([]);
  const [doubtUploaderKey, setDoubtUploaderKey] = useState(0);
  // CC-50. `transcription` is non-null once a question has been read out of an
  // image, and carries the model that read it so the doubt records provenance.
  const [readingImage, setReadingImage] = useState(false);
  const [transcription, setTranscription] = useState<{ model: string } | null>(null);
  // CC-20: tag filter lives in the URL, so a filtered list is shareable and
  // survives a refresh. getAll gives the repeated ?tag= form the API expects.
  const activeTags = searchParams.getAll('tag');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [doubtSubjects, setDoubtSubjects] = useState<string[]>(fallbackDoubtSubjects);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [similarDoubts, setSimilarDoubts] = useState<SimilarDoubtSuggestion[]>([]);
  const [similarSearching, setSimilarSearching] = useState(false);
  const [commonWindow, setCommonWindow] = useState<CommonDoubtsWindow>('all');
  const [commonTopics, setCommonTopics] = useState<CommonDoubtTopic[]>([]);
  const [commonLoading, setCommonLoading] = useState(false);

  useEffect(() => {
    fetchPostingSettings();
  }, []);

  // Re-runs whenever the tag filter changes. Filtering happens server-side
  // against the GIN-indexed normalized column, not over an already-fetched
  // page, so it stays correct as the corpus grows.
  useEffect(() => {
    fetchDoubts(searchParams.getAll('tag'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  useEffect(() => {
    const nextTab = parseTab(searchParams.get('tab'));
    setActiveTab(nextTab);
  }, [searchParams]);

  useEffect(() => {
    if (activeTab !== 'subjectwise-doubts') {
      return;
    }

    void fetchCommonDoubts(commonWindow);
  }, [activeTab, commonWindow]);

  useEffect(() => {
    if (!askModal) {
      return;
    }

    void fetchPostingSettings();
  }, [askModal]);

  useEffect(() => {
    const onFocus = () => {
      void fetchPostingSettings();
    };

    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  useEffect(() => {
    if (!askModal) {
      setSimilarDoubts([]);
      setSimilarSearching(false);
      return;
    }

    const query = `${newDoubt.title} ${htmlToPlainText(newDoubt.description)}`.trim();
    if (query.length < 8) {
      setSimilarDoubts([]);
      setSimilarSearching(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setSimilarDoubts([]);
    setSimilarSearching(true);

    const timer = window.setTimeout(async () => {
      try {
        const suggestions = await getSimilarDoubtSuggestions(
          {
            query,
            subject: filterSuggestionsBySubject ? newDoubt.subject || undefined : undefined,
            limit: 5,
          },
          controller.signal,
        );

        if (!cancelled) {
          setSimilarDoubts(suggestions);
        }
      } catch {
        // Includes the abort case, where there is nothing to report.
        if (!cancelled) {
          setSimilarDoubts([]);
        }
      } finally {
        if (!cancelled) {
          setSimilarSearching(false);
        }
      }
    }, SUGGESTION_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      // Abort the request itself, not just its result. Since CC-11 each call may
      // embed the query through a rate-limited free-tier provider, so letting a
      // superseded request finish spends quota on an answer nobody reads.
      controller.abort();
    };
  }, [askModal, newDoubt.title, newDoubt.description, newDoubt.subject, filterSuggestionsBySubject]);

  const fetchPostingSettings = async () => {
    try {
      setSubjectsLoading(true);
      const settings = await getStudentPostingSettings();
      setDoubtSubjects(
        settings.doubtSubjects.length > 0
          ? settings.doubtSubjects
          : fallbackDoubtSubjects,
      );
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('doubtCommunity.loadSubjectsError'));
    } finally {
      setSubjectsLoading(false);
    }
  };

  const fetchDoubts = async (tags: string[] = []) => {
    try {
      setLoading(true);
      const data = await getDoubts(tags.length > 0 ? { tags } : undefined);
      setDoubts(Array.isArray(data) ? data : []);
    } catch {
      message.error(t('doubtCommunity.fetchError'));
      setDoubts([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCommonDoubts = async (window: CommonDoubtsWindow) => {
    try {
      setCommonLoading(true);
      const data = await getCommonAcademicDoubts(window);
      setCommonTopics(data.topics);
    } catch (error) {
      message.error(error instanceof Error ? error.message : t('doubtCommunity.fetchCommonError'));
    } finally {
      setCommonLoading(false);
    }
  };

  const changeTab = (tab: DoubtTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const jumpToFilteredDoubts = (topic: CommonDoubtTopic) => {
    setSubjectFilter(topic.label);
    setSearch('');
    changeTab('doubts');
  };

  const q = search.trim().toLowerCase();
  /** Toggle a tag in the URL. Adding one must narrow the list, never replace it. */
  const toggleTag = (tag: string) => {
    const next = new URLSearchParams(searchParams);
    const current = next.getAll('tag');
    next.delete('tag');
    const updated = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    updated.forEach((t) => next.append('tag', t));
    setSearchParams(next);
  };

  const clearTags = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('tag');
    setSearchParams(next);
  };

  const filtered = doubts.filter((d) => {
    const title = (d.title ?? '').toLowerCase();
    const desc = (d.description ?? '').toLowerCase();
    const matchSearch = !q || title.includes(q) || desc.includes(q);
    const matchSubject = !subjectFilter || d.subject === subjectFilter;
    const matchMyDoubt = activeTab !== 'my-doubts' || d.postedBy.id === user?.id;
    return matchSearch && matchSubject && matchMyDoubt;
  });
  const doubtPagination = useClientPagination(
    filtered,
    `${activeTab}:${search}:${subjectFilter ?? ''}:${searchParams.toString()}`,
  );
  const topicPagination = useClientPagination(commonTopics, commonWindow);

  const resetAskDoubtForm = () => {
    setNewDoubt({ title: '', description: '', subject: '', semester: '', labels: [] });
    setFilterSuggestionsBySubject(true);
    setDoubtFiles([]);
    setDoubtUploaderKey((k) => k + 1);
    setTranscription(null);
    setSimilarDoubts([]);
    setSimilarSearching(false);
    setFormErrors({});
  };

  const hasAskDoubtDraft = () =>
    newDoubt.title.trim().length > 0 ||
    plainTextLength(newDoubt.description) > 0 ||
    Boolean(newDoubt.subject) ||
    Boolean(newDoubt.semester) ||
    newDoubt.labels.length > 0 ||
    doubtFiles.length > 0 ||
    transcription !== null;

  const handleCloseAskModal = () => {
    if (!hasAskDoubtDraft()) {
      resetAskDoubtForm();
      setAskModal(false);
      return;
    }

    Modal.confirm({
      title: t('doubtCommunity.discardTitle'),
      content: t('doubtCommunity.discardContent'),
      okText: t('doubtCommunity.discardOk'),
      okButtonProps: { danger: true },
      cancelText: t('doubtCommunity.discardCancel'),
      centered: true,
      onOk: () => {
        resetAskDoubtForm();
        setAskModal(false);
      },
    });
  };

  const focusFirstAskDoubtError = (errors: Record<string, string>) => {
    const firstField = ['title', 'description', 'subject', 'semester'].find((field) => errors[field]);
    if (!firstField) return;

    window.setTimeout(() => {
      const field = document.getElementById(`ask-doubt-${firstField}`);
      field?.scrollIntoView({ behavior: 'smooth', block: 'center' });

      if (firstField === 'title') {
        field?.querySelector<HTMLInputElement>('input')?.focus();
      } else if (firstField === 'description') {
        field?.querySelector<HTMLElement>('[contenteditable="true"]')?.focus();
      } else {
        field?.querySelector<HTMLButtonElement>('button')?.focus();
      }
    }, 50);
  };

  const handleAsk = async () => {
    const result = doubtSchema.safeParse({ ...newDoubt, semester: Number(newDoubt.semester) || 0 });
    if (!result.success) {
      const e: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        const key = err.path[0] as string;
        if (key === 'title') {
          e[key] = err.code === 'too_small' ? t('doubtCommunity.errTitleShort') : t('doubtCommunity.errTitleLong');
        } else if (key === 'description') {
          e[key] = plainTextLength(newDoubt.description) < 20 ? t('doubtCommunity.errDescShort') : t('doubtCommunity.errDescLong');
        } else if (key === 'subject') {
          e[key] = t('doubtCommunity.errSubject');
        } else if (key === 'semester') {
          e[key] = t('doubtCommunity.errSemester');
        } else {
          e[key] = err.message;
        }
      });
      setFormErrors(e);
      focusFirstAskDoubtError(e);
      return;
    }

    if (!doubtSubjects.includes(result.data.subject)) {
      const e = { subject: t('doubtCommunity.subjectNotAllowed') };
      setFormErrors((prev) => ({ ...prev, ...e }));
      focusFirstAskDoubtError(e);
      return;
    }

    try {
      setSubmitting(true);
      // CC-20: already a list. The server normalizes and stores both forms -
      // splitting a comma-separated string here is what produced the
      // near-duplicate tags this replaces.
      const labelsArray = newDoubt.labels;
      await postDoubt({
        title: newDoubt.title,
        description: newDoubt.description,
        subject: newDoubt.subject,
        semester: Number(newDoubt.semester),
        labels: labelsArray,
        attachmentIds: doubtFiles,
        descriptionFormat: RICH_TEXT_FORMAT,
        // CC-50: provenance travels with the doubt so a reader can tell a
        // transcription from typed text.
        //
        // Deliberately NOT cleared when the student edits the description. We
        // ask them to check every number, so editing is the expected path -
        // clearing on edit would mean the flag is almost never set, which is
        // the opposite of what it is for. It records where the text came from,
        // not who touched it last.
        transcribedFromImage: transcription !== null,
        transcriptionModel: transcription?.model,
      });
      message.success(t('doubtCommunity.posted'));
      resetAskDoubtForm();
      setAskModal(false);
      fetchDoubts(); // Refresh the list
    } catch {
      message.error(t('doubtCommunity.postError'));
    } finally {
      setSubmitting(false);
    }
  };
  
  /**
   * CC-50: read the question out of the first uploaded image.
   *
   * Fills the form in and leaves it entirely editable - this never posts. The
   * error messages come from the server verbatim because they are the only
   * thing that distinguishes "try a clearer photo" from "this deployment
   * cannot read images at all", and collapsing them into one toast would leave
   * the student retaking a photo that was never going to work.
   */
  const handleReadFromImage = async () => {
    const first = doubtFiles[0];
    if (!first) return;

    try {
      setReadingImage(true);
      const fields = await readDoubtFromImage(first);

      setNewDoubt((p) => ({
        ...p,
        title: fields.title || p.title,
        description: fields.description || p.description,
        // Only accept a subject the form actually offers. The model is not
        // given the list, so an unrecognised guess is dropped rather than
        // silently failing validation on submit.
        subject:
          fields.subject && doubtSubjects.includes(fields.subject)
            ? fields.subject
            : p.subject,
        labels: fields.labels.length ? fields.labels : p.labels,
      }));
      setTranscription({ model: fields.model });
      setFormErrors({});
      message.success(t('doubtCommunity.imageReadSuccess'));
    } catch (e) {
      message.error(e instanceof Error ? e.message : t('doubtCommunity.imageReadError'));
    } finally {
      setReadingImage(false);
    }
  };

  const updateField = (field: string, value: string) => {
    setNewDoubt((p) => ({ ...p, [field]: value }));
    if (formErrors[field]) setFormErrors((p) => { const n = { ...p }; delete n[field]; return n; });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 60) return t('doubtCommunity.minsAgo', { count: diffMins });
    if (diffMins < 1440) return t('doubtCommunity.hoursAgo', { count: Math.floor(diffMins / 60) });
    if (diffMins < 10080) return t('doubtCommunity.daysAgo', { count: Math.floor(diffMins / 1440) });
    return date.toLocaleDateString();
  };

  return (
    <PageTransition>
      <PageShell>
        <PageHeader
          icon={<QuestionCircleOutlined />}
          title={t('doubtCommunity.title')}
          description={t('doubtCommunity.description')}
          actions={
            <Button
              type="primary"
              icon={<PlusOutlined />}
              disabled={!isApproved}
              title={!isApproved ? t('doubtCommunity.approvalRequired') : undefined}
              onClick={() => setAskModal(true)}
            >
              {t('doubtCommunity.askButton')}
            </Button>
          }
        />

        {!isApproved && (
          <Alert
            type="warning"
            icon={<ClockCircleOutlined />}
            showIcon
            message={t('common.pendingApprovalTitle')}
            description={t('doubtCommunity.pendingDesc')}
            className="rounded-xl mb-4"
          />
        )}

        <div className="isolate flex flex-wrap gap-1.5 mt-4 rounded-2xl border border-border bg-muted/40 p-1 w-fit max-w-full">
          {([
            { id: 'doubts' as const, label: t('doubtCommunity.tabDoubts') },
            { id: 'my-doubts' as const, label: t('doubtCommunity.tabMyDoubts') },
            { id: 'subjectwise-doubts' as const, label: t('doubtCommunity.tabSubjectwise') },
          ]).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => changeTab(tab.id)}
                className={`relative rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-200 cursor-pointer ${
                  isActive
                    ? 'text-white'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="doubt-tab-pill"
                    className="absolute inset-0 z-0 rounded-xl cc-fill-brand shadow-sm"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab !== 'subjectwise-doubts' && (
          <div className="flex gap-3 flex-wrap mt-4">
            <Input
              prefix={<SearchOutlined />}
              placeholder={t('doubtCommunity.searchPlaceholder')}
              value={search}
              className="cc-search w-full sm:max-w-xs"
              onChange={(e) => setSearch(e.target.value)}
              allowClear
            />
            <RadixSelect
              value={subjectFilter ?? '__all__'}
              onValueChange={(value) =>
                setSubjectFilter(value === '__all__' ? null : value)
              }
              disabled={subjectsLoading}
            >
              <SelectTrigger className="w-full sm:min-w-35 sm:w-auto">
                <SelectValue placeholder={t('doubtCommunity.filterSubject')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">{t('doubtCommunity.allSubjects')}</SelectItem>
                {doubtSubjects.map((subject) => (
                  <SelectItem key={subject} value={subject}>
                    {subject}
                  </SelectItem>
                ))}
              </SelectContent>
            </RadixSelect>
          </div>
        )}

        {/* CC-20: the active tag filter, shown next to the other filters so it
            is obvious why the list is short, and dismissible. */}
        {activeTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">{t('doubtCommunity.filteredBy')}</span>
            {activeTags.map((tag) => (
              <Tag
                key={tag}
                color="blue"
                closable
                onClose={(e) => {
                  e.preventDefault();
                  toggleTag(tag);
                }}
                className="rounded-full text-xs"
              >
                {tag}
              </Tag>
            ))}
            {activeTags.length > 1 && (
              <button
                type="button"
                onClick={clearTags}
                className="text-xs text-muted-foreground underline hover:text-foreground"
              >
                {t('doubtCommunity.clearAll')}
              </button>
            )}
          </div>
        )}

        {activeTab === 'subjectwise-doubts' && (
          <div className="space-y-4">
            <div className="rounded-2xl border bg-card p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-foreground">{t('doubtCommunity.subjectwiseTitle')}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">{t('doubtCommunity.subjectwiseSubtitle')}</p>
                </div>
                <div className="isolate flex flex-wrap gap-1 rounded-xl border border-border bg-muted/40 p-1">
                  {([
                    { value: 'all', label: t('doubtCommunity.windowAll') },
                    { value: '30d', label: t('doubtCommunity.window30d') },
                    { value: '90d', label: t('doubtCommunity.window90d') },
                  ] as { value: CommonDoubtsWindow; label: string }[]).map((item) => {
                    const isActive = commonWindow === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setCommonWindow(item.value)}
                        className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-200 cursor-pointer ${
                          isActive
                            ? 'text-white'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="doubt-window-pill"
                            className="absolute inset-0 z-0 rounded-lg cc-fill-brand"
                            transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          />
                        )}
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {commonLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="rounded-2xl border bg-card p-4 space-y-3">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                  </div>
                ))}
              </div>
            ) : commonTopics.length === 0 ? (
              <Empty description={t('doubtCommunity.subjectwiseEmpty')} />
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {topicPagination.items.map((topic, index) => (
                    <motion.button
                      key={topic.key}
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, delay: Math.min(index, 6) * 0.04, ease: [0.22, 1, 0.36, 1] }}
                      whileHover={{ y: -2 }}
                      onClick={() => jumpToFilteredDoubts(topic)}
                      className="text-left rounded-2xl border bg-card p-4 hover:border-blue-500/40 hover:shadow-md transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-sm font-bold text-foreground truncate">{topic.label}</h3>
                        <span className="rounded-full bg-cyan-100 text-primary dark:bg-cyan-900/40 dark:text-primary px-2.5 py-0.5 text-xs font-semibold">
                          {t('doubtCommunity.doubtCount', { count: topic.count })}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{t('doubtCommunity.engagementScore', { score: topic.engagementScore })}</p>
                      <div className="mt-3 space-y-1">
                        {topic.topDoubts.map((doubt) => (
                          <p key={doubt.id} className="text-xs text-foreground/90 truncate">
                            • {doubt.title}
                          </p>
                        ))}
                      </div>
                    </motion.button>
                  ))}
                </div>
                <PaginationControls
                  currentPage={topicPagination.currentPage}
                  total={topicPagination.total}
                  onChange={topicPagination.setPage}
                />
              </>
            )}
          </div>
        )}

        {activeTab !== 'subjectwise-doubts' && (loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="rounded-2xl border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                    <div className="flex gap-2 pt-1">
                      <Skeleton className="h-6 w-16 rounded-full" />
                      <Skeleton className="h-6 w-14 rounded-full" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <div className="mt-4 flex gap-3">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.length === 0 && (
              <Empty description={activeTab === 'my-doubts' ? t('doubtCommunity.emptyMyDoubts') : t('doubtCommunity.emptyDoubts')} />
            )}
            {doubtPagination.items.map((doubt, i) => (
              <motion.div
                key={doubt.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, delay: Math.min(i, 6) * 0.04, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -2 }}
                className="bg-card rounded-2xl border p-5 cursor-pointer transition-[border-color,box-shadow] duration-200 hover:border-primary/35 hover:shadow-[var(--shadow-md)]"
                onClick={() => navigate(`/student/doubts/${doubt.id}`)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground text-base">{doubt.title}</h3>
                    {/* CC-22: cards show prose only. A truncated code block is noise, and
                        highlighting one per card is the cost the lazy highlighter avoids. */}
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{stripCodeBlocks(doubt.description)}</p>
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      <Badge tone="escalate">{doubt.subject}</Badge>
                      <Tag>{t('doubtCommunity.sem', { semester: doubt.semester })}</Tag>
                      <TagChipList
                        labels={doubt.labels}
                        labelsNormalized={doubt.labelsNormalized}
                        onTagClick={toggleTag}
                        activeTags={activeTags}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge tone={DOUBT_STATUS[doubt.status]?.tone ?? "neutral"}>{t(`doubtStatus.${doubt.status}`, { defaultValue: DOUBT_STATUS[doubt.status]?.label ?? doubt.status })}</Badge>
                    <BookmarkButton
                      doubtId={doubt.id}
                      bookmarked={Boolean(doubt.isBookmarkedByUser)}
                      onChange={(next) =>
                        setDoubts((current) =>
                          current.map((d) =>
                            d.id === doubt.id ? { ...d, isBookmarkedByUser: next } : d,
                          ),
                        )
                      }
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><MessageOutlined /> {t('doubtCommunity.answers', { count: doubt.answerCount })}</span>
                  <span className="flex items-center gap-1"><EyeOutlined /> {t('doubtCommunity.views', { count: doubt.views })}</span>
                  <span>{t('doubtCommunity.by', { name: doubt.postedBy.name || doubt.postedBy.userID })}</span>
                  <span>{formatDate(doubt.createdAt)}</span>
                </div>
              </motion.div>
            ))}
            {filtered.length > 0 && (
              <PaginationControls
                currentPage={doubtPagination.currentPage}
                total={doubtPagination.total}
                onChange={doubtPagination.setPage}
              />
            )}
          </div>
        ))}

        <Modal
          open={askModal}
          onCancel={handleCloseAskModal}
          title={t('doubtCommunity.modalTitle')}
          onOk={handleAsk}
          okText={t('doubtCommunity.postButton')}
          confirmLoading={submitting}
          okButtonProps={{ disabled: !isApproved, className: 'min-w-28' }}
          cancelButtonProps={{ className: 'min-w-24' }}
          centered
          width="min(94vw, 760px)"
          styles={{ body: { overflow: 'hidden' } }}
        >
          <div className="ask-doubt-scroll-area max-h-[calc(100vh-190px)] overflow-y-auto overscroll-contain pb-3 pr-1 sm:pr-2 space-y-4 sm:space-y-5">
            <div>
              <label className="text-sm font-medium">{t('doubtCommunity.attachmentsLabel')}</label>
              <AttachmentUploader
                key={doubtUploaderKey}
                entityType="DOUBT"
                onChange={setDoubtFiles}
                disabled={submitting}
              />

              {/* CC-50. Offered only once something is uploaded, because it
                  operates on the uploaded image rather than on a local file. */}
              {doubtFiles.length > 0 && (
                <div className="mt-2">
                  <Button
                    size="small"
                    onClick={handleReadFromImage}
                    loading={readingImage}
                    disabled={submitting}
                  >
                    {t('doubtCommunity.readFromImage')}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('doubtCommunity.readFromImageHint')}
                  </p>
                </div>
              )}

              {transcription && (
                <Alert
                  className="mt-2"
                  type="info"
                  showIcon
                  message={t('doubtCommunity.filledFromImage')}
                  description={t('doubtCommunity.filledFromImageDesc', { model: transcription.model })}
                />
              )}
            </div>

            <div id="ask-doubt-title">
              <label className="text-sm font-medium text-foreground mb-1 block">{t('doubtCommunity.titleLabel')}</label>
              <Input placeholder={t('doubtCommunity.titlePlaceholder')} value={newDoubt.title} onChange={(e) => updateField('title', e.target.value)} status={formErrors.title ? 'error' : undefined} maxLength={200} />
              {formErrors.title && <p className="text-xs text-destructive mt-1">{formErrors.title}</p>}
            </div>
            {similarSearching && (
              <div
                className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"
                role="status"
                aria-live="polite"
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border-2 border-primary/25 border-t-primary animate-spin"
                  aria-hidden="true"
                />
                <span>{t('doubtCommunity.searchingSimilar')}</span>
              </div>
            )}
            {similarDoubts.length > 0 && (
              <div className="rounded-lg border border-dashed border-blue-300/70 bg-accent/40 p-3 sm:p-4 mt-8">
                <p className="text-xs font-semibold text-primary">{t('doubtCommunity.similarFound')}</p>
                <div className="mt-2 space-y-2">
                  {similarDoubts.map((suggestion) => (
                    <div key={suggestion.id} className="rounded-md border bg-background p-2.5 sm:p-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground line-clamp-2">{suggestion.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {suggestion.subject} • {t('doubtCommunity.sem', { semester: suggestion.semester })} • {t('doubtCommunity.answers', { count: suggestion.answerCount })} • {t('doubtCommunity.views', { count: suggestion.views })}
                          </p>
                          {(suggestion.hasFacultyVerifiedAnswer || suggestion.hasFacultyApprovedAnswer || suggestion.hasFacultyResponse) && (
                            <p className="text-xs font-medium text-primary mt-1">
                              {suggestion.hasFacultyVerifiedAnswer
                                ? t('doubtCommunity.facultyVerified')
                                : suggestion.hasFacultyApprovedAnswer
                                  ? t('doubtCommunity.facultyApproved')
                                  : t('doubtCommunity.facultyAnswered')}
                            </p>
                          )}
                        </div>
                        <Button
                          size="small"
                          type="link"
                          className="self-start px-0 sm:px-2"
                          onClick={() => {
                            setAskModal(false);
                            navigate(`/student/doubts/${suggestion.id}`);
                          }}
                        >
                          {t('doubtCommunity.view')}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div id="ask-doubt-description">
              <label className="text-sm font-medium text-foreground mb-1 block">{t('doubtCommunity.descriptionLabel')}</label>
              {/* CC-23: produces HTML; the SERVER sanitises it on write. */}
              <Suspense fallback={<Skeleton className="h-[220px] w-full rounded-md" />}>
                <RichTextEditor
                  value={newDoubt.description}
                  onChange={(html) => updateField('description', html)}
                  placeholder={t('doubtCommunity.descriptionPlaceholder')}
                  disabled={submitting}
                  imageEntity="DOUBT"
                />
              </Suspense>
              {formErrors.description && <p className="text-xs text-destructive mt-1">{formErrors.description}</p>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div id="ask-doubt-subject">
                <label className="text-sm font-medium text-foreground mb-1 block">{t('doubtCommunity.subjectLabel')}</label>
                <RadixSelect value={newDoubt.subject || undefined} onValueChange={(value) => updateField('subject', value)} disabled={subjectsLoading}>
                  <SelectTrigger className={`w-full ${formErrors.subject ? 'border-destructive' : ''}`}>
                    <SelectValue placeholder={subjectsLoading ? t('doubtCommunity.loadingSubjects') : t('doubtCommunity.selectSubject')} />
                  </SelectTrigger>
                  <SelectContent className="z-[1100]">
                    {doubtSubjects.map((subject) => (
                      <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                    ))}
                  </SelectContent>
                </RadixSelect>
                {formErrors.subject && <p className="text-xs text-destructive mt-1">{formErrors.subject}</p>}
              </div>
              <div id="ask-doubt-semester">
                <label className="text-sm font-medium text-foreground mb-1 block">{t('doubtCommunity.semesterLabel')}</label>
                <RadixSelect value={newDoubt.semester || undefined} onValueChange={(value) => updateField('semester', value)}>
                  <SelectTrigger className={`w-full ${formErrors.semester ? 'border-destructive' : ''}`}>
                    <SelectValue placeholder={t('doubtCommunity.semesterPlaceholder')} />
                  </SelectTrigger>
                  <SelectContent className="z-[1100]">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => (
                      <SelectItem key={semester} value={String(semester)}>
                        {t('doubtCommunity.semesterOption', { semester })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </RadixSelect>
                {formErrors.semester && <p className="text-xs text-destructive mt-1">{formErrors.semester}</p>}
              </div>
            </div>
            {newDoubt.subject && (
              <Checkbox
                checked={filterSuggestionsBySubject}
                onChange={(event) => setFilterSuggestionsBySubject(event.target.checked)}
              >
                {t('doubtCommunity.limitToSubject', { subject: newDoubt.subject })}
              </Checkbox>
            )}
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">{t('doubtCommunity.labelsLabel')}</label>
              <TagInput
                value={newDoubt.labels}
                onChange={(tags) => setNewDoubt((p) => ({ ...p, labels: tags }))}
                disabled={submitting}
              />
            </div>

          </div>
        </Modal>
      </PageShell>
    </PageTransition>
  );
};

export default DoubtCommunity;