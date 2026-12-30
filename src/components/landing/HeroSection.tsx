import {
  ArrowRightOutlined,
  CheckCircleFilled,
  SafetyCertificateFilled,
  ThunderboltFilled,
} from "@ant-design/icons";
import { motion, useScroll, useTransform } from "framer-motion";
import { lazy, Suspense, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import CampusSceneFallback from "@/components/landing/CampusSceneFallback";

// Lazy-load the Three.js / React Three Fiber bundle so the hero headline and
// navigation paint immediately while the 3D campus hydrates cleanly.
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
  const sectionRef = useRef<HTMLElement>(null);

  // GPU-only subtle parallax: each layer shifts vertically at its own speed
  // while the hero scrolls out of view.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const orbAY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const orbBY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const sceneY = useTransform(scrollYProgress, [0, 1], [0, -32]);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[92vh] items-center overflow-hidden pb-16 pt-28 sm:pb-20 sm:pt-32"
    >
      {/* Backdrop: subtle architectural grid & two soft color washes */}
      <div className="cc-grid" aria-hidden="true" />
      <motion.div
        aria-hidden="true"
        style={{ y: orbAY }}
        className="cc-orb cc-animate-float-a -left-32 top-10 h-96 w-96 bg-cyan-400/12 will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        style={{ y: orbBY }}
        className="cc-orb cc-animate-float-b -right-24 top-1/3 h-80 w-80 bg-violet-400/10 will-change-transform"
      />

      <div className="cc-container relative">
        <motion.div
          initial="hidden"
          animate="show"
          transition={{ staggerChildren: 0.08, delayChildren: 0.04 }}
          className="grid min-w-0 items-center gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12"
        >
          {/* ── Copy ─────────────────────────────────────────────────── */}
          <div className="min-w-0 text-center lg:text-left">
            <motion.div variants={fadeUp} transition={{ duration: 0.45, ease: EASE }}>
              <span className="cc-eyebrow">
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
              className="cc-display mt-5"
            >
              {t("landing.heroTitleBefore")}{" "}
              <span className="bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-500 bg-clip-text text-transparent">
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
              className="cc-lede mx-auto mt-4 max-w-xl lg:mx-0"
            >
              {t("landing.heroDesc")}
            </motion.p>

            <motion.div
              variants={fadeUp}
              transition={{ duration: 0.45, ease: EASE }}
              className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start"
            >
              <button
                onClick={() => navigate("/register")}
                className="cc-btn cc-btn-primary cc-btn--lg group"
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
                className="cc-btn cc-btn-secondary cc-btn--lg"
              >
                {t("landing.heroCtaSecondary")}
              </button>
            </motion.div>

            <motion.ul
              variants={fadeUp}
              transition={{ duration: 0.45, ease: EASE }}
              className="mt-7 flex flex-wrap justify-center gap-2.5 lg:justify-start"
            >
              {CHIPS.map((chip) => (
                <li key={chip.key} className="cc-chip">
                  <span className="text-cyan-500">{chip.icon}</span>
                  {t(chip.key)}
                </li>
              ))}
            </motion.ul>
          </div>

          {/* ── Interactive 3D Campus Scene (Lazy-Loaded) ─────────────── */}
          <motion.div
            variants={fadeUp}
            style={{ y: sceneY }}
            transition={{ duration: 0.65, ease: EASE }}
            className="relative mx-auto w-full min-w-0 max-w-xl will-change-transform lg:max-w-none"
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-8 -bottom-2 h-24 rounded-full bg-cyan-500/20 blur-3xl"
            />
            <div className="relative h-[320px] w-full sm:h-[400px] lg:h-[460px]">
              <Suspense fallback={<CampusSceneFallback />}>
                <CampusScene />
              </Suspense>
            </div>
            <p className="mt-2.5 text-center text-xs font-medium text-muted-foreground lg:text-right">
              {t("landing.heroSceneHint")}
            </p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
