import {
  ArrowRightOutlined,
  CheckCircleFilled,
  PauseCircleOutlined,
  PlayCircleOutlined,
  SafetyCertificateFilled,
  ThunderboltFilled,
} from "@ant-design/icons";
import { AnimatePresence, motion } from "framer-motion";
import { lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import CampusSceneFallback from "@/components/landing/CampusSceneFallback";
import {
  HERO_DEMOS,
  HeroDemoPanelContent,
} from "@/components/landing/heroDemoConfig";

const StudentHeroCanvas = lazy(
  () => import("@/components/landing/StudentHeroExperience"),
);

const CHIPS = [
  { key: "landing.chip1", icon: <ThunderboltFilled /> },
  { key: "landing.chip2", icon: <SafetyCertificateFilled /> },
  { key: "landing.chip3", icon: <CheckCircleFilled /> },
];

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0 },
};

const EASE = [0.22, 1, 0.36, 1] as const;

const HeroSection = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    const rmq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (rmq.matches) setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % HERO_DEMOS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const active = HERO_DEMOS[activeIndex];

  return (
    <section className="relative flex w-full flex-col justify-between overflow-x-clip pt-18 lg:h-screen lg:min-h-[640px] lg:max-h-[900px] lg:pt-20">
      {/* ── Full-Width Studio 3D Background (Boy Student at Laptop) ── */}
      <div className="pointer-events-none absolute inset-0 z-0 hidden lg:block">
        <Suspense fallback={<CampusSceneFallback />}>
          <StudentHeroCanvas activeIndex={activeIndex} isPlaying={isPlaying} />
        </Suspense>
      </div>

      {/* Balanced left-side readability scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 hidden bg-gradient-to-r from-background via-background/86 via-34% to-transparent lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden h-16 bg-gradient-to-t from-background/85 to-transparent lg:block"
      />

      {/* ── Single-Screen Hero Content Container ────────────────────── */}
      <div className="cc-container relative z-20 flex flex-1 flex-col justify-between py-4 sm:py-5 lg:py-6">
        <div className="grid flex-1 items-center gap-6 lg:grid-cols-[minmax(360px,42%)_1fr] lg:gap-8">
          {/* Left Copy Column — Tightened so ALL content & CTAs fit in one screen */}
          <motion.div
            initial="hidden"
            animate="show"
            transition={{ staggerChildren: 0.06, delayChildren: 0.02 }}
            className="max-w-lg"
          >
            <motion.div variants={fadeUp} transition={{ duration: 0.4, ease: EASE }}>
              <span className="cc-eyebrow bg-card/85 backdrop-blur-md">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="cc-animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-cyan-500 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-500" />
                </span>
                {t("landing.heroEyebrow")}
              </span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              transition={{ duration: 0.48, ease: EASE }}
              className="mt-3.5 font-display text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-foreground sm:text-5xl lg:text-[3.35rem]"
            >
              {t("landing.heroTitleBefore")}{" "}
              <span className="bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-400 bg-clip-text text-transparent">
                {t("landing.heroTitleAccent")}
              </span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              transition={{ duration: 0.42, ease: EASE }}
              className="mt-2.5 font-display text-sm font-semibold tracking-wide text-primary sm:text-base"
            >
              {t("landing.heroSubtitle")}
            </motion.p>

            <motion.p
              variants={fadeUp}
              transition={{ duration: 0.42, ease: EASE }}
              className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-[15px]"
            >
              {t("landing.heroDesc")}
            </motion.p>

            {/* Both CTAs side-by-side on one clean row above the fold */}
            <motion.div
              variants={fadeUp}
              transition={{ duration: 0.42, ease: EASE }}
              className="mt-5 flex flex-wrap items-center gap-2.5"
            >
              <button
                onClick={() => navigate("/register")}
                className="cc-btn cc-btn-primary group h-11 px-5 text-sm shadow-md"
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
                className="cc-btn cc-btn-secondary h-11 bg-card/90 px-5 text-sm backdrop-blur-md"
              >
                {t("landing.heroCtaSecondary")}
              </button>
            </motion.div>

            <motion.ul
              variants={fadeUp}
              transition={{ duration: 0.42, ease: EASE }}
              className="mt-4 flex flex-wrap gap-2"
            >
              {CHIPS.map((chip) => (
                <li key={chip.key} className="cc-chip bg-card/85 backdrop-blur-md">
                  <span className="text-cyan-500">{chip.icon}</span>
                  {t(chip.key)}
                </li>
              ))}
            </motion.ul>

            <motion.p
              variants={fadeUp}
              transition={{ duration: 0.42, ease: EASE }}
              className="mt-3 text-[11px] font-medium text-muted-foreground"
            >
              {t("landing.heroAmuNote")}
            </motion.p>
          </motion.div>

          {/* Right Visual Area: Floating card sits cleanly above & right of the laptop, clear of student's head */}
          <div className="relative flex flex-col gap-3 lg:h-full lg:items-end lg:justify-start lg:pt-0">
            {/* Mobile / Tablet 3D canvas stacked cleanly below headline */}
            <div className="relative h-[280px] w-full overflow-hidden rounded-3xl border border-border/70 sm:h-[340px] lg:hidden">
              <Suspense fallback={<CampusSceneFallback />}>
                <StudentHeroCanvas activeIndex={activeIndex} isPlaying={isPlaying} />
              </Suspense>
            </div>

            <div className="relative flex w-full justify-end lg:mr-[-1.5rem] lg:mt-4 lg:w-[272px] lg:translate-x-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, y: 34, scale: 0.65 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 34, scale: 0.65 }}
                  transition={{
                    type: "spring",
                    stiffness: 340,
                    damping: 26,
                    mass: 0.85,
                  }}
                  style={{ transformOrigin: "bottom left" }}
                  className="w-full rounded-2xl border border-border/80 bg-card/94 p-3 shadow-[0_18px_46px_rgba(15,23,42,0.13)] backdrop-blur-md will-change-transform"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm ${active.accent}`}
                      >
                        {active.icon}
                      </span>
                      <div>
                        <p className="text-xs font-bold leading-tight text-foreground">
                          {active.label}
                        </p>
                        <p className="text-[10px] leading-tight text-muted-foreground">
                          {active.shortDesc}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                      Demo
                    </span>
                  </div>
                  <HeroDemoPanelContent id={active.id} />
                  {/* Subtle downward glow pointer connecting card cleanly down to the laptop screen */}
                  <span
                    aria-hidden="true"
                    className="ml-8 mt-2 hidden h-6 w-px bg-gradient-to-b from-cyan-500/80 to-transparent lg:block"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* ── Single-Row Bottom Feature Controls (Hover OR Click Emerges Panel) ── */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 pt-2 sm:overflow-visible lg:justify-end">
          <div className="flex flex-nowrap items-center gap-1.5 sm:flex-wrap lg:justify-end">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? "Pause demo sequence" : "Play demo sequence"}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border/80 bg-card/92 px-3 text-[11px] font-semibold text-foreground shadow-sm backdrop-blur-md transition-colors hover:border-primary/50 cursor-pointer"
            >
              {isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
              <span>{isPlaying ? "Pause" : "Play"}</span>
            </button>

            {HERO_DEMOS.map((demo, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={demo.id}
                  type="button"
                  onMouseEnter={() => {
                    setActiveIndex(idx);
                    setIsPlaying(false);
                  }}
                  onClick={() => {
                    setActiveIndex(idx);
                    setIsPlaying(false);
                  }}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold shadow-sm backdrop-blur-md transition-colors cursor-pointer ${
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-md"
                      : "border-border/80 bg-card/92 text-foreground hover:border-primary/50 hover:bg-card"
                  }`}
                >
                  <span className="inline-flex text-xs">{demo.icon}</span>
                  <span>{demo.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
