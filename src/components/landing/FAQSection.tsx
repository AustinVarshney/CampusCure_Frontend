import { PlusOutlined } from "@ant-design/icons";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const FAQS = [
  { qKey: "landing.faq1Q", aKey: "landing.faq1A" },
  { qKey: "landing.faq2Q", aKey: "landing.faq2A" },
  { qKey: "landing.faq3Q", aKey: "landing.faq3A" },
  { qKey: "landing.faq4Q", aKey: "landing.faq4A" },
  { qKey: "landing.faq5Q", aKey: "landing.faq5A" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const FAQSection = () => {
  const { t } = useTranslation();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="cc-section">
      <div className="cc-container">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55, ease: EASE }}
          className="cc-section-head"
        >
          <span className="cc-eyebrow">{t("landing.faqEyebrow")}</span>
          <h2 className="cc-h2">
            {t("landing.faqTitleBefore")}{" "}
            <span className="cc-gradient-text">{t("landing.faqTitleAccent")}</span>
          </h2>
        </motion.div>

        <div className="mx-auto max-w-3xl space-y-3">
          {FAQS.map((faq, index) => {
            const open = openIndex === index;
            return (
              <motion.div
                key={faq.qKey}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.45, delay: index * 0.06, ease: EASE }}
                className={
                  "cc-card overflow-hidden transition-colors " +
                  (open ? "border-brand-500/40" : "")
                }
              >
                <h3>
                  <button
                    onClick={() => setOpenIndex(open ? null : index)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-accent/50 sm:px-6"
                  >
                    <span className="font-display text-[15px] font-semibold tracking-tight sm:text-base">
                      {t(faq.qKey)}
                    </span>
                    <span
                      className={
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-[transform,background-color,color] duration-300 " +
                        (open
                          ? "rotate-45 bg-brand-600 text-white"
                          : "bg-accent text-brand-700")
                      }
                    >
                      {/* One icon rotated 45° instead of swapping plus for
                          minus — the transition reads as a single motion. */}
                      <PlusOutlined style={{ fontSize: 11 }} />
                    </span>
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <p className="border-t border-border px-5 py-4 text-sm leading-relaxed text-muted-foreground sm:px-6">
                        {t(faq.aKey)}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
