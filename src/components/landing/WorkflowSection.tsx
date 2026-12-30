import {
  CheckCircleOutlined,
  ClusterOutlined,
  MessageOutlined,
  RobotOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const WORKFLOW_STEPS = [
  { icon: <MessageOutlined />, titleKey: "landing.wf1Title", descKey: "landing.wf1Desc", tone: "from-cyan-500 to-blue-500" },
  { icon: <ClusterOutlined />, titleKey: "landing.wf2Title", descKey: "landing.wf2Desc", tone: "from-blue-600 to-indigo-500" },
  { icon: <RobotOutlined />, titleKey: "landing.wf3Title", descKey: "landing.wf3Desc", tone: "from-violet-500 to-fuchsia-500" },
  { icon: <TeamOutlined />, titleKey: "landing.wf4Title", descKey: "landing.wf4Desc", tone: "from-indigo-500 to-sky-500" },
  { icon: <CheckCircleOutlined />, titleKey: "landing.wf5Title", descKey: "landing.wf5Desc", tone: "from-emerald-500 to-teal-500" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const WorkflowSection = () => {
  const { t } = useTranslation();

  return (
    <section id="how-it-works" className="cc-section bg-background">
      <div className="cc-container">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="cc-section-head"
        >
          <span className="cc-eyebrow">{t("landing.workflowEyebrow")}</span>
          <h2 className="cc-h2">
            {t("landing.workflowTitleBefore")}{" "}
            <span className="cc-gradient-text">{t("landing.workflowTitleAccent")}</span>
          </h2>
          <p className="cc-lede">{t("landing.workflowDesc")}</p>
        </motion.div>

        <div className="relative">
          {/* Connecting rail on desktop */}
          <div
            aria-hidden="true"
            className="absolute inset-x-6 top-8 hidden h-0.5 bg-gradient-to-r from-cyan-500/20 via-violet-500/45 to-emerald-500/20 lg:block"
          />

          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STEPS.map((step, i) => (
              <motion.li
                key={step.titleKey}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: i * 0.08, ease: EASE }}
                className="relative flex flex-col items-start rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-xs)] transition-colors hover:border-primary/35 lg:items-center lg:text-center"
              >
                <span
                  className={`relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-xl text-white shadow-md ${step.tone}`}
                >
                  {step.icon}
                </span>
                <span className="mt-4 font-mono text-[11px] font-bold tracking-widest text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-1.5 font-display text-sm font-bold text-foreground sm:text-base">
                  {t(step.titleKey)}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                  {t(step.descKey)}
                </p>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default WorkflowSection;
