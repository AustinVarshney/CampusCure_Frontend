import AIIntelligenceSection from "@/components/landing/AIIntelligenceSection";
import CTASection from "@/components/landing/CTASection";
import FAQSection from "@/components/landing/FAQSection";
import FeaturesSection from "@/components/landing/FeaturesSection";
import HeroSection from "@/components/landing/HeroSection";
import InteractiveCampusSection from "@/components/landing/InteractiveCampusSection";
import LandingFooter from "@/components/landing/LandingFooter";
import LandingNavbar from "@/components/landing/LandingNavbar";
import RoleExperienceSections from "@/components/landing/RoleExperienceSections";
import StatsSection from "@/components/landing/StatsSection";
import TestimonialsSection from "@/components/landing/TestimonialsSection";
import WorkflowSection from "@/components/landing/WorkflowSection";
import { ArrowUpOutlined } from "@ant-design/icons";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

/**
 * The public AI-powered CampusCure landing page.
 *
 * Section order:
 * Hero (3D campus) -> AI Intelligence -> Role Experiences (Students / Faculty / Admins)
 * -> Interactive Campus Map -> Bento Features -> Ecosystem Workflow
 * -> Proof (Stats, Testimonials) -> FAQ -> Final CTA.
 */
const LandingPage = () => {
  const { t } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [showTopPill, setShowTopPill] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 36,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 60);
      setShowTopPill(y > 520);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      {/* Subtle scroll-progress hairline driven purely by GPU scaleX */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="fixed inset-x-0 top-0 z-[60] h-[2.5px] origin-left bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 will-change-transform"
      />
      <LandingNavbar scrolled={scrolled} />
      <main>
        <HeroSection />
        <AIIntelligenceSection />
        <RoleExperienceSections />
        <InteractiveCampusSection />
        <FeaturesSection />
        <WorkflowSection />
        <StatsSection />
        <TestimonialsSection />
        <FAQSection />
        <CTASection />
      </main>
      <LandingFooter />

      {/* Scroll-to-top floating pill once scrolled past the hero */}
      <AnimatePresence>
        {showTopPill && (
          <motion.button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label={t("landing.backToTop")}
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.95 }}
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/90 px-3.5 py-2 text-xs font-semibold text-foreground shadow-[var(--shadow-lg)] backdrop-blur-md transition-colors hover:border-primary/40 hover:text-primary will-change-transform sm:bottom-6 sm:right-6"
          >
            <ArrowUpOutlined className="text-[11px]" />
            <span className="hidden sm:inline">{t("landing.backToTop")}</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LandingPage;
