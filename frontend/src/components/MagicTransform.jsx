import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import AuraOrb from "./AuraOrb";

const DEFAULT_DOCS = [
  { id: "raw-1", label: "Draft_CV.pdf", lines: [82, 64, 90, 52, 76] },
  { id: "raw-2", label: "Resume_v1.docx", lines: [70, 88, 56, 78, 62] },
  { id: "raw-3", label: "Portfolio_Notes", lines: [86, 58, 74, 84, 48] },
  { id: "raw-4", label: "Old_Resume.pdf", lines: [66, 80, 68, 54, 88] },
];

const DEFAULT_RESULTS = [
  { id: "ats", tag: "ATS Match", value: "98% Perfect", tone: "#ff6a2b", y: -74, x: 108, rot: -6 },
  { id: "kw", tag: "Keywords", value: "14 / 14 Aligned", tone: "#2dd4bf", y: -30, x: 132, rot: -2 },
  { id: "bullets", tag: "Tailored", value: "Impact Bullets", tone: "#fbbf24", y: 12, x: 124, rot: 2 },
  { id: "pdf", tag: "Export", value: "A4 PDF Ready", tone: "#38bdf8", y: 54, x: 104, rot: 5 },
];

const PARTICLE_COLORS = ["#ff6a2b", "#2dd4bf", "#fbbf24", "#38bdf8", "#f472b6"];

/**
 * Shadow-free adaptation of React Bits Pro `magic-transform-tw`:
 * Raw resume drafts glide left-to-right into a vertical transform beam
 * and emit tailored ATS-matched resume chips and particles on the right.
 */
export default function MagicTransform({
  documents = DEFAULT_DOCS,
  results = DEFAULT_RESULTS,
  height = 290,
  documentDuration = 3.4,
  axisColor = "#ff6a2b",
  centerContent,
  className = "",
}) {
  const reduce = useReducedMotion();
  const [beat, setBeat] = useState(0);
  const [isCompact, setIsCompact] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const onChange = (e) => setIsCompact(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const particles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const angle = ((i / 13) - 0.5) * 1.45;
        const dist = 56 + ((i * 29) % 72);
        return {
          id: i,
          tx: Math.cos(angle) * dist + 18,
          ty: Math.sin(angle) * dist * 1.15,
          rot: ((i * 47) % 160) - 80,
          size: 6 + (i % 4) * 2,
          color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        };
      }),
    []
  );

  useEffect(() => {
    if (reduce) return undefined;
    const id = window.setInterval(() => {
      setBeat((b) => b + 1);
    }, documentDuration * 1000);
    return () => window.clearInterval(id);
  }, [documentDuration, reduce]);

  const totalCycle = documents.length * documentDuration;

  return (
    <div
      className={`mt-stage ${className}`}
      style={{
        height,
        "--mt-axis": axisColor,
        "--mt-cycle": `${totalCycle}s`,
      }}
    >
      {/* Left half: conveyor track clipped cleanly at the 50% transform axis */}
      <div className="mt-left-track" aria-hidden="true">
        {documents.map((doc, idx) => (
          <div
            key={doc.id}
            className={`mt-doc-card${reduce ? " is-static" : ""}`}
            style={{
              animationDelay: `${-idx * documentDuration}s`,
            }}
          >
            <div className="mt-doc-head">
              <span className="mt-doc-pill" />
              <span className="mt-doc-name">{doc.label}</span>
            </div>
            <div className="mt-doc-lines">
              {doc.lines.map((w, lIdx) => (
                <span
                  key={lIdx}
                  className="mt-doc-line"
                  style={{ width: `${w}%` }}
                />
              ))}
            </div>
            <div className="mt-doc-grid">
              {Array.from({ length: 9 }).map((_, gIdx) => (
                <span key={gIdx} className="mt-doc-cell" />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Subtle left-side axis glow */}
      <div className="mt-axis-glow" aria-hidden="true" />

      {/* Central transform beam */}
      <div className="mt-axis-line" aria-hidden="true" />

      {/* Center tile with existing AuraOrb */}
      <motion.div
        key={`pulse-${beat}`}
        className="mt-center-tile"
        initial={reduce ? false : { scale: 0.94 }}
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        {centerContent || <AuraOrb size={26} thinking />}
      </motion.div>

      {/* Right half: emitted confetti particles */}
      {!reduce && (
        <div className="mt-particles-origin" aria-hidden="true">
          {particles.map((p) => (
            <motion.span
              key={`${beat}-${p.id}`}
              className="mt-particle"
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
              }}
              initial={{ x: 0, y: 0, scale: 0.4, opacity: 0.95, rotate: 0 }}
              animate={{
                x: p.tx,
                y: p.ty,
                scale: 0.65,
                opacity: 0,
                rotate: p.rot,
              }}
              transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
        </div>
      )}

      {/* Right half: tailored resume result chips */}
      <div className="mt-results-origin">
        {results.map((res, idx) => {
          const targetX = isCompact ? 24 + (idx % 2) * 8 : res.x;
          const targetY = isCompact ? -76 + idx * 46 : res.y;
          const targetScale = isCompact ? 0.82 : 0.92;
          const targetRot = isCompact ? (idx % 2 === 0 ? -2 : 2) : res.rot;

          return (
            <motion.div
              key={`${beat}-${res.id}`}
              className="mt-result-chip"
              initial={
                reduce
                  ? {
                      x: targetX,
                      y: targetY,
                      scale: targetScale,
                      opacity: 1,
                      rotate: targetRot,
                    }
                  : { x: 8, y: 0, scale: 0.55, opacity: 0, rotate: 0 }
              }
              animate={{
                x: targetX,
                y: targetY,
                scale: targetScale,
                opacity: 1,
                rotate: targetRot,
              }}
              transition={{
                duration: reduce ? 0 : 0.72,
                delay: reduce ? 0 : idx * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <span
                className="mt-result-tag"
                style={{ backgroundColor: res.tone }}
              >
                {res.tag}
              </span>
              <span className="mt-result-val">{res.value}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
