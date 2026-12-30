import { assignedComplaints as getAssignedComplaints, getDoubts } from '@/api/faculty';
import PageTransition from '@/components/animated/PageTransition';
import { Badge } from "@/components/app/PageShell";
import { COMPLAINT_STATUS, DOUBT_STATUS } from "@/lib/statusStyles";
import { useAuth } from '@/context/AuthContext';
import { Complaint, Doubt } from '@/types';
import {
  ArrowRightOutlined,
  BarChartOutlined,
  BookOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  FileTextOutlined,
  LikeOutlined,
  MessageOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import { Progress, Spin, message } from 'antd';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useLabels } from '@/i18n';

const CountUp = ({ end, delay = 0 }: { end: number; delay?: number }) => {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timeout = setTimeout(() => {
      let start = 0;
      const step = end / 72;
      const timer = setInterval(() => {
        start += step;
        if (start >= end) { setCount(end); clearInterval(timer); }
        else setCount(Math.floor(start));
      }, 1000 / 60);
      return () => clearInterval(timer);
    }, delay * 1000);
    return () => clearTimeout(timeout);
  }, [end, delay]);
  return <>{count}</>;
};


const FacultyDashboard = () => {
  const { t } = useTranslation();
  const labels = useLabels();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [assignedComplaintsData, setAssignedComplaintsData] = useState<Complaint[]>([]);  
  const [unresolvedDoubts, setUnresolvedDoubts] = useState<Doubt[]>([]);
  const [isLoadingDoubts, setIsLoadingDoubts] = useState(false);
  
  const resolvedCount = assignedComplaintsData.filter((c) => c.status === 'RESOLVED').length;
  const pendingConfirmationCount = assignedComplaintsData.filter((c) => c.status === 'PENDING_CONFIRMATION').length;
  const resolveRate = assignedComplaintsData.length > 0 ? Math.round((resolvedCount / assignedComplaintsData.length) * 100) : 0;

  const stats = [
    { label: t('facultyDashboard.assigned'), value: assignedComplaintsData.length, icon: <FileTextOutlined />, iconColor: 'text-primary dark:text-primary', lightBg: 'bg-accent dark:bg-cyan-900/30' },
    { label: t('facultyDashboard.resolved'), value: resolvedCount, icon: <CheckCircleOutlined />, iconColor: 'text-green-600 dark:text-green-400', lightBg: 'bg-green-50 dark:bg-green-900/30' },
    { label: t('facultyDashboard.pendingVerification'), value: pendingConfirmationCount, icon: <ClockCircleOutlined />, iconColor: 'text-primary dark:text-primary', lightBg: 'bg-accent dark:bg-blue-900/30' },
    { label: t('facultyDashboard.pendingDoubts'), value: unresolvedDoubts.length, icon: <QuestionCircleOutlined />, iconColor: 'text-orange-600 dark:text-orange-400', lightBg: 'bg-orange-50 dark:bg-orange-900/30' },
  ];

  useEffect(() => {
    const fetchAssignedComplaints = async () => {
      try {
        const data = await getAssignedComplaints();
        setAssignedComplaintsData(data);
      } catch (e: unknown) {
        console.error("Error fetching assigned complaints:", e);
        // message.error(e instanceof Error ? e.message : 'Failed to fetch assigned complaints'); --- IGNORE ---
      }
    };

    const fetchRecentDoubts = async () => {
      setIsLoadingDoubts(true);
      try {
        const data = await getDoubts({ limit: 5 });
        setUnresolvedDoubts(data || []);
      } catch (e: unknown) {
        console.error('Error fetching recent doubts:', e);
        message.error(e instanceof Error ? e.message : t('facultyDashboard.fetchDoubtsError'));
      } finally {
        setIsLoadingDoubts(false);
      }
    };

    fetchAssignedComplaints();
    fetchRecentDoubts();
  }, []);

  return (
    <PageTransition>
      <div className="dashboard-surface space-y-6">
        {/* Welcome Banner */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="dashboard-hero"
        >
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-size-[48px_48px]" />
          <div className="dashboard-hero__glow dashboard-hero__glow--primary" aria-hidden="true" />
          <div className="dashboard-hero__glow dashboard-hero__glow--secondary" aria-hidden="true" />
          <div className="relative z-10">
            <h1 className="text-2xl font-bold">{t('facultyDashboard.hello', { name: user?.name ?? '' })}</h1>
            <p className="text-brand-100/75 mt-1 text-sm">
              {t('facultyDashboard.subtitle')}
            </p>
            <div className="mt-4 grid grid-cols-1 min-[460px]:grid-cols-2 gap-3">
              <button
                onClick={() => navigate('/faculty/complaints')}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-900 shadow-lg shadow-brand-950/25 transition-colors hover:bg-brand-50"
              >
                <FileTextOutlined /> {t('facultyDashboard.viewComplaints')}
              </button>
              <button
                onClick={() => navigate('/faculty/doubts')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors cursor-pointer hover:bg-white/20 disabled:bg-white/6 disabled:border-white/15 disabled:text-white/55 disabled:cursor-not-allowed disabled:hover:bg-white/6"
              >
                <QuestionCircleOutlined /> {t('facultyDashboard.answerDoubts')}
              </button>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.07 }}
              whileHover={{ y: -4, boxShadow: '0 12px 24px rgba(0,0,0,0.08)' }}
              className="dashboard-card p-5"
            >
              <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl text-xl ${stat.lightBg} ${stat.iconColor}`}>
                {stat.icon}
              </div>
              <div className="mt-3">
                <div className="text-3xl font-extrabold text-foreground tracking-tight">
                  <CountUp end={stat.value} delay={0.2 + i * 0.07} />
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Middle Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Resolution Ring */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="dashboard-card flex flex-col items-center justify-center"
          >
            {assignedComplaintsData.length > 0 ? (
              <>
                <Progress
                  type="dashboard"
                  percent={resolveRate}
                  strokeColor={{ '0%': '#13c2c2', '100%': '#25A179' }}
                  format={(p) => <span className="text-2xl font-bold text-foreground">{p}%</span>}
                  size={140}
                />
                <p className="text-sm font-medium text-foreground mt-3">{t('facultyDashboard.resolutionTitle')}</p>
                <p className="text-xs text-muted-foreground">{t('facultyDashboard.resolutionRatio', { resolved: resolvedCount, total: assignedComplaintsData.length })}</p>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                  <BarChartOutlined className="text-xl" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">{t('facultyDashboard.noComplaintsAssigned')}</p>
                <p className="text-xs text-muted-foreground mt-1">{t('facultyDashboard.resolutionHint')}</p>
              </div>
            )}
          </motion.div>

          {/* Assigned Complaints */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="dashboard-card lg:col-span-2"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <ClockCircleOutlined className="text-primary" /> {t('facultyDashboard.assignedComplaints')}
              </h3>
              {assignedComplaintsData.length > 0 && (
                <button onClick={() => navigate('/faculty/complaints')} className="text-xs text-primary hover:text-primary transition-colors cursor-pointer">
                  {t('facultyDashboard.viewAll')} <ArrowRightOutlined />
                </button>
              )}
            </div>
            {assignedComplaintsData.length > 0 ? (
              <div className="space-y-3">
                {assignedComplaintsData.slice(0, 4).map((c) => (
                  <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/10 border /50 hover:border-primary/30 transition">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">{c.title}</p>
                      <p className="text-xs text-muted-foreground">{t('common.roomBlock', { room: c.classroomNumber, block: c.block })}</p>
                      {c.status === 'PENDING_CONFIRMATION' && c.resolutionDate && (
                        <p className="text-xs text-primary dark:text-primary mt-1">
                          <ClockCircleOutlined className="mr-1" aria-hidden="true" />
                          {t('facultyDashboard.awaitingSince', { date: new Date(c.resolutionDate).toLocaleDateString() })}
                        </p>
                      )}
                    </div>
                    <Badge tone={(COMPLAINT_STATUS[c.status] ?? COMPLAINT_STATUS.RESOLVED).tone}>{labels.status(c.status, (COMPLAINT_STATUS[c.status] ?? COMPLAINT_STATUS.RESOLVED).label)}</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                  <FileTextOutlined className="text-xl" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">{t('facultyDashboard.noAssignedYet')}</p>
                <p className="text-xs text-muted-foreground mt-1">{t('facultyDashboard.noAssignedHint')}</p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Recent Doubts */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="dashboard-card"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <BookOutlined className="text-violet-500" /> {t('facultyDashboard.recentDoubts')}
            </h3>
            {unresolvedDoubts.length > 0 && (
              <button onClick={() => navigate('/faculty/doubts')} className="text-xs text-primary hover:text-primary transition-colors cursor-pointer">
                {t('facultyDashboard.viewAll')} <ArrowRightOutlined />
              </button>
            )}
          </div>
          {isLoadingDoubts ? (
            <div className="text-center py-8"><Spin /></div>
          ) : unresolvedDoubts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {unresolvedDoubts.map((d, i) => (
                <motion.div
                  key={d.id}
                  role="button"
                  tabIndex={0}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: Math.min(i, 5) * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -2 }}
                  onClick={() => navigate(`/faculty/doubts/${d.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      navigate(`/faculty/doubts/${d.id}`);
                    }
                  }}
                  className="p-4 rounded-xl border bg-muted/5 hover:border-primary/30 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Badge tone="escalate">{d.subject}</Badge>
                    <Badge tone={(DOUBT_STATUS[d.status] ?? DOUBT_STATUS.OPEN).tone}>{t(`doubtStatus.${d.status}`, { defaultValue: (DOUBT_STATUS[d.status] ?? DOUBT_STATUS.OPEN).label })}</Badge>
                  </div>
                  <p className="text-sm font-medium text-foreground line-clamp-2">{d.title}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                      <LikeOutlined /> {d.upVoteCount}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-100 px-2 py-0.5 font-semibold text-sky-800">
                      <MessageOutlined /> {d.answerCount}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 font-semibold text-foreground">
                      <EyeOutlined /> {d.views}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-orange-50 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400">
                <QuestionCircleOutlined className="text-xl" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-foreground">{t('facultyDashboard.noDoubtsYet')}</p>
              <p className="text-xs text-muted-foreground mt-1">{t('facultyDashboard.noDoubtsHint')}</p>
            </div>
          )}
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default FacultyDashboard;
