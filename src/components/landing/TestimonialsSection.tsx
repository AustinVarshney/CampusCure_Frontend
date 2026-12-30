import { StarFilled } from "@ant-design/icons";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const TESTIMONIALS = [
  {
    name: "Ankit Sharma",
    roleKey: "landing.quote1Role",
    quoteKey: "landing.quote1Text",
    initials: "AS",
    tile: "",
    rating: 5,
  },
  {
    name: "Dr. Priya Mehta",
    roleKey: "landing.quote2Role",
    quoteKey: "landing.quote2Text",
    initials: "PM",
    tile: "cc-icon-tile--violet",
    rating: 5,
  },
  {
    name: "Rahul Verma",
    roleKey: "landing.quote3Role",
    quoteKey: "landing.quote3Text",
    initials: "RV",
    tile: "cc-icon-tile--emerald",
    rating: 4,
  },
  {
    name: "Prof. Suresh Iyer",
    roleKey: "landing.quote4Role",
    quoteKey: "landing.quote4Text",
    initials: "SI",
    tile: "cc-icon-tile--amber",
    rating: 5,
  },
  {
    name: "Sneha Patel",
    roleKey: "landing.quote5Role",
    quoteKey: "landing.quote5Text",
    initials: "SP",
    tile: "cc-icon-tile--rose",
    rating: 5,
  },
  {
    name: "Rajesh Kumar",
    roleKey: "landing.quote6Role",
    quoteKey: "landing.quote6Text",
    initials: "RK",
    tile: "",
    rating: 4,
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const Stars = ({ rating }: { rating: number }) => {
  const { t } = useTranslation();
  return (
  <div
    className="flex shrink-0 gap-0.5"
    aria-label={t("landing.ratedAria", { rating })}
  >
    {Array.from({ length: 5 }).map((_, i) => (
      <StarFilled
        key={i}
        style={{ fontSize: 11 }}
        className={i < rating ? "text-amber-500" : "text-border"}
      />
    ))}
  </div>
  );
};

const TestimonialsSection = () => {
  const { t } = useTranslation();
  return (
  <section id="testimonials" className="cc-section cc-section--muted">
    <div className="cc-container">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.55, ease: EASE }}
        className="cc-section-head"
      >
        <span className="cc-eyebrow">{t("landing.testimonialsEyebrow")}</span>
        <h2 className="cc-h2">
          {t("landing.testimonialsTitleBefore")}{" "}
          <span className="cc-gradient-text">{t("landing.testimonialsTitleAccent")}</span>
        </h2>
        <p className="cc-lede">
          {t("landing.testimonialsDesc")}
        </p>
      </motion.div>

      {/* Masonry-ish columns: quotes vary in length, and equal-height grid
          cells would leave a ragged band of whitespace under the short ones. */}
      <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        {TESTIMONIALS.map((item, i) => (
          <motion.figure
            key={item.name}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.5, delay: (i % 3) * 0.08, ease: EASE }}
            className="cc-card cc-card--interactive mb-5 break-inside-avoid p-6"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              className="h-7 w-7 fill-brand-500/20"
            >
              <path d="M13 22c0 3.3-2.7 6-6 6H6v-4h1c1.1 0 2-.9 2-2v-1H4V8h9v14Zm15 0c0 3.3-2.7 6-6 6h-1v-4h1c1.1 0 2-.9 2-2v-1h-5V8h9v14Z" />
            </svg>

            <blockquote className="mt-3 text-[15px] leading-relaxed text-foreground">
              {t(item.quoteKey)}
            </blockquote>

            <figcaption className="mt-5 flex items-center gap-3 border-t border-border pt-4">
              <span
                className={
                  "cc-icon-tile cc-icon-tile--sm text-xs font-bold " + item.tile
                }
              >
                {item.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">
                  {item.name}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {t(item.roleKey)}
                </span>
              </span>
              <Stars rating={item.rating} />
            </figcaption>
          </motion.figure>
        ))}
      </div>
    </div>
  </section>
  );
};

export default TestimonialsSection;
