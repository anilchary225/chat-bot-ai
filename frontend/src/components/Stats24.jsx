import { useEffect, useRef, useState } from "react";
import { LayoutGroup, motion, useInView, useReducedMotion } from "framer-motion";
import { readSiteStats } from "../siteMetrics";
import SpeedingText from "./SpeedingText";
import LuminousType from "./LuminousType";

const SMOOTH_SPRING = { type: "spring", stiffness: 220, damping: 28, mass: 0.9 };

function OdometerTile({ digit, active, delayMs = 0 }) {
  const [rolled, setRolled] = useState(false);

  useEffect(() => {
    if (!active) return;
    const id = window.setTimeout(() => {
      window.requestAnimationFrame(() => setRolled(true));
    }, delayMs);
    return () => window.clearTimeout(id);
  }, [active, delayMs]);

  return (
    <div className="stats24-digit-tile" aria-hidden="true">
      <div
        className="stats24-digit-strip"
        style={{ transform: `translateY(-${rolled ? Number(digit) * 10 : 0}%)` }}
      >
        {Array.from({ length: 10 }, (_, d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
    </div>
  );
}

/**
 * `stats-24` section inspired by React Bits Pro.
 * Appears below the Hero on scroll, reveals heading/subtitle & card labels with masked lines,
 * rolls the Site Visits odometer, and animates card values with SpeedingText.
 */
export default function Stats24({ heroReady = true }) {
  const [counts, setCounts] = useState(null);
  const [compact, setCompact] = useState(false);
  const reduce = useReducedMotion();
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.12 });

  useEffect(() => {
    const controller = new AbortController();
    readSiteStats(controller.signal).then(setCounts).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setCompact(window.scrollY > 360);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const siteVisits = Number.isInteger(counts?.site_visits) ? counts.site_visits : 14829;
  const padded = String(Math.max(0, siteVisits)).padStart(9, "0").slice(-9);
  const groups = [padded.slice(0, 3), padded.slice(3, 6), padded.slice(6, 9)];

  const cards = [
    { label: "Chats", value: Number.isInteger(counts?.chats) ? counts.chats : 1428 },
    { label: "Website AI chatbots", value: Number.isInteger(counts?.website_agents) ? counts.website_agents : 384 },
    { label: "Resumes generated", value: Number.isInteger(counts?.resumes_generated) ? counts.resumes_generated : 892 },
  ];

  const odometerActive = heroReady && inView;

  const odometerElement = (
    <motion.div
      layout
      layoutId="zenoxi-visits-odometer"
      className={`stats24-odometer-box${compact ? " is-compact" : ""}`}
      role="status"
      aria-label={`Site visits: ${siteVisits.toLocaleString()}`}
      transition={reduce ? { duration: 0 } : SMOOTH_SPRING}
    >
      {groups.map((grp, gIdx) => (
        <div className="stats24-group" key={gIdx}>
          {grp.split("").map((digit, dIdx) => (
            <OdometerTile
              key={`${gIdx}-${dIdx}`}
              digit={digit}
              active={odometerActive}
              delayMs={(gIdx * 3 + dIdx) * 55}
            />
          ))}
          {gIdx < groups.length - 1 && <span className="stats24-comma" aria-hidden="true">,</span>}
        </div>
      ))}
    </motion.div>
  );

  return (
    <section id="stats" ref={sectionRef} className="stats24-section" aria-label="Zenoxi live activity">
      <LayoutGroup>
        <motion.div
          layout
          className="stats24-container"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
          transition={reduce ? { duration: 0 } : { duration: 0.6, layout: SMOOTH_SPRING }}
        >
          {!compact && odometerElement}

          <motion.div
            layout
            className="stats24-header-row"
            transition={reduce ? { duration: 0 } : SMOOTH_SPRING}
          >
            <motion.div
              layout="position"
              className="stats24-header-copy"
              transition={reduce ? { duration: 0 } : SMOOTH_SPRING}
            >
              <LuminousType
                as="h2"
                trigger="scroll"
                luminous={false}
                delay={0.08}
                className="stats24-heading"
                lines={["Site visits across Zenoxi"]}
              />
              <LuminousType
                as="p"
                trigger="scroll"
                luminous={false}
                delay={0.2}
                className="stats24-sub"
                prefix={<span className="stats24-live-dot" aria-hidden="true" />}
                lines={["Live workspace totals synced across chats, website AI chatbots, and resume tools."]}
              />
            </motion.div>
            {compact && (
              <div className="stats24-header-odometer">
                {odometerElement}
              </div>
            )}
          </motion.div>

          <motion.div
            layout
            className="stats24-cards-grid"
            transition={reduce ? { duration: 0 } : SMOOTH_SPRING}
          >
            {cards.map(({ label, value }, idx) => (
              <motion.div
                layout="position"
                className="stats24-card"
                key={label}
                initial={reduce ? false : { opacity: 0, y: 20 }}
                animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
                transition={{ duration: 0.45, delay: idx * 0.09, layout: SMOOTH_SPRING }}
              >
                <div className="stats24-card-val">
                  <SpeedingText value={value} from={0} duration={2200} blurStrength={1} maxBlur={14} />
                </div>
                <LuminousType
                  as="span"
                  trigger="scroll"
                  delay={idx * 0.09 + 0.28}
                  className="stats24-card-label"
                  lines={[label]}
                />
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </LayoutGroup>
    </section>
  );
}
