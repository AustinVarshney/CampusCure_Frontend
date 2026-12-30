import {
  BookOutlined,
  CompassOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { AnimatePresence, motion } from "framer-motion";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

type HotspotId = "student" | "faculty" | "admin" | "ai" | "knowledge";

interface Hotspot {
  id: HotspotId;
  titleKey: string;
  tagKey: string;
  descKey: string;
  icon: ReactNode;
  color: string;
  dotColor: string;
  // Position inside the 640x380 isometric SVG canvas
  cx: number;
  cy: number;
}

const HOTSPOTS: Hotspot[] = [
  {
    id: "ai",
    titleKey: "landing.campusHotspotAiTitle",
    tagKey: "landing.campusHotspotAiTag",
    descKey: "landing.campusHotspotAiDesc",
    icon: <RobotOutlined />,
    color: "text-cyan-500 bg-cyan-500/12 border-cyan-500/30",
    dotColor: "#22D3EE",
    cx: 320,
    cy: 185,
  },
  {
    id: "student",
    titleKey: "landing.campusHotspotStudentTitle",
    tagKey: "landing.campusHotspotStudentTag",
    descKey: "landing.campusHotspotStudentDesc",
    icon: <UserOutlined />,
    color: "text-blue-500 bg-blue-500/12 border-blue-500/30",
    dotColor: "#2563EB",
    cx: 155,
    cy: 130,
  },
  {
    id: "faculty",
    titleKey: "landing.campusHotspotFacultyTitle",
    tagKey: "landing.campusHotspotFacultyTag",
    descKey: "landing.campusHotspotFacultyDesc",
    icon: <TeamOutlined />,
    color: "text-violet-500 bg-violet-500/12 border-violet-500/30",
    dotColor: "#8B5CF6",
    cx: 485,
    cy: 130,
  },
  {
    id: "admin",
    titleKey: "landing.campusHotspotAdminTitle",
    tagKey: "landing.campusHotspotAdminTag",
    descKey: "landing.campusHotspotAdminDesc",
    icon: <SafetyCertificateOutlined />,
    color: "text-emerald-500 bg-emerald-500/12 border-emerald-500/30",
    dotColor: "#10B981",
    cx: 165,
    cy: 268,
  },
  {
    id: "knowledge",
    titleKey: "landing.campusHotspotKnowledgeTitle",
    tagKey: "landing.campusHotspotKnowledgeTag",
    descKey: "landing.campusHotspotKnowledgeDesc",
    icon: <BookOutlined />,
    color: "text-amber-500 bg-amber-500/12 border-amber-500/30",
    dotColor: "#F59E0B",
    cx: 475,
    cy: 268,
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const InteractiveCampusSection = () => {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<HotspotId>("ai");
  const active = HOTSPOTS.find((h) => h.id === selectedId) ?? HOTSPOTS[0];
  const center = HOTSPOTS[0];

  return (
    <section id="campus-map" className="cc-section bg-surface">
      <div className="cc-container">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="cc-section-head"
        >
          <span className="cc-eyebrow">
            <CompassOutlined className="text-primary" />
            {t("landing.campusEyebrow")}
          </span>
          <h2 className="cc-h2">
            {t("landing.campusTitleBefore")}{" "}
            <span className="cc-gradient-text">{t("landing.campusTitleAccent")}</span>
          </h2>
          <p className="cc-lede">{t("landing.campusDesc")}</p>
        </motion.div>

        <div className="grid items-center gap-6 lg:grid-cols-[1.35fr_0.65fr]">
          {/* Isometric Campus Map */}
          <div className="relative overflow-hidden rounded-3xl border border-border bg-[#07182B] p-4 shadow-[var(--shadow-xl)] sm:p-6">
            <div className="cc-grid cc-grid--dark opacity-45" aria-hidden="true" />
            <svg
              viewBox="0 0 640 380"
              className="relative h-auto w-full select-none"
              role="img"
              aria-label={t("landing.campusTitleAccent")}
            >
              {/* Isometric ground plane */}
              <polygon
                points="320,34 610,190 320,346 30,190"
                fill="rgba(15, 38, 66, 0.85)"
                stroke="rgba(34, 211, 238, 0.25)"
                strokeWidth="1.5"
              />
              {/* Subtle walkways */}
              <line x1="155" y1="130" x2="475" y2="268" stroke="rgba(148,163,184,0.14)" strokeWidth="2" />
              <line x1="485" y1="130" x2="165" y2="268" stroke="rgba(148,163,184,0.14)" strokeWidth="2" />

              {/* Animated connection lines to AI Center */}
              {HOTSPOTS.slice(1).map((h) => {
                const isActive = h.id === selectedId || selectedId === "ai";
                return (
                  <line
                    key={`line-${h.id}`}
                    x1={center.cx}
                    y1={center.cy}
                    x2={h.cx}
                    y2={h.cy}
                    stroke={isActive ? h.dotColor : "rgba(148,163,184,0.28)"}
                    strokeWidth={isActive ? 2.5 : 1.25}
                    strokeDasharray={isActive ? "6 5" : "3 6"}
                    style={{ transition: "stroke 250ms ease, stroke-width 250ms ease" }}
                  />
                );
              })}

              {/* Isometric Building Blocks + Hotspots */}
              {HOTSPOTS.map((h) => {
                const isSelected = h.id === selectedId;
                const w = h.id === "ai" ? 44 : 34;
                const height = h.id === "ai" ? 42 : 28;
                return (
                  <g
                    key={h.id}
                    onClick={() => setSelectedId(h.id)}
                    className="cursor-pointer outline-none"
                    role="button"
                    tabIndex={0}
                    aria-label={t(h.titleKey)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(h.id);
                      }
                    }}
                  >
                    {/* Left wall */}
                    <polygon
                      points={`${h.cx - w},${h.cy} ${h.cx},${h.cy + w * 0.52} ${h.cx},${h.cy + w * 0.52 - height} ${h.cx - w},${h.cy - height}`}
                      fill={isSelected ? h.dotColor : "#102845"}
                      fillOpacity={isSelected ? 0.55 : 0.92}
                      stroke={isSelected ? "#ffffff" : "rgba(148,163,184,0.35)"}
                      strokeWidth={isSelected ? 1.5 : 1}
                    />
                    {/* Right wall */}
                    <polygon
                      points={`${h.cx + w},${h.cy} ${h.cx},${h.cy + w * 0.52} ${h.cx},${h.cy + w * 0.52 - height} ${h.cx + w},${h.cy - height}`}
                      fill={isSelected ? h.dotColor : "#0a1c33"}
                      fillOpacity={isSelected ? 0.35 : 0.96}
                      stroke={isSelected ? "#ffffff" : "rgba(148,163,184,0.28)"}
                      strokeWidth={isSelected ? 1.5 : 1}
                    />
                    {/* Roof */}
                    <polygon
                      points={`${h.cx},${h.cy - height - w * 0.52} ${h.cx + w},${h.cy - height} ${h.cx},${h.cy - height + w * 0.52} ${h.cx - w},${h.cy - height}`}
                      fill={isSelected ? h.dotColor : "#183b63"}
                      stroke={isSelected ? "#ffffff" : h.dotColor}
                      strokeWidth={isSelected ? 2 : 1.2}
                    />
                    {/* Beacon dot */}
                    <circle
                      cx={h.cx}
                      cy={h.cy - height}
                      r={isSelected ? 7 : 5}
                      fill={h.dotColor}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    {/* Label pill */}
                    <text
                      x={h.cx}
                      y={h.cy + w * 0.52 + 18}
                      textAnchor="middle"
                      fill={isSelected ? "#ffffff" : "#cbd5e1"}
                      fontSize="12"
                      fontWeight={isSelected ? "700" : "500"}
                    >
                      {t(h.titleKey)}
                    </text>
                  </g>
                );
              })}
            </svg>

            <p className="relative mt-2 text-center text-xs text-slate-400">
              {t("landing.campusClickPrompt")}
            </p>
          </div>

          {/* Floating Information Card + Quick Buttons */}
          <div className="space-y-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: EASE }}
                className="rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-lg)]"
              >
                <span
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border text-xl ${active.color}`}
                >
                  {active.icon}
                </span>
                <div className="mt-4 inline-block rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t(active.tagKey)}
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-foreground">
                  {t(active.titleKey)}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {t(active.descKey)}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Quick-select pills for mobile & keyboard users */}
            <div className="flex flex-wrap gap-2">
              {HOTSPOTS.map((h) => {
                const isSelected = h.id === selectedId;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setSelectedId(h.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t(h.titleKey)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default InteractiveCampusSection;
