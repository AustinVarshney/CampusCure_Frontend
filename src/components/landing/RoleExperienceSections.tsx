import {
  BarChartOutlined,
  CheckCircleFilled,
  FileImageOutlined,
  LineChartOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const EASE = [0.22, 1, 0.36, 1] as const;

const RoleExperienceSections = () => {
  const { t } = useTranslation();

  return (
    <div id="benefits" className="divide-y divide-border/70">
      {/* ── A. STUDENTS ─────────────────────────────────────────── */}
      <section className="cc-section bg-background">
        <div className="cc-container">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-70px" }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <span className="cc-eyebrow">
                <UserOutlined className="text-primary" />
                {t("landing.rolesStudentEyebrow")}
              </span>
              <h2 className="cc-h2 mt-5">
                {t("landing.rolesStudentTitleBefore")}{" "}
                <span className="cc-gradient-text">
                  {t("landing.rolesStudentTitleAccent")}
                </span>
              </h2>
              <p className="cc-lede mt-4">{t("landing.rolesStudentDesc")}</p>

              <ul className="mt-7 space-y-3">
                {[
                  "landing.rolesStudentPoint1",
                  "landing.rolesStudentPoint2",
                  "landing.rolesStudentPoint3",
                  "landing.rolesStudentPoint4",
                ].map((key) => (
                  <li key={key} className="flex items-start gap-3 text-sm text-foreground">
                    <CheckCircleFilled className="mt-0.5 shrink-0 text-cyan-500" />
                    <span>{t(key)}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Laptop Mockup */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-70px" }}
              transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
              whileHover={{ y: -4 }}
              className="relative"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-10 -bottom-3 h-16 rounded-full bg-cyan-500/20 blur-2xl"
              />
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-xl)]">
                <div className="flex items-center gap-2 border-b border-border bg-surface px-4 py-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                  <span className="ml-2 rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {t("landing.rolesStudentMockTitle")}
                  </span>
                </div>

                <div className="space-y-3 p-5">
                  <div className="flex items-center gap-3 rounded-xl border border-cyan-500/25 bg-cyan-500/8 p-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-500 text-white">
                      <FileImageOutlined />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {t("landing.aiCap1Title")}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {t("landing.previewRow2Title")}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { label: t("landing.previewOpen"), val: "2", tone: "text-amber-500" },
                      { label: t("landing.previewAnswered"), val: "14", tone: "text-cyan-500" },
                      { label: t("landing.previewResolved"), val: "19", tone: "text-emerald-500" },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded-xl border border-border bg-surface p-3 text-center"
                      >
                        <div className={`font-display text-xl font-extrabold ${s.tone}`}>
                          {s.val}
                        </div>
                        <div className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {s.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {/* Laptop base bar */}
              <div className="mx-auto h-2 w-[88%] rounded-b-xl border-x border-b border-border bg-muted/70" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── B. FACULTY ──────────────────────────────────────────── */}
      <section className="cc-section bg-surface">
        <div className="cc-container">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            {/* Mockup first on desktop for visual rhythm */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-70px" }}
              transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
              whileHover={{ y: -4 }}
              className="relative order-2 lg:order-1"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-10 -bottom-3 h-16 rounded-full bg-violet-500/20 blur-2xl"
              />
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-xl)]">
                <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {t("landing.rolesFacultyMockTitle")}
                  </span>
                  <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-bold text-violet-600 dark:text-violet-300">
                    {t("landing.rolesFacultyDraftBadge")}
                  </span>
                </div>

                <div className="space-y-3 p-5">
                  <div className="rounded-xl border border-violet-500/25 bg-violet-500/8 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-violet-600 dark:text-violet-300">
                      <RobotOutlined />
                      {t("landing.rolesFacultyDraftLabel")}
                    </div>
                    <div className="mt-3 space-y-2">
                      <div className="h-2.5 w-11/12 rounded-full bg-violet-500/20" />
                      <div className="h-2.5 w-4/5 rounded-full bg-violet-500/15" />
                      <div className="h-2.5 w-2/3 rounded-full bg-violet-500/15" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-xs">
                    <span className="font-semibold text-foreground">
                      {t("landing.previewRow1Title")}
                    </span>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                      {t("landing.previewRow2Status")}
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-70px" }}
              transition={{ duration: 0.5, ease: EASE }}
              className="order-1 lg:order-2"
            >
              <span className="cc-eyebrow">
                <TeamOutlined className="text-violet-500" />
                {t("landing.rolesFacultyEyebrow")}
              </span>
              <h2 className="cc-h2 mt-5">
                {t("landing.rolesFacultyTitleBefore")}{" "}
                <span className="bg-gradient-to-r from-violet-500 to-blue-500 bg-clip-text text-transparent">
                  {t("landing.rolesFacultyTitleAccent")}
                </span>
              </h2>
              <p className="cc-lede mt-4">{t("landing.rolesFacultyDesc")}</p>

              <ul className="mt-7 space-y-3">
                {[
                  "landing.rolesFacultyPoint1",
                  "landing.rolesFacultyPoint2",
                  "landing.rolesFacultyPoint3",
                  "landing.rolesFacultyPoint4",
                ].map((key) => (
                  <li key={key} className="flex items-start gap-3 text-sm text-foreground">
                    <CheckCircleFilled className="mt-0.5 shrink-0 text-violet-500" />
                    <span>{t(key)}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── C. ADMINISTRATORS ───────────────────────────────────── */}
      <section className="cc-section bg-background">
        <div className="cc-container">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-70px" }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <span className="cc-eyebrow">
                <SafetyCertificateOutlined className="text-emerald-500" />
                {t("landing.rolesAdminEyebrow")}
              </span>
              <h2 className="cc-h2 mt-5">
                {t("landing.rolesAdminTitleBefore")}{" "}
                <span className="bg-gradient-to-r from-blue-600 to-emerald-500 bg-clip-text text-transparent">
                  {t("landing.rolesAdminTitleAccent")}
                </span>
              </h2>
              <p className="cc-lede mt-4">{t("landing.rolesAdminDesc")}</p>

              <ul className="mt-7 space-y-3">
                {[
                  "landing.rolesAdminPoint1",
                  "landing.rolesAdminPoint2",
                  "landing.rolesAdminPoint3",
                  "landing.rolesAdminPoint4",
                ].map((key) => (
                  <li key={key} className="flex items-start gap-3 text-sm text-foreground">
                    <CheckCircleFilled className="mt-0.5 shrink-0 text-emerald-500" />
                    <span>{t(key)}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Command Center Analytics Mockup */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-70px" }}
              transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
              whileHover={{ y: -4 }}
              className="relative"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-10 -bottom-3 h-16 rounded-full bg-emerald-500/18 blur-2xl"
              />
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-xl)]">
                <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {t("landing.rolesAdminMockTitle")}
                  </span>
                  <LineChartOutlined className="text-emerald-500" />
                </div>

                <div className="space-y-4 p-5">
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { label: t("landing.rolesAdminMetric1"), val: "94%" },
                      { label: t("landing.rolesAdminMetric2"), val: "18h" },
                      { label: t("landing.rolesAdminMetric3"), val: "12" },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-border bg-surface p-3"
                      >
                        <div className="font-display text-lg font-extrabold text-foreground sm:text-xl">
                          {m.val}
                        </div>
                        <div className="mt-0.5 truncate text-[10px] font-medium text-muted-foreground">
                          {m.label}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Animated Bar Visualization */}
                  <div className="rounded-xl border border-border bg-surface p-4">
                    <div className="mb-3 flex items-center justify-between text-xs font-semibold text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <BarChartOutlined className="text-blue-500" />
                        IT · Civil · Electrical · Hostel
                      </span>
                    </div>
                    <div className="flex h-24 items-end gap-3">
                      {[72, 54, 88, 63, 92, 78].map((pct, i) => (
                        <motion.div
                          key={i}
                          initial={{ scaleY: 0 }}
                          whileInView={{ scaleY: 1 }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.5, delay: 0.1 + i * 0.06, ease: EASE }}
                          style={{ height: `${pct}%`, transformOrigin: "bottom" }}
                          className="flex-1 rounded-t-lg bg-gradient-to-t from-blue-600/80 to-cyan-400 will-change-transform"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default RoleExperienceSections;
