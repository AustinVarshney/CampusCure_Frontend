import {
  ArrowRightOutlined,
  CheckCircleFilled,
  SafetyCertificateFilled,
  ThunderboltFilled,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import CampusSceneFallback from "@/components/landing/CampusSceneFallback";

// Lazy-load the Three.js / React Three Fiber bundle so the hero headline paints instantly.
const CampusScene = lazy(() => import("@/components/landing/CampusScene"));

const CHIPS = [
  { key: "landing.chip1", icon: <ThunderboltFilled /> },
  { key: "landing.chip2", icon: <SafetyCertificateFilled /> },
  { key: "landing.chip3", icon: <CheckCircleFilled /> },
];

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0 },
};

const EASE = [0.22, 1, 0.36, 1] as const;

const HeroSection = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <section className="relative flex min-h-[88vh] w-full items-center overflow-hidden pt-20 lg:min-h-[92vh]">
      {/* ── Full-Width Interactive AMU-Inspired 3D Campus Stage ───────── */}
      <div className="absolute inset-0 z-0 h-full w-full">
        <Suspense fallback={<CampusSceneFallback />}>
          <CampusScene />
        </Suspense>
      </div>

      {/* Balanced directional scrim: crisp readability on the left while leaving
          the entire right side of the AMU-inspired campus bright and clear */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-background via-background/88 via-35% to-transparent lg:via-background/68 lg:via-42% lg:to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-background via-background/40 to-transparent"
      />

      {/* ── Foreground Hero Copy (Left 35–42%) ────────────────────────── */}
      <div className="cc-container pointer-events-none relative z-20 py-14 sm:py-20">
        <motion.div
          initial="hidden"
          animate="show"
          transition={{ staggerChildren: 0.08, delayChildren: 0.04 }}
          className="pointer-events-auto max-w-xl"
        >
          <motion.div variants={fadeUp} transition={{ duration: 0.45, ease: EASE }}>
            <span className="cc-eyebrow bg-card/80 backdrop-blur-md">
              <span className="relative flex h-1.5 w-1.5">
                <span className="cc-animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-cyan-500 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-500" />
              </span>
              {t("landing.heroEyebrow")}
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            transition={{ duration: 0.55, ease: EASE }}
            className="cc-display mt-5 drop-shadow-[0_1px_12px_rgba(0,0,0,0.06)]"
          >
            {t("landing.heroTitleBefore")}{" "}
            <span className="bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-400 bg-clip-text text-transparent">
              {t("landing.heroTitleAccent")}
            </span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            transition={{ duration: 0.45, ease: EASE }}
            className="mt-3 font-display text-base font-semibold tracking-wide text-primary sm:text-lg"
          >
            {t("landing.heroSubtitle")}
          </motion.p>

          <motion.p
            variants={fadeUp}
            transition={{ duration: 0.45, ease: EASE }}
            className="cc-lede mt-4 max-w-lg"
          >
            {t("landing.heroDesc")}
          </motion.p>

          <motion.div
            variants={fadeUp}
            transition={{ duration: 0.45, ease: EASE }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <button
              onClick={() => navigate("/register")}
              className="cc-btn cc-btn-primary cc-btn--lg group shadow-lg"
            >
              {t("landing.heroCtaPrimary")}
              <ArrowRightOutlined className="transition-transform duration-300 group-hover:translate-x-1" />
            </button>
            <button
              onClick={() =>
                document
                  .getElementById("ai-intelligence")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="cc-btn cc-btn-secondary cc-btn--lg bg-card/85 backdrop-blur-md"
            >
              {t("landing.heroCtaSecondary")}
            </button>
          </motion.div>

          <motion.ul
            variants={fadeUp}
            transition={{ duration: 0.45, ease: EASE }}
            className="mt-7 flex flex-wrap gap-2.5"
          >
            {CHIPS.map((chip) => (
              <li key={chip.key} className="cc-chip bg-card/80 backdrop-blur-md">
                <span className="text-cyan-500">{chip.icon}</span>
                {t(chip.key)}
              </li>
            ))}
          </motion.ul>

          <motion.p
            variants={fadeUp}
            transition={{ duration: 0.45, ease: EASE }}
            className="mt-6 text-xs font-medium text-muted-foreground"
          >
            {t("landing.heroAmuNote")}
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
