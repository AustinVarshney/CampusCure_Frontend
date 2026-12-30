import { getDashboardStats, getSuperAdminStats, type DashboardStats, type SuperAdminStats } from '@/api/admin';
import PageTransition from '@/components/animated/PageTransition';
import { useAuth } from '@/context/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  ApartmentOutlined,
  BarChartOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  LineChartOutlined,
  QuestionCircleOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  TagsOutlined,
  TeamOutlined,
  UserOutlined
} from '@ant-design/icons';
import { Button, Progress, Spin, Tag } from 'antd';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const COLORS = ['#0785B0', '#25A179', '#F58B0A', '#7B55E0', '#DE4179'];

const CountUp = ({ end, delay = 0 }: { end: number; delay?: number }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const timeout = setTimeout(() => {
      let start = 0;
      const step = Math.max(end / 72, 1);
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

const SuperAdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [superStats, setSuperStats] = useState<SuperAdminStats | null>(null);
  const [dashStats, setDashStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [s, d] = await Promise.all([getSuperAdminStats(), getDashboardStats()]);
        setSuperStats(s);
        setDashStats(d);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : t('superAdminDashboard.loadError'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) {
    return (
      <PageTransition>
        <div className="flex items-center justify-center h-96">
          <Spin size="large" />
        </div>
      </PageTransition>
    );
  }

  if (error) {
    return (
      <PageTransition>
        <div className="space-y-6">
          <h1 className="text-2xl font-bold text-foreground">{t('superAdminDashboard.title')}</h1>
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-600">{error}</div>
        </div>
      </PageTransition>
    );
  }

  const s = superStats!.stats;
  const analytics = dashStats?.analytics ?? { complaintsByMonth: [], complaintsByType: [], complaintsByDept: [] };
  const totalPending = s.pendingStudents + s.pendingFaculty + s.pendingAdmins;
  const hasMonthlyTrendData = analytics.complaintsByMonth.some((item) => (item.complaints ?? 0) > 0 || (item.resolved ?? 0) > 0);
  const hasCategoryData = analytics.complaintsByType.some((item) => (item.value ?? 0) > 0);
  const hasDepartmentData = analytics.complaintsByDept.some((item) => (item.count ?? 0) > 0);

  const topStats = [
    { label: t('superAdminDashboard.totalStudents'), value: s.totalStudents, pending: s.pendingStudents, icon: <UserOutlined />, iconColor: 'text-primary dark:text-primary', lightBg: 'bg-accent dark:bg-cyan-900/30' },
    { label: t('superAdminDashboard.totalFaculty'), value: s.totalFaculty, pending: s.pendingFaculty, icon: <TeamOutlined />, iconColor: 'text-green-600 dark:text-green-400', lightBg: 'bg-green-50 dark:bg-green-900/30' },
    { label: t('superAdminDashboard.totalAdmins'), value: s.totalAdmins, pending: s.pendingAdmins, icon: <SafetyCertificateOutlined />, iconColor: 'text-violet-600 dark:text-violet-400', lightBg: 'bg-violet-50 dark:bg-violet-900/30' },
    { label: t('superAdminDashboard.totalDoubts'), value: s.totalDoubts, pending: 0, icon: <QuestionCircleOutlined />, iconColor: 'text-orange-600 dark:text-orange-400', lightBg: 'bg-orange-50 dark:bg-orange-900/30' },
    { label: t('superAdminDashboard.totalComplaints'), value: s.totalComplaints, pending: 0, icon: <FileTextOutlined />, iconColor: 'text-red-600 dark:text-red-400', lightBg: 'bg-red-50 dark:bg-red-900/30' },
    { label: t('superAdminDashboard.resolved'), value: s.resolvedComplaints, pending: 0, icon: <CheckCircleOutlined />, iconColor: 'text-teal-600 dark:text-teal-400', lightBg: 'bg-teal-50 dark:bg-teal-900/30' },
  ];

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
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold">{t('superAdminDashboard.controlCenter')}</h1>
              <Tag color="gold" className="font-semibold">{t('superAdminDashboard.badge')}</Tag>
            </div>
            <p className="text-brand-100/75 mt-1 text-sm">{t('superAdminDashboard.welcome', { name: user?.name ?? '' })}</p>
            <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 mt-4">
              <button
                onClick={() => navigate('/superadmin/settings')}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-brand-900 shadow-lg shadow-brand-950/25 transition-colors hover:bg-brand-50 w-full"
              >
                <SettingOutlined /> {t('superAdminDashboard.systemConfig')}
              </button>
              <button
                onClick={() => navigate('/admin/users')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm text-white text-sm font-medium hover:bg-white/20 transition-colors cursor-pointer w-full"
              >
                <TeamOutlined /> {t('superAdminDashboard.manageUsers')}
              </button>
            </div>
          </div>
        </motion.div>

        {/* Pending Approvals Alert */}
        {totalPending > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-orange-200 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-800 p-4 flex items-center justify-between flex-wrap gap-3"
          >
            <div className="flex items-center gap-3">
              <ClockCircleOutlined className="text-orange-500 text-lg" />
              <div>
                <p className="font-semibold text-orange-800 dark:text-orange-300">{t('superAdminDashboard.pendingApprovals')}</p>
                <p className="text-xs text-orange-600 dark:text-orange-300">
                  {t('superAdminDashboard.pendingBreakdown', {
                    students: s.pendingStudents,
                    faculty: s.pendingFaculty,
                    admins: s.pendingAdmins,
                  })}
                </p>
              </div>
            </div>
            <Button size="small" className="rounded-xl" onClick={() => navigate('/admin/users')}>
              {t('superAdminDashboard.reviewNow')}
            </Button>
          </motion.div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-4">
          {topStats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 + i * 0.07 }}
              whileHover={{ y: -4, boxShadow: '0 12px 24px rgba(0,0,0,0.08)' }}
              className="dashboard-card p-5"
            >
              <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl text-xl ${stat.lightBg} ${stat.iconColor}`}>
                {stat.icon}
              </div>
              <div className="mt-3">
                <div className="text-3xl font-extrabold text-foreground tracking-tight">
                  <CountUp end={stat.value} delay={0.15 + i * 0.07} />
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
                {stat.pending > 0 && (
                  <Tag color="orange" className="mt-1 text-[10px]">{t('superAdminDashboard.pendingCount', { count: stat.pending })}</Tag>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Resolution Rate */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="dashboard-card flex flex-col items-center justify-center"
          >
            {s.totalComplaints > 0 ? (
              <>
                <Progress
                  type="dashboard"
                  percent={s.resolutionRate}
                  strokeColor={{ '0%': '#7B55E0', '100%': '#25A179' }}
                  format={(p) => <span className="text-2xl font-bold text-foreground">{p}%</span>}
                  size={140}
                />
                <p className="text-sm font-medium text-foreground mt-3">{t('superAdminDashboard.resolutionRate')}</p>
                <p className="text-xs text-muted-foreground">{t('superAdminDashboard.resolvedRatio', { resolved: s.resolvedComplaints, total: s.totalComplaints })}</p>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                  <BarChartOutlined className="text-xl" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">{t('superAdminDashboard.noComplaintsYet')}</p>
              </div>
            )}
          </motion.div>

          {/* Monthly Trends */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85 }}
            className="dashboard-card lg:col-span-2"
          >
            <h3 className="font-semibold text-foreground mb-4">{t('superAdminDashboard.monthlyTrends')}</h3>
            {hasMonthlyTrendData ? (
              <ResponsiveContainer width="100%" height={isMobile ? 200 : 220}>
                <AreaChart data={analytics.complaintsByMonth}>
                  <defs>
                    <linearGradient id="saColorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0785B0" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0785B0" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="saColorResolved" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#25A179" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#25A179" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214 20% 91%)" />
                  <XAxis dataKey="month" tick={{ fontSize: isMobile ? 11 : 12 }} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: isMobile ? 11 : 12 }} width={isMobile ? 28 : 36} />
                  <Tooltip />
                  <Area type="monotone" dataKey="complaints" stroke="#0785B0" fillOpacity={1} fill="url(#saColorTotal)" strokeWidth={2} name={t('superAdminDashboard.trendTotal')} />
                  <Area type="monotone" dataKey="resolved" stroke="#25A179" fillOpacity={1} fill="url(#saColorResolved)" strokeWidth={2} name={t('superAdminDashboard.trendResolved')} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-16">
                <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                  <LineChartOutlined className="text-xl" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">{t('superAdminDashboard.noTrendData')}</p>
              </div>
            )}
          </motion.div>
        </div>

          {/* By Category + By Dept */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="dashboard-card"
          >
            <h3 className="font-semibold text-foreground mb-4">{t('superAdminDashboard.byCategory')}</h3>
            {hasCategoryData ? (
              <ResponsiveContainer width="100%" height={isMobile ? 230 : 300}>
                <PieChart>
                  <Pie
                    data={analytics.complaintsByType}
                    cx="50%"
                    cy="50%"
                    outerRadius={isMobile ? 72 : 90}
                    dataKey="value"
                    label={!isMobile}
                  >
                    {analytics.complaintsByType.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-16">
                <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400">
                  <TagsOutlined className="text-xl" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">{t('superAdminDashboard.noCategoryData')}</p>
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.95 }}
            className="dashboard-card"
          >
            <h3 className="font-semibold text-foreground mb-4">{t('superAdminDashboard.byDepartment')}</h3>
            {hasDepartmentData ? (
              <ResponsiveContainer width="100%" height={isMobile ? 230 : 260}>
                <BarChart
                  data={analytics.complaintsByDept}
                  layout="vertical"
                  margin={isMobile ? { top: 0, right: 12, left: 12, bottom: 24 } : { top: 0, right: 30, left: 30, bottom: 30 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214 20% 91%)" />
                  <XAxis type="number" label={{ value: t('superAdminDashboard.countAxis'), position: 'insideBottom', offset: -15, fontSize: 15 }} tick={{ fontSize: isMobile ? 11 : 12 }} />
                  <YAxis type="category" dataKey="dept" width={1} tick={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#7B55E0" radius={[0, 6, 6, 0]}>
                    <LabelList dataKey="dept" position="insideLeft" offset={8} style={{ fill: 'white', fontSize: 12, fontWeight: 500 }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-16">
                <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400">
                  <ApartmentOutlined className="text-xl" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">{t('superAdminDashboard.noDeptData')}</p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Admin Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0 }}
          className="dashboard-card"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground">{t('superAdminDashboard.adminOverview')}</h3>
            {/* Inline admin management not shown here */}
          </div>
          {superStats!.adminProfiles.length === 0 ? (
            <div className="text-center py-8">
              <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-accent text-primary">
                <UserOutlined className="text-lg" aria-hidden="true" />
              </div>
              <p className="text-sm text-muted-foreground">{t('superAdminDashboard.noAdmins')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {superStats!.adminProfiles.slice(0, 5).map((admin) => (
                <div key={admin.id} className="flex items-center justify-between gap-4 p-3 rounded-xl border bg-muted/10 hover:bg-muted/20 transition">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-full bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center text-violet-600 dark:text-violet-400 font-bold text-sm shrink-0">
                      {admin.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{admin.user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{admin.user.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Tag color={admin.adminLevel === 'SUPER' ? 'gold' : 'blue'} className="text-xs">{admin.adminLevel}</Tag>
                    <Tag color={admin.user.isActive ? 'green' : 'red'} className="text-xs">{admin.user.isActive ? t('superAdminDashboard.active') : t('superAdminDashboard.inactive')}</Tag>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default SuperAdminDashboard;
