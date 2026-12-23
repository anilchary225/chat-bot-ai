import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import LuminousType from "./LuminousType";

const DESKTOP_QUOTE_LINES = [
  "Every great career, product, and breakthrough",
  "begins with one honest draft —",
  "start before you feel ready, and keep building.",
];

const MOBILE_QUOTE_LINES = [
  "Every great career, product,",
  "and breakthrough begins with",
  "one honest draft — start before",
  "you feel ready, and keep building.",
];

/**
 * Motivational closing quote placed below FAQ, using the hero section's
 * masked line-by-line reveal and luminous warm-orange spotlight illumination.
 */
export default function QuoteSection() {
  const reduce = useReducedMotion();
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  return (
    <section className="quote-section" aria-label="Motivational quote">
      <div className="quote-container">
        <div className="wp-eyebrow">
          <span>Keep Building</span>
        </div>

        <LuminousType
          as="h2"
          id="quote-title"
          trigger="scroll"
          delay={0.08}
          stagger={0.12}
          className="quote-headline"
          lines={isMobile ? MOBILE_QUOTE_LINES : DESKTOP_QUOTE_LINES}
        />

        <motion.p
          className="quote-caption"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{
            duration: reduce ? 0 : 0.6,
            delay: reduce ? 0 : 0.45,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          Built for students, dreamers, and builders everywhere.
        </motion.p>
      </div>
    </section>
  );
}
