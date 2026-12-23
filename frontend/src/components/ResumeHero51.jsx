import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import MaskedLinesReveal from "./MaskedLinesReveal";
import LuminousType from "./LuminousType";

import { resumeTemplates } from "./resumeTemplates";

const accents = {
  "classic-clean": "#111827", "modern-blue": "#164fff", "minimal-slate": "#374151",
  classic: "#1f2937", faang: "#a43f10", witch: "#234db2", professional: "#523188",
  modern: "#0f766e", compact: "#222831", executive: "#703f28", minimal: "#285443",
};
const RESUME_TEMPLATES = resumeTemplates.map(([id, name]) => ({ id, name, accent: accents[id] }));
const WALL_ROWS = [
  [0, 1, 2, 3, 4, 5],
  [8, 9, 10, 6, 7, 2],
  [6, 7, 0, 8, 9, 10],
];

function MockLines({ widths, accent = false }) {
  return (
    <div className="rh51-mock-lines">
      {widths.map((w, i) => (
        <span
          key={i}
          className={`rh51-mbar${accent && i === 0 ? " is-head" : ""}`}
          style={{ width: `${w}%` }}
        />
      ))}
    </div>
  );
}

function MockBullets({ count = 3 }) {
  return (
    <div className="rh51-mock-bullets">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rh51-mbullet-row">
          <span className="rh51-mdot" />
          <span className="rh51-mbar" style={{ width: `${88 - (i % 3) * 14}%` }} />
        </div>
      ))}
    </div>
  );
}

function ResumeWallCard({ tpl, active, onSelect }) {
  const centered = ["classic", "witch", "compact", "professional"].includes(tpl.id);
  const banner = tpl.id === "professional";
  return (
    <button type="button" className={`rh51-wall-card${active ? " is-active" : ""}`}
      onClick={() => onSelect(tpl.id)} aria-pressed={active}
      aria-label={`Select ${tpl.name} resume format`} style={{ "--tpl-accent": tpl.accent }}>
      <div className="rh51-card-meta">
        <span className="rh51-card-name">{tpl.name}</span>
        <span className="rh51-card-ats">A4</span>
      </div>
      <div className="rh51-card-paper" aria-hidden="true"
        style={{ padding: 14, gap: tpl.id === "compact" ? 6 : 10 }}>
        <div style={{ padding: banner ? 6 : 0, background: banner ? tpl.accent : "transparent" }}>
          <span className="rh51-mbar" style={{ width: "60%", height: 7, margin: centered ? "auto" : 0,
            background: banner ? "#fff" : tpl.accent }} />
        </div>
        <span className="rh51-mbar" style={{ width: "78%", marginInline: centered ? "auto" : 0 }} />
        <MockLines widths={[40, 100, 95, 73]} accent />
        <MockLines widths={[32, 100]} accent />
        <MockBullets count={tpl.id === "faang" ? 4 : 2} />
        <MockLines widths={[49, 96, 78]} accent />
        <MockBullets />
        <MockLines widths={[35, 87, 64]} accent />
      </div>
    </button>
  );
}

const HERO_HEADLINES = [
  ["You’ve done the work.", "Does your resume show it?"],
  ["New job description?", "Your resume shouldn’t stay the same."],
  ["How well does your resume", "match the job you want?"],
  ["Your projects deserve more", "than a list of tools."],
  ["First job? You have more", "to say than you think."],
];

export default function ResumeHero51() {
  const reduce = useReducedMotion();
  const [selectedId, setSelectedId] = useState(RESUME_TEMPLATES[0].id);
  const [headlineIdx, setHeadlineIdx] = useState(0);
  const selected = RESUME_TEMPLATES.find((t) => t.id === selectedId) || RESUME_TEMPLATES[0];

  useEffect(() => {
    if (reduce) return undefined;
    const timer = window.setInterval(() => {
      setHeadlineIdx((prev) => (prev + 1) % HERO_HEADLINES.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [reduce]);

  return (
    <section className="rh51-hero" aria-labelledby="rh51-title">
      {/* Left: Perspective Receding Wall of Real A4 Resume Formats */}
      <motion.div
        className="rh51-wall-viewport"
        aria-label="Resume templates perspective wall"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className={`rh51-wall-plane${reduce ? " is-reduced" : ""}`}>
          {WALL_ROWS.map((row, rowIdx) => (
            <div
              key={rowIdx}
              className={`rh51-wall-row ${rowIdx % 2 === 1 ? "is-offset" : ""}`}
            >
              {row.map((tplIndex, colIdx) => {
                const tpl = RESUME_TEMPLATES[tplIndex];
                return (
                  <ResumeWallCard
                    key={`${rowIdx}-${colIdx}-${tpl.id}`}
                    tpl={tpl}
                    active={selectedId === tpl.id}
                    onSelect={setSelectedId}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="rh51-wall-fade" aria-hidden="true" />
      </motion.div>

      {/* Right: Zenoxi Heading UI & CTAs */}
      <div className="rh51-copy-col">
        <MaskedLinesReveal
          as="div"
          className="new-hero-eyebrow"
          delay={0.04}
          lines={["ZENOXI RESUME TOOLS"]}
        />
        <div className="rh51-headline-slot">
          <AnimatePresence mode="wait">
            <motion.div
              key={headlineIdx}
              initial={reduce ? false : { opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0, y: -10, transition: { duration: 0.24, ease: [0.4, 0, 1, 1] } }}
            >
              <LuminousType
                as="h1"
                id="rh51-title"
                delay={0.05}
                stagger={0.09}
                className="rh51-headline"
                lines={HERO_HEADLINES[headlineIdx]}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.p
          className="rh51-blurb"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
        >
          Compare your resume with a job, confirm missing skills, and review project bullets and your summary. Choose from eight layouts for PDF or Word.
        </motion.p>

        <motion.div
          className="rh51-cta-row"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.44, ease: [0.16, 1, 0.3, 1] }}
        >
          <a href={`/resume?app=true&template=${selected.id}`} className="rh51-pill-btn">
            Use {selected.name}
          </a>
          <a href="#resume-templates" className="rh51-link-btn">
            <span>Explore templates</span>
            <ArrowRight size={15} />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
