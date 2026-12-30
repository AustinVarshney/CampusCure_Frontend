import { getDashboardStats, type DashboardStats } from "@/api/admin";
import PageTransition from "@/components/animated/PageTransition";
import { useAuth } from "@/context/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  BarChartOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  RiseOutlined,
  TeamOutlined
} from "@ant-design/icons";
import { Progress, Spin } from "antd";
import { motion } from "framer-motion";
import { Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const COLORS = ["#0785B0", "#25A179", "#F58B0A", "#7B55E0", "#DE4179"];

const CountUp = ({ end, delay = 0 }: { end: number; delay?: number }) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const timeout = setTimeout(() => {
      let start = 0;
      const step = end / 72;
      const timer = setInterval(() => {
        start += step;
        if (start >= end) {
          setCount(end);
          clearInterval(timer);
        } else setCount(Math.floor(start));
      }, 1000 / 60);
      return () => clearInterval(timer);
    }, delay * 1000);
    return () => clearTimeout(timeout);
  }, [end, delay]);
  return <>{count}</>;
};

const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [dashboardData, setDashboardData] = useState<DashboardStats | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const data = await getDashboardStats();
        setDashboardData(data);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch dashboard:", err);
        setError(
          err instanceof Error ? err.message : t("adminDashboard.fetchError"),
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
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
          <h1 className="text-2xl font-bold text-foreground">
            {t("adminDashboard.title")}
          </h1>
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-600">
            {error}
          </div>
        </div>
      </PageTransition>
    );
  }

  const stats = dashboardData?.stats || {
    totalComplaints: 0,
    resolvedComplaints: 0,
    raisedComplaints: 0,
    totalDoubts: 0,
  };
  const analyticsData = dashboardData?.analytics || {
    complaintsByMonth: [],
    complaintsByType: [],
    complaintsByDept: [],
  };
  const resolutionRate =
    stats.totalComplaints > 0
      ? Math.round((stats.resolvedComplaints / stats.totalComplaints) * 100)
      : 0;
  const hasMonthlyTrendData = analyticsData.complaintsByMonth.some(
    (item) => (item.complaints ?? 0) > 0 || (item.resolved ?? 0) > 0,
  );
  const hasCategoryData = analyticsData.complaintsByType.some(
    (item) => (item.value ?? 0) > 0,
  );
  const hasDepartmentData = analyticsData.complaintsByDept.some(
    (item) => (item.count ?? 0) > 0,
  );

  const statsDisplay = [
    {
      label: t("adminDashboard.totalComplaints"),
      value: stats.totalComplaints,
      icon: <FileTextOutlined />,
      iconColor: "text-primary dark:text-primary",
      lightBg: "bg-accent dark:bg-cyan-900/30",
    },
    {
      label: t("adminDashboard.resolved"),
      value: stats.resolvedComplaints,
      icon: <CheckCircleOutlined />,
      iconColor: "text-green-600 dark:text-green-400",
      lightBg: "bg-green-50 dark:bg-green-900/30",
    },
    {
      label: t("adminDashboard.pending"),
      value: stats.raisedComplaints,
      icon: <ClockCircleOutlined />,
      iconColor: "text-orange-600 dark:text-orange-400",
      lightBg: "bg-orange-50 dark:bg-orange-900/30",
    },
    {
      label: t("adminDashboard.totalDoubts"),
      value: stats.totalDoubts,
      icon: <TeamOutlined />,
      iconColor: "text-violet-600 dark:text-violet-400",
      lightBg: "bg-violet-50 dark:bg-violet-900/30",
    },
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
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-size-[32px_32px]" />
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-cyan-500/10" />
          <div className="absolute -right-4 -bottom-14 h-36 w-36 rounded-full bg-indigo-500/10" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-10 w-10 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center">
                <Users className="text-brand-200 text-lg" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">
                  {t("adminDashboard.title")}
                </h1>
                <p className="text-brand-100/75 text-xs">
                  {t("adminDashboard.welcomeBack", { name: user?.name ?? "" })}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-3 mt-4">
              <button
                onClick={() => navigate('/admin/complaints')}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-brand-900 shadow-lg shadow-brand-950/25 transition-colors hover:bg-brand-50"
              >
                <FileTextOutlined /> {t("adminDashboard.manageComplaints")}
              </button>
              <button
                onClick={() => navigate('/admin/users')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm text-white text-sm font-medium hover:bg-white/20 transition-colors cursor-pointer"
              >
                <TeamOutlined /> {t("adminDashboard.manageUsers")}
              </button>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsDisplay.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.07 }}
              whileHover={{ y: -4, boxShadow: "0 12px 24px rgba(0,0,0,0.08)" }}
              className="dashboard-card p-5"
            >
              <div
                className={`inline-flex h-10 w-10 items-center justify-center rounded-xl text-xl ${stat.lightBg} ${stat.iconColor}`}
              >
                {stat.icon}
              </div>
              <div className="mt-3">
                <div className="text-3xl font-extrabold text-foreground tracking-tight">
                  <CountUp end={stat.value} delay={0.2 + i * 0.07} />
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {stat.label}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Resolution Ring */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="dashboard-card flex flex-col items-center justify-center"
          >
            {stats.totalComplaints > 0 ? (
              <>
                <Progress
                  type="dashboard"
                  percent={resolutionRate}
                  strokeColor={{ "0%": "#7B55E0", "100%": "#25A179" }}
                  format={(p) => (
                    <span className="text-2xl font-bold text-foreground">
                      {p}%
                    </span>
                  )}
                  size={140}
                />
                <p className="text-sm font-medium text-foreground mt-3">
                  {t("adminDashboard.resolutionRate")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("adminDashboard.resolvedRatio", {
                    resolved: stats.resolvedComplaints,
                    total: stats.totalComplaints,
                  })}
                </p>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
                  <BarChartOutlined className="text-2xl text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  {t("adminDashboard.noComplaintsYet")}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("adminDashboard.resolutionHint")}
                </p>
              </div>
            )}
          </motion.div>

          {/* Bar Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="dashboard-card lg:col-span-2"
          >
            <h3 className="font-semibold text-foreground mb-4">
              {t("adminDashboard.monthlyTrends")}
            </h3>
            {hasMonthlyTrendData ? (
              <ResponsiveContainer width="100%" height={isMobile ? 200 : 220}>
                <AreaChart data={analyticsData.complaintsByMonth}>
                  <defs>
                    <linearGradient
                      id="colorComplaints"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#0785B0" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0785B0" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient
                      id="colorResolved"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#25A179" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#25A179" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(214 20% 91%)"
                  />
                  <XAxis dataKey="month" tick={{ fontSize: isMobile ? 11 : 12 }} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: isMobile ? 11 : 12 }} width={isMobile ? 28 : 36} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="complaints"
                    stroke="#0785B0"
                    fillOpacity={1}
                    fill="url(#colorComplaints)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    stroke="#25A179"
                    fillOpacity={1}
                    fill="url(#colorResolved)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-16">
                <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
                  <RiseOutlined className="text-2xl text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  {t("adminDashboard.noTrendData")}
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                  {t("adminDashboard.trendHint")}
                </p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Bottom: Pie + By Dept */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="dashboard-card"
          >
            <h3 className="font-semibold text-foreground mb-4">{t("adminDashboard.byCategory")}</h3>
            {hasCategoryData ? (
              <>
                <ResponsiveContainer width="100%" height={isMobile ? 220 : 240}>
                  <PieChart>
                    <Pie
                      data={analyticsData.complaintsByType}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={isMobile ? 70 : 85}
                      dataKey="value"
                      paddingAngle={4}
                      label={!isMobile ? { fontSize: 11 } : false}
                    >
                      {analyticsData.complaintsByType.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap justify-center gap-3 mt-2">
                  {analyticsData.complaintsByType.map((item, i) => (
                    <div
                      key={item.name}
                      className="flex items-center gap-1.5 text-xs text-muted-foreground"
                    >
                      <div
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />
                      {item.name.replace("_", " ")}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-20">
                <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
                  <FileTextOutlined className="text-2xl text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  {t("adminDashboard.noCategoryData")}
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                  {t("adminDashboard.categoryHint")}
                </p>
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
            className="dashboard-card border-2"
          >
            <h3 className="font-semibold text-foreground mb-4">
              {t("adminDashboard.byDepartment")}
            </h3>
            {hasDepartmentData ? (
              <ResponsiveContainer width="100%" height={isMobile ? 250 : 280}>
                <BarChart
                  data={analyticsData.complaintsByDept}
                  layout="vertical"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(214 20% 91%)"
                  />
                  <XAxis type="number" tick={{ fontSize: isMobile ? 11 : 12 }}  label={{ value: t("adminDashboard.countAxis"), position: 'insideBottom', offset: -15, fontSize: 15 }}/>
                  <YAxis
                    dataKey="dept"
                    type="category"
                    tick={false}
                    width={40}
                  />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    fill="#7B55E0"
                    radius={[0, 6, 6, 0]}
                    barSize={80}
                  >
                    <LabelList
                      dataKey="dept"
                      position="insideLeft"
                      offset={8}
                      style={{ fill: "white", fontSize: 12, fontWeight: 500 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-24">
                <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
                  <TeamOutlined className="text-2xl text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  {t("adminDashboard.noDeptData")}
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                  {t("adminDashboard.deptHint")}
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
};

export default AdminDashboard;
