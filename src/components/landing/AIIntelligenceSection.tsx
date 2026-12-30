import {
  CheckCircleFilled,
  ClusterOutlined,
  CopyOutlined,
  FileImageOutlined,
  RobotOutlined,
  SearchOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import type { MouseEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";

type Capability = {
  icon: ReactNode;
  titleKey: string;
  descKey: string;
  accent: string;
  tileBg: string;
};

const CAPABILITIES: Capability[] = [
  {
    icon: <FileImageOutlined />,
    titleKey: "landing.aiCap1Title",
    descKey: "landing.aiCap1Desc",
    accent: "text-cyan-500",
    tileBg: "from-cyan-500/20 to-blue-600/20 border-cyan-500/30",
  },
  {
    icon: <RobotOutlined />,
    titleKey: "landing.aiCap2Title",
    descKey: "landing.aiCap2Desc",
    accent: "text-violet-500",
    tileBg: "from-violet-500/20 to-indigo-600/20 border-violet-500/30",
  },
  {
    icon: <SearchOutlined />,
    titleKey: "landing.aiCap3Title",
    descKey: "landing.aiCap3Desc",
    accent: "text-blue-500",
    tileBg: "from-blue-500/20 to-cyan-500/20 border-blue-500/30",
  },
  {
    icon: <ClusterOutlined />,
    titleKey: "landing.aiCap4Title",
    descKey: "landing.aiCap4Desc",
    accent: "text-emerald-500",
    tileBg: "from-emerald-500/20 to-teal-500/20 border-emerald-500/30",
  },
  {
    icon: <CopyOutlined />,
    titleKey: "landing.aiCap5Title",
    descKey: "landing.aiCap5Desc",
    accent: "text-amber-500",
    tileBg: "from-amber-500/20 to-orange-500/20 border-amber-500/30",
  },
  {
    icon: <ThunderboltOutlined />,
    titleKey: "landing.aiCap6Title",
    descKey: "landing.aiCap6Desc",
    accent: "text-sky-500",
    tileBg: "from-sky-500/20 to-violet-500/20 border-sky-500/30",
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const AIIntelligenceSection = () => {
  const { t } = useTranslation();

  const handlePointerMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <section
      id="ai-intelligence"
      className="cc-section relative overflow-hidden bg-[#07182B] text-white"
    >
      {/* Subtle architectural grid & ambient glow washes */}
      <div className="cc-grid cc-grid--dark opacity-60" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-16 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-10 h-96 w-96 rounded-full bg-violet-500/18 blur-3xl"
      />

      <div className="cc-container relative">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          {/* Copy + headline */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="cc-eyebrow cc-eyebrow--onDark">
              <ThunderboltOutlined className="text-cyan-300" />
              {t("landing.aiEyebrow")}
            </span>

            <h2 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
              {t("landing.aiTitleBefore")}{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-violet-300 bg-clip-text text-transparent">
                {t("landing.aiTitleAccent")}
              </span>
            </h2>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {t("landing.aiDesc")}
            </p>

            <div className="mt-7 flex flex-wrap gap-2.5 text-xs font-medium text-cyan-200/90">
              {["Vision OCR", "Hybrid Search", "RAG Drafts", "Smart Routing"].map(
                (tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/6 px-3 py-1.5 backdrop-blur-sm"
                  >
                    <CheckCircleFilled className="text-cyan-400" />
                    {tag}
                  </span>
                ),
              )}
            </div>
          </motion.div>

          {/* Floating AI Assistant Interface */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
            className="relative"
          >
            {/* Glowing network halo behind the card */}
            <svg
              aria-hidden="true"
              viewBox="0 0 400 260"
              className="pointer-events-none absolute -inset-6 h-[calc(100%+3rem)] w-[calc(100%+3rem)] opacity-35"
            >
              <g stroke="url(#aiNetGrad)" strokeWidth="1.2" fill="none">
                <path d="M20 130 C110 20, 290 20, 380 130" strokeDasharray="4 6" />
                <path d="M20 130 C110 240, 290 240, 380 130" strokeDasharray="4 6" />
              </g>
              <defs>
                <linearGradient id="aiNetGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#22D3EE" stopOpacity="0" />
                  <stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>

            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-white/[0.06] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-6">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-violet-500 text-lg text-white shadow-lg shadow-cyan-500/20">
                    <RobotOutlined />
                  </span>
                  <div>
                    <div className="font-display text-sm font-bold text-white">
                      {t("landing.aiChatTitle")}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-cyan-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {t("landing.aiChatStatus")}
                    </div>
                  </div>
                </div>
                <span className="rounded-full border border-violet-400/35 bg-violet-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-200">
                  {t("landing.aiBadgeLive")}
                </span>
              </div>

              {/* Animated conversation bubbles */}
              <div className="mt-5 space-y-3.5">
                <motion.div
                  initial={{ opacity: 0, x: 12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: 0.2, ease: EASE }}
                  className="ml-auto max-w-[88%] rounded-2xl rounded-tr-sm border border-cyan-400/25 bg-cyan-500/18 px-4 py-3 text-sm text-cyan-50"
                >
                  {t("landing.aiChatUser")}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: 0.35, ease: EASE }}
                  className="mr-auto max-w-[92%] rounded-2xl rounded-tl-sm border border-white/12 bg-white/10 px-4 py-3 text-sm leading-relaxed text-slate-100"
                >
                  {t("landing.aiChatBot")}
                </motion.div>
              </div>

              {/* Simulated input bar */}
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-white/12 bg-black/25 px-3.5 py-2.5 text-xs text-slate-400">
                <SearchOutlined className="text-cyan-400" />
                <span className="truncate">{t("landing.aiChatInputPlaceholder")}</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* 6 Verified AI Capabilities Grid */}
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((cap, i) => (
            <motion.article
              key={cap.titleKey}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.42, delay: Math.min(i, 5) * 0.05, ease: EASE }}
              onMouseMove={handlePointerMove}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-colors duration-200 hover:border-cyan-400/35"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                  background:
                    "radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(34,211,238,0.12), transparent 70%)",
                }}
              />
              <span
                className={`relative inline-flex h-11 w-11 items-center justify-center rounded-xl border bg-gradient-to-br text-lg ${cap.tileBg} ${cap.accent}`}
              >
                {cap.icon}
              </span>
              <h3 className="relative mt-4 font-display text-base font-bold text-white">
                {t(cap.titleKey)}
              </h3>
              <p className="relative mt-2 text-sm leading-relaxed text-slate-300/90">
                {t(cap.descKey)}
              </p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default AIIntelligenceSection;
