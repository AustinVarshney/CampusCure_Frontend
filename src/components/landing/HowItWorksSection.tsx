import {
  CheckCircleOutlined,
  FormOutlined,
  SearchOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const STEPS = [
  {
    icon: <UserAddOutlined />,
    titleKey: "landing.step1Title",
    descKey: "landing.step1Desc",
    tile: "",
  },
  {
    icon: <FormOutlined />,
    titleKey: "landing.step2Title",
    descKey: "landing.step2Desc",
    tile: "cc-icon-tile--violet",
  },
  {
    icon: <SearchOutlined />,
    titleKey: "landing.step3Title",
    descKey: "landing.step3Desc",
    tile: "cc-icon-tile--amber",
  },
  {
    icon: <CheckCircleOutlined />,
    titleKey: "landing.step4Title",
    descKey: "landing.step4Desc",
    tile: "cc-icon-tile--emerald",
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const HowItWorksSection = () => {
  const { t } = useTranslation();
  return (
  <section id="how-it-works" className="cc-section cc-section--muted">
    <div className="cc-container">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.55, ease: EASE }}
        className="cc-section-head"
      >
        <span className="cc-eyebrow">{t("landing.howEyebrow")}</span>
        <h2 className="cc-h2">
          {t("landing.howTitleBefore")} <span className="cc-gradient-text">{t("landing.howTitleAccent")}</span>
        </h2>
        <p className="cc-lede">
          {t("landing.howDesc")}
        </p>
      </motion.div>

      <div className="relative">
        {/* Rail connecting the steps. Drawn once behind the row rather than as
            a fragment per card, so it stays continuous and lines up with the
            icon centres (top 1.75rem = half of the 3.5rem tile). */}
        <div
          aria-hidden="true"
          className="absolute left-0 right-0 top-7 hidden h-px bg-linear-to-r from-transparent via-border to-transparent lg:block"
        />

        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <motion.li
              key={step.titleKey}
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: i * 0.1, ease: EASE }}
              className="group relative"
            >
              <span
                className={
                  "cc-icon-tile cc-icon-tile--lg relative z-10 ring-8 ring-surface " +
                  step.tile
                }
              >
                {step.icon}
              </span>

              <div className="mt-5">
                <span className="font-mono text-xs font-semibold tracking-widest text-muted-foreground">
                  {t("landing.stepPrefix", { num: String(i + 1).padStart(2, "0") })}
                </span>
                <h3 className="mt-2 font-display text-lg font-bold tracking-tight">
                  {t(step.titleKey)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t(step.descKey)}
                </p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </div>
  </section>
  );
};

export default HowItWorksSection;
