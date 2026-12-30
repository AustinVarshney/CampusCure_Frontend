import {
  BarChartOutlined,
  BellOutlined,
  CustomerServiceOutlined,
  MessageOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import type { ReactNode } from "react";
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
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: Math.min(i, 4) * 0.07, ease: EASE }}
            className={
              "cc-card cc-card--interactive cc-card--accent group p-6 sm:p-7 " +
              (f.wide ? "lg:col-span-2" : "")
            }
          >
            <span className={"cc-icon-tile " + (f.tile ?? "")}>{f.icon}</span>

            <h3 className="mt-5 font-display text-lg font-bold tracking-tight">
              {t(f.titleKey)}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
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
