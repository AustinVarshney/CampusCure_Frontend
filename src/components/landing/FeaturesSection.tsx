import {
  BarChartOutlined,
  BellOutlined,
  CustomerServiceOutlined,
  MessageOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import type { MouseEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";

type Feature = {
  icon: ReactNode;
  titleKey: string;
  descKey: string;
  /** Tonal variant of `.cc-icon-tile`; brand blue when omitted. */
  tile?: string;
  /** Bento span. The first two entries are wide, the rest are single cells. */
  wide?: boolean;
};

const FEATURES: Feature[] = [
  {
    icon: <MessageOutlined />,
    titleKey: "landing.feat1Title",
    descKey: "landing.feat1Desc",
    wide: true,
  },
  {
    icon: <TeamOutlined />,
    titleKey: "landing.feat2Title",
    descKey: "landing.feat2Desc",
    tile: "cc-icon-tile--violet",
    wide: true,
  },
  {
    icon: <BarChartOutlined />,
    titleKey: "landing.feat3Title",
    descKey: "landing.feat3Desc",
    tile: "cc-icon-tile--amber",
  },
  {
    icon: <BellOutlined />,
    titleKey: "landing.feat4Title",
    descKey: "landing.feat4Desc",
    tile: "cc-icon-tile--emerald",
  },
  {
    icon: <SafetyCertificateOutlined />,
    titleKey: "landing.feat5Title",
    descKey: "landing.feat5Desc",
  },
  {
    icon: <CustomerServiceOutlined />,
    titleKey: "landing.feat6Title",
    descKey: "landing.feat6Desc",
    tile: "cc-icon-tile--rose",
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const FeaturesSection = () => {
  const { t } = useTranslation();

  // Updates CSS custom properties directly on the card node to avoid React
  // re-renders on every pointer move (zero JS overhead while hovering).
  const handlePointerMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
  <section id="features" className="cc-section">
    <div className="cc-container">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.55, ease: EASE }}
        className="cc-section-head"
      >
        <span className="cc-eyebrow">{t("landing.featuresEyebrow")}</span>
        <h2 className="cc-h2">
          {t("landing.featuresTitleBefore")}{" "}
          <span className="cc-gradient-text">{t("landing.featuresTitleAccent")}</span>
        </h2>
        <p className="cc-lede">
          {t("landing.featuresDesc")}
        </p>
      </motion.div>

      {/* Bento layout: the two headline capabilities get double-width cells on
          large screens, the supporting four sit underneath at equal weight. */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f, i) => (
          <motion.article
            key={f.titleKey}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, delay: Math.min(i, 4) * 0.06, ease: EASE }}
            onMouseMove={handlePointerMove}
            className={
              "cc-card cc-card--interactive cc-card--accent group relative overflow-hidden p-6 sm:p-7 " +
              (f.wide ? "lg:col-span-2" : "")
            }
          >
            {/* Soft cursor-tracked radial glow; opacity-only transition on hover */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100"
              style={{
                background:
                  "radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), hsl(var(--primary) / 0.11), transparent 70%)",
              }}
            />

            <span className={"cc-icon-tile relative " + (f.tile ?? "")}>{f.icon}</span>

            <h3 className="relative mt-5 font-display text-lg font-bold tracking-tight">
              {t(f.titleKey)}
            </h3>
            <p className="relative mt-2 text-sm leading-relaxed text-muted-foreground">
              {t(f.descKey)}
            </p>
          </motion.article>
        ))}
      </div>
    </div>
  </section>
  );
};

export default FeaturesSection;
