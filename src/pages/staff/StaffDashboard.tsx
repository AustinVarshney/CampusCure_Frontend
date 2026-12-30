import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Progress, Spin } from 'antd';
import {
  ArrowRightOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  ToolOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import PageTransition from '@/components/animated/PageTransition';
import { Badge } from '@/components/app/PageShell';
import { assignedStaffComplaints } from '@/api/staff';
import { useAuth } from '@/context/AuthContext';
import { COMPLAINT_STATUS } from '@/lib/statusStyles';
import { useLabels } from '@/i18n';
import type { Complaint } from '@/types';

const CountUp = ({ end }: { end: number }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (end === 0) return;

    let current = 0;
    const timer = window.setInterval(() => {
      current += Math.max(1, Math.ceil(end / 24));
      if (current >= end) {
        setCount(end);
        window.clearInterval(timer);
      } else {
        setCount(current);
      }
    }, 35);

    return () => window.clearInterval(timer);
  }, [end]);

  return <>{end === 0 ? 0 : count}</>;
};

const StaffDashboard = () => {
  const { t } = useTranslation();
  const labels = useLabels();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadComplaints = async () => {
      try {
        const data = await assignedStaffComplaints();
        if (!cancelled) setComplaints(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadComplaints();
    return () => {
      cancelled = true;
    };
  }, []);

  const resolved = complaints.filter((complaint) => complaint.status === 'RESOLVED').length;
  const inProgress = complaints.filter((complaint) => complaint.status === 'IN_PROGRESS').length;
  const pendingConfirmation = complaints.filter(
    (complaint) => complaint.status === 'PENDING_CONFIRMATION',
  ).length;
  const open = complaints.filter((complaint) =>
    ['RAISED', 'ASSIGNED', 'IN_PROGRESS', 'ESCALATED_TO_SUPERADMIN'].includes(
      complaint.status,
    ),
  ).length;
  const resolutionRate = complaints.length
    ? Math.round((resolved / complaints.length) * 100)
    : 0;

  const stats = [
    {
      label: t('staffDashboard.assigned'),
      value: complaints.length,
      icon: <UnorderedListOutlined />,
      iconColor: 'text-primary',
      lightBg: 'bg-accent',
    },
    {
      label: t('staffDashboard.open'),
      value: open,
      icon: <ClockCircleOutlined />,
      iconColor: 'text-orange-600',
      lightBg: 'bg-orange-50',
    },
    {
      label: t('staffDashboard.inProgress'),
      value: inProgress,
      icon: <ToolOutlined />,
      iconColor: 'text-violet-600',
      lightBg: 'bg-violet-50',
    },
    {
      label: t('staffDashboard.resolved'),
      value: resolved,
      icon: <CheckCircleOutlined />,
      iconColor: 'text-green-600',
      lightBg: 'bg-green-50',
    },
  ];

  return (
    <PageTransition>
      <div className="dashboard-surface space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="dashboard-hero"
        >
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-size-[48px_48px]" />
          <div className="dashboard-hero__glow dashboard-hero__glow--primary" aria-hidden="true" />
          <div className="dashboard-hero__glow dashboard-hero__glow--secondary" aria-hidden="true" />
          <div className="relative z-10">
            <h1 className="text-2xl font-bold">{t('staffDashboard.hello', { name: user?.name ?? '' })}</h1>
            <p className="mt-1 text-sm text-brand-100/75">{t('staffDashboard.subtitle')}</p>
            <button
              onClick={() => navigate('/staff/complaints')}
              className="mt-4 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-900 shadow-lg shadow-brand-950/25 transition-colors hover:bg-brand-50"
            >
              <FileTextOutlined /> {t('staffDashboard.viewMyComplaints')}
            </button>
          </div>
        </motion.div>

        {loading ? (
          <div className="dashboard-card flex min-h-40 items-center justify-center">
            <Spin />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + index * 0.07 }}
                  whileHover={{ y: -4, boxShadow: '0 12px 24px rgba(0,0,0,0.08)' }}
                  className="dashboard-card p-5"
                >
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl text-xl ${stat.lightBg} ${stat.iconColor}`}>
                    {stat.icon}
                  </div>
                  <div className="mt-3">
                    <div className="text-3xl font-extrabold text-foreground tracking-tight">
                      <CountUp end={stat.value} />
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{stat.label}</div>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="dashboard-card flex flex-col items-center justify-center"
              >
                {complaints.length > 0 ? (
                  <>
                    <Progress
                      type="dashboard"
                      percent={resolutionRate}
                      strokeColor={{ '0%': '#13c2c2', '100%': '#25A179' }}
                      format={(percent) => (
                        <span className="text-2xl font-bold text-foreground">{percent}%</span>
                      )}
                      size={140}
                    />
                    <p className="mt-3 text-sm font-medium text-foreground">{t('staffDashboard.resolutionTitle')}</p>
                    <p className="text-xs text-muted-foreground">
                      {t('staffDashboard.resolutionRatio', { resolved, total: complaints.length })}
                    </p>
                    {pendingConfirmation > 0 && (
                      <p className="mt-2 text-xs text-primary">
                        {t('staffDashboard.awaitingConfirmation', { count: pendingConfirmation })}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="py-8 text-center">
                    <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                      <ToolOutlined className="text-xl" />
                    </div>
                    <p className="text-sm font-medium text-foreground">{t('staffDashboard.noneAssignedTitle')}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t('staffDashboard.noneAssignedDesc')}
                    </p>
                  </div>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45 }}
                className="dashboard-card lg:col-span-2"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-semibold text-foreground">
                    <ClockCircleOutlined className="text-primary" /> {t('staffDashboard.recentTitle')}
                  </h3>
                  {complaints.length > 0 && (
                    <button
                      onClick={() => navigate('/staff/complaints')}
                      className="cursor-pointer text-xs text-primary transition-colors hover:text-primary"
                    >
                      {t('staffDashboard.viewAll')} <ArrowRightOutlined />
                    </button>
                  )}
                </div>

                {complaints.length > 0 ? (
                  <div className="space-y-3">
                    {complaints.slice(0, 5).map((complaint) => {
                      const status = COMPLAINT_STATUS[complaint.status] ?? COMPLAINT_STATUS.RESOLVED;
                      return (
                        <button
                          key={complaint.id}
                          type="button"
                          onClick={() => navigate('/staff/complaints')}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-border/50 p-3 text-left transition hover:border-primary/30"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-foreground">{complaint.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {t('common.roomBlock', { room: complaint.classroomNumber, block: complaint.block })}
                            </p>
                          </div>
                          <Badge tone={status.tone}>{labels.status(complaint.status, status.label)}</Badge>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-10 text-center">
                    <p className="text-sm font-medium text-foreground">{t('staffDashboard.noRecentTitle')}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t('staffDashboard.noRecentDesc')}
                    </p>
                  </div>
                )}
              </motion.div>
            </div>
          </>
        )}
      </div>
    </PageTransition>
  );
};

export default StaffDashboard;
