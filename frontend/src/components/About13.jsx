import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { Mail } from "lucide-react";
import LuminousType from "./LuminousType";

const CYCLE_MS = 6500;
const MASK_EASE = [0.22, 1, 0.36, 1];

const ABOUT_PILLARS = [
  {
    id: "resumes",
    word: "open.",
    title: "Resumes for Students",
    bodyLines: [
      "Free open-source FAANG & MNC-style",
      "resume templates and ATS optimisation",
      "for students and freshers — no paywalls,",
      "trial limits, or 60%-locked scores.",
    ],
    highlights: ["open-source", "FAANG & MNC-style", "ATS optimisation", "no paywalls"],
  },
  {
    id: "agents",
    word: "always-on.",
    title: "Website AI Chatbots",
    bodyLines: [
      "Designed for small sites on free hosts",
      "that sleep: embed a PDF-trained AI",
      "agent with lead management and",
      "customizable orb behavior.",
    ],
    highlights: ["free hosts", "PDF-trained AI", "lead management", "customizable orb"],
  },
  {
    id: "chat",
    word: "grounded.",
    title: "PDF & Web AI Chat",
    bodyLines: [
      "Started as a small PDF-parsed AI",
      "chatbot — upload documents, embed",
      "chunks, search the web, and get",
      "grounded LLM answers in one place.",
    ],
    highlights: ["PDF-parsed AI", "embed", "search the web", "grounded LLM answers"],
  },
  {
    id: "continuity",
    word: "connected.",
    title: "One Thread Everywhere",
    bodyLines: [
      "Type /web in Instagram or WhatsApp",
      "to open the exact thread on web,",
      "and continue seamlessly across",
      "all three platforms.",
    ],
    highlights: ["/web", "Instagram or WhatsApp", "seamlessly", "all three platforms"],
  },
];

function splitHighlights(line, highlights) {
  if (!highlights?.length) return [{ text: line, highlighted: false }];
  const escaped = highlights
    .filter(Boolean)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return [{ text: line, highlighted: false }];
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  return line
    .split(regex)
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      highlighted: escaped.some((pat) => new RegExp(`^${pat}$`, "i").test(part)),
    }));
}

/**
 * Masked line-by-line text reveal where highlighted keyword pills wipe in
 * whenever this pillar is active (after the text reveal finishes).
 */
