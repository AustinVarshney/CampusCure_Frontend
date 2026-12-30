import {
  BookOutlined,
  CheckOutlined,
  DeploymentUnitOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const BENEFITS = [
  {
    icon: <TeamOutlined />,
    titleKey: "landing.benefitStudents",
    tile: "",
    check: "bg-brand-600",
    itemKeys: [
      "landing.benefitStudent1",
      "landing.benefitStudent2",
      "landing.benefitStudent3",
      "landing.benefitStudent4",
    ],
  },
  {
    icon: <BookOutlined />,
    titleKey: "landing.benefitFaculty",
    tile: "cc-icon-tile--violet",
    check: "bg-violet-600",
    itemKeys: [
      "landing.benefitFaculty1",
      "landing.benefitFaculty2",
      "landing.benefitFaculty3",
      "landing.benefitFaculty4",
    ],
  },
  {
    icon: <DeploymentUnitOutlined />,
    titleKey: "landing.benefitAdmins",
    tile: "cc-icon-tile--amber",
    check: "bg-amber-600",
    itemKeys: [
      "landing.benefitAdmin1",
      "landing.benefitAdmin2",
      "landing.benefitAdmin3",
      "landing.benefitAdmin4",
    ],
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const BenefitsSection = () => {
  const { t } = useTranslation();
  return (
  <section id="benefits" className="cc-section">
    <div className="cc-container">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.55, ease: EASE }}
        className="cc-section-head"
      >
        <span className="cc-eyebrow">{t("landing.benefitsEyebrow")}</span>
        <h2 className="cc-h2">
          {t("landing.benefitsTitleBefore")}{" "}
          <span className="cc-gradient-text">{t("landing.benefitsTitleAccent")}</span>{" "}
          {t("landing.benefitsTitleAfter")}
        </h2>
        <p className="cc-lede">
          {t("landing.benefitsDesc")}
        </p>
      </motion.div>

      <div className="grid gap-5 md:grid-cols-3">
        {BENEFITS.map((b, i) => (
          <motion.article
            key={b.titleKey}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: i * 0.1, ease: EASE }}
            className="cc-card cc-card--interactive group flex flex-col p-7 sm:p-8"
          >
            <span className={"cc-icon-tile cc-icon-tile--lg " + b.tile}>
              {b.icon}
            </span>

            <h3 className="mt-6 font-display text-xl font-bold tracking-tight">
              {t(b.titleKey)}
            </h3>

            <ul className="mt-5 space-y-3.5">
              {b.itemKeys.map((itemKey) => (
                <li key={itemKey} className="flex items-start gap-3">
                  <span
                    className={
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white " +
                      b.check
                    }
                  >
                    <CheckOutlined style={{ fontSize: 9 }} />
                  </span>
                  <span className="text-sm leading-relaxed text-muted-foreground">
                    {t(itemKey)}
                  </span>
                </li>
              ))}
            </ul>
          </motion.article>
        ))}
      </div>
    </div>
  </section>
  );
};

export default BenefitsSection;
