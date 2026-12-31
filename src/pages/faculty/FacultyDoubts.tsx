import PageTransition from '@/components/animated/PageTransition';
import { DOUBT_STATUS } from "@/lib/statusStyles";
import { Badge, PageHeader, PageShell } from "@/components/app/PageShell";
import { Skeleton } from '@/components/ui/skeleton';
import { Doubt } from '@/types';
import { getDoubts } from '@/api/faculty';
import { getStudentPostingSettings } from '@/api/student';
import { useAuth } from '@/context/AuthContext';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CheckCircleOutlined, QuestionCircleOutlined, EyeOutlined, MessageOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Empty, Input, Tag, message } from 'antd';
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { stripCodeBlocks } from '@/lib/codeBlocks';
import { TagChipList } from '@/components/tags/TagChip';
import PaginationControls from '@/components/app/PaginationControls';
import { useClientPagination } from '@/hooks/useClientPagination';

const fallbackDoubtSubjects = ['DSA', 'DBMS', 'OS', 'NETWORKS'];

const FacultyDoubts = () => {
  const { t } = useTranslation();
  useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [myAnsweredOnly, setMyAnsweredOnly] = useState(false);
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [loading, setLoading] = useState(false);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [doubtSubjects, setDoubtSubjects] = useState<string[]>(fallbackDoubtSubjects);

  useEffect(() => {
    fetchDoubts();
    fetchPostingSettings();
  }, []);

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
      message.error(error instanceof Error ? error.message : t('facultyDoubts.loadSubjectsError'));
    } finally {
      setSubjectsLoading(false);
    }
  };

  const fetchDoubts = async (answeredByMe = false) => {
    try {
      setLoading(true);
      const data = await getDoubts(answeredByMe ? { myAnswered: true } : undefined);
      setDoubts(Array.isArray(data) ? data : []);
    } catch {
      message.error(t('facultyDoubts.fetchError'));
      setDoubts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleMyAnsweredToggle = () => {
    const next = !myAnsweredOnly;
    setMyAnsweredOnly(next);
    fetchDoubts(next);
  };

  const q = search.trim().toLowerCase();
  const filtered = doubts.filter((d) => {
    const title = (d.title ?? '').toLowerCase();
    const desc = (d.description ?? '').toLowerCase();
    const matchSearch = !q || title.includes(q) || desc.includes(q);
    const matchSubject = !subjectFilter || d.subject === subjectFilter;
    const matchStatus = !statusFilter || d.status === statusFilter;
    return matchSearch && matchSubject && matchStatus;
  });
  const pagination = useClientPagination(
    filtered,
    `${search}:${subjectFilter ?? ''}:${statusFilter ?? ''}:${myAnsweredOnly}`,
  );

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 60) return t('facultyDoubts.minsAgo', { count: diffMins });
    if (diffMins < 1440) return t('facultyDoubts.hoursAgo', { count: Math.floor(diffMins / 60) });
    if (diffMins < 10080) return t('facultyDoubts.daysAgo', { count: Math.floor(diffMins / 1440) });
    return date.toLocaleDateString();
  };

  return (
    <PageTransition>
      <PageShell>
        <PageHeader
          icon={<QuestionCircleOutlined />}
          title={t('facultyDoubts.title')}
          description={t('facultyDoubts.description')}
        />

        <div className="flex gap-3 flex-wrap">
          <Input
            prefix={<SearchOutlined />}
            placeholder={t('facultyDoubts.searchPlaceholder')}
            className="cc-search w-full sm:max-w-xs"
            onChange={(e) => setSearch(e.target.value)}
            allowClear
          />
          <Select
            value={subjectFilter ?? '__all__'}
            onValueChange={(value) =>
              setSubjectFilter(value === '__all__' ? null : value)
            }
            disabled={subjectsLoading}
          >
            <SelectTrigger className="w-full sm:min-w-35 sm:w-auto">
              <SelectValue placeholder={t('facultyDoubts.filterSubject')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">{t('facultyDoubts.allSubjects')}</SelectItem>
              {doubtSubjects.map((subject) => (
                <SelectItem key={subject} value={subject}>
                  {subject}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={statusFilter ?? '__all__'}
            onValueChange={(value) =>
              setStatusFilter(value === '__all__' ? null : value)
            }
          >
            <SelectTrigger className="w-full sm:min-w-35 sm:w-auto">
              <SelectValue placeholder={t('facultyDoubts.filterStatus')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">{t('facultyDoubts.allStatuses')}</SelectItem>
              <SelectItem value="OPEN">{t('doubtStatus.OPEN')}</SelectItem>
              <SelectItem value="ANSWERED">{t('doubtStatus.ANSWERED')}</SelectItem>
              <SelectItem value="RESOLVED">{t('doubtStatus.RESOLVED')}</SelectItem>
            </SelectContent>
          </Select>
          <Button
            icon={<CheckCircleOutlined />}
            type={myAnsweredOnly ? 'primary' : 'default'}
            onClick={handleMyAnsweredToggle}
            className="w-full sm:w-auto"
          >
            {t('facultyDoubts.myAnswered')}
          </Button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="rounded-2xl border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                    <div className="flex gap-2 pt-1">
                      <Skeleton className="h-6 w-16 rounded-full" />
                      <Skeleton className="h-6 w-14 rounded-full" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.length === 0 && <Empty description={t('facultyDoubts.empty')} />}
            {pagination.items.map((doubt, i) => (
              <motion.div 
                key={doubt.id} 
                initial={{ opacity: 0, y: 16 }} 
                animate={{ opacity: 1, y: 0 }} 
                transition={{ delay: i * 0.06 }} 
                whileHover={{ scale: 1.01, boxShadow: '0 4px 20px rgba(22,119,255,0.08)' }} 
                className="bg-card rounded-2xl border p-5 cursor-pointer transition" 
                onClick={() => navigate(`/faculty/doubts/${doubt.id}`)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground text-base">{doubt.title}</h3>
                    {/* CC-22: cards show prose only. A truncated code block is noise, and
                        highlighting one per card is the cost the lazy highlighter avoids. */}
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{stripCodeBlocks(doubt.description)}</p>
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      <Badge tone="escalate">{doubt.subject}</Badge>
                      <Tag>{t('facultyDoubts.sem', { semester: doubt.semester })}</Tag>
                      {/* CC-20: canonical casing, so faculty see the same
                          tag the students do. */}
                      <TagChipList
                        labels={doubt.labels}
                        labelsNormalized={doubt.labelsNormalized}
                      />
                    </div>
                  </div>
                  <Badge tone={DOUBT_STATUS[doubt.status]?.tone ?? "neutral"}>{t(`doubtStatus.${doubt.status}`, { defaultValue: DOUBT_STATUS[doubt.status]?.label ?? doubt.status })}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MessageOutlined /> {t('facultyDoubts.answers', { count: doubt.answerCount })}
                  </span>
                  <span className="flex items-center gap-1">
                    <EyeOutlined /> {t('facultyDoubts.views', { count: doubt.views })}
                  </span>
                  <span>{t('facultyDoubts.by', { name: doubt.postedBy.name || doubt.postedBy.userID })}</span>
                  <span>{formatDate(doubt.createdAt)}</span>
                </div>
              </motion.div>
            ))}
            {filtered.length > 0 && (
              <PaginationControls
                currentPage={pagination.currentPage}
                total={pagination.total}
                onChange={pagination.setPage}
              />
            )}
          </div>
        )}
      </PageShell>
    </PageTransition>
  );
};

export default FacultyDoubts;