function PillarRevealLines({
  lines,
  highlights,
  isActive,
  baseDelay = 0.2,
  reduce = false,
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.15 });
  const [revealed, setRevealed] = useState(Boolean(reduce));

  useEffect(() => {
    if (reduce) {
      setRevealed(true);
      return undefined;
    }
    if (!inView) return undefined;
    const totalMs = (baseDelay + lines.length * 0.07 + 0.55) * 1000;
    const timer = window.setTimeout(() => setRevealed(true), totalMs);
    return () => window.clearTimeout(timer);
  }, [inView, baseDelay, lines.length, reduce]);

  const parsedLines = useMemo(
    () => lines.map((line) => splitHighlights(line, highlights)),
    [lines, highlights]
  );

  const showMask = (reduce || revealed) && isActive;

  return (
    <span ref={ref} className="ab13-col-body">
      {parsedLines.map((segments, lIdx) => (
        <span
          key={lIdx}
          style={{
            display: "block",
            overflow: "hidden",
            padding: "0.08em 0",
            margin: "-0.08em 0",
          }}
        >
          <motion.span
            style={{ display: "inline-block", willChange: "transform, opacity" }}
            initial={reduce ? false : { y: "115%", opacity: 0 }}
            animate={
              reduce || inView
                ? { y: "0%", opacity: 1 }
                : { y: "115%", opacity: 0 }
            }
            transition={{
              duration: reduce ? 0 : 0.68,
              delay: reduce ? 0 : baseDelay + lIdx * 0.09,
              ease: MASK_EASE,
            }}
          >
            {segments.map((seg, sIdx) =>
              seg.highlighted ? (
                <motion.span
                  key={`${sIdx}-${seg.text}`}
                  className="bh-mark"
                  style={{
                    backgroundImage:
                      "linear-gradient(rgba(255, 106, 43, 0.22), rgba(255, 106, 43, 0.22))",
                    backgroundRepeat: "no-repeat",
                    backgroundPosition: "0% 0%",
                  }}
                  initial={false}
                  animate={{
                    backgroundSize: showMask ? "100% 100%" : "0% 100%",
                  }}
                  transition={{
                    duration: reduce ? 0 : 0.65,
                    delay: reduce || !showMask ? 0 : lIdx * 0.06,
                    ease: MASK_EASE,
                  }}
                >
                  {seg.text}
                </motion.span>
              ) : (
                <Fragment key={`${sIdx}-${seg.text}`}>{seg.text}</Fragment>
              )
            )}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/**
 * React Bits Pro `about-13`-inspired editorial section:
 * Giant luminous warm-orange word melting between 4 interactive founder-story pillars,
 * masked line-by-line text reveals, active-pillar keyword highlight wipes, and support contact.
 */
export default function About13() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const reduce = useReducedMotion();
  const filterId = useId().replace(/:/g, "");

  useEffect(() => {
    if (reduce) return undefined;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % ABOUT_PILLARS.length);
      setCycleKey((k) => k + 1);
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [reduce, cycleKey]);

  const selectPillar = (idx) => {
    setActiveIdx(idx);
    setCycleKey((k) => k + 1);
  };

  const active = ABOUT_PILLARS[activeIdx];

  return (
    <section id="about" className="ab13-section" aria-labelledby="ab13-heading">
      {!reduce && (
        <svg className="ab13-svg-defs" aria-hidden="true">
          <defs>
            <filter id={`ab13-melt-${filterId}`}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.018 0.045"
                numOctaves="2"
                seed="7"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="18"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      <div className="ab13-container">
        <div className="ab13-hero">
          <h2 id="ab13-heading" className="ab13-title">
            <LuminousType
              as="span"
              trigger="scroll"
              luminous={false}
              delay={0.04}
              className="ab13-lead"
              lines={["Built to stay"]}
            />
            <span className="ab13-word-slot">
              <AnimatePresence mode="wait">
                <motion.span
                  key={active.id}
                  className="ab13-melt-wrap"
                  initial={
                    reduce
                      ? false
                      : {
                          opacity: 0,
                          y: 16,
                          scale: 0.96,
                          filter: `url(#ab13-melt-${filterId}) blur(6px)`,
                        }
                  }
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    filter: "blur(0px)",
                  }}
                  exit={
                    reduce
                      ? undefined
                      : {
                          opacity: 0,
                          y: -14,
                          scale: 1.03,
                          filter: `url(#ab13-melt-${filterId}) blur(7px)`,
                        }
                  }
                  transition={{ duration: 0.55, ease: MASK_EASE }}
                >
                  <LuminousType
                    as="span"
                    trigger="load"
                    delay={0}
                    className="ab13-melt-word"
                    lines={[active.word]}
                  />
                </motion.span>
              </AnimatePresence>
            </span>
          </h2>

          <LuminousType
            as="p"
            trigger="scroll"
            luminous={false}
            delay={0.14}
            stagger={0.1}
            className="ab13-sub"
            lines={[
              "Why I built Zenoxi — an open-source AI workspace",
              "for students, freshers, and small websites, without paywalls.",
            ]}
          />
        </div>

        <ul className="ab13-grid" aria-label="About Zenoxi">
          {ABOUT_PILLARS.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <motion.li
                key={item.id}
                className="ab13-col"
                initial={reduce ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: reduce ? 0 : 0.5,
                  delay: reduce ? 0 : 0.1 + idx * 0.08,
                  ease: MASK_EASE,
                }}
              >
                <button
                  type="button"
                  className={`ab13-btn${isActive ? " is-active" : ""}`}
                  aria-pressed={isActive}
                  onClick={() => selectPillar(idx)}
                >
                  <span className="ab13-hairline" aria-hidden="true">
                    {isActive && (
                      <motion.span
                        key={`prog-${cycleKey}-${idx}`}
                        className="ab13-hairline-fill"
                        initial={{ scaleX: reduce ? 1 : 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: reduce ? 0 : CYCLE_MS / 1000,
                          ease: "linear",
                        }}
                      />
                    )}
                  </span>
                  <LuminousType
                    as="span"
                    trigger="scroll"
                    luminous={false}
                    delay={0.14 + idx * 0.08}
                    className="ab13-col-title"
                    lines={[item.title]}
                  />
                  <PillarRevealLines
                    lines={item.bodyLines}
                    highlights={item.highlights}
                    isActive={isActive}
                    baseDelay={0.2 + idx * 0.08}
                    reduce={Boolean(reduce)}
                  />
                </button>
              </motion.li>
            );
          })}
        </ul>

        <motion.div
          className="ab13-footer-note"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: reduce ? 0 : 0.55, delay: reduce ? 0 : 0.2, ease: MASK_EASE }}
        >
          <LuminousType
            as="p"
            trigger="scroll"
            luminous={false}
            delay={0.2}
            stagger={0.09}
            lines={[
              "Found a bug, have feature ideas, or want to collaborate?",
              "Reach out via support mail or message in the bug/chat window at the bottom corner.",
            ]}
          />
          <a
            className="ab13-mail-link"
            href="mailto:vadlaanilchary225@gmail.com?subject=Zenoxi%20Feedback%20%2F%20Bug%20Report"
          >
            <Mail size={14} />
            <span>vadlaanilchary225@gmail.com</span>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
