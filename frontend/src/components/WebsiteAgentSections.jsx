import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  FileText,
  Globe,
  HelpCircle,
  MessageSquareText,
  Palette,
  ShieldCheck,
  Wand2,
} from "lucide-react";
import MaskedLinesReveal from "./MaskedLinesReveal";
import LuminousType from "./LuminousType";
import Grainient from "./Grainient";

export const WEBSITE_AGENT_FAQS = [
  {
    question: "How does the website AI chatbot learn my business?",
    answer:
      "Start with a quick Setup chat, then add website URLs, FAQs, uploaded PDF/DOCX/TXT files, and custom notes in Knowledge. Your agent answers strictly from those sources.",
  },
  {
    question: "Can I test the agent before visitors see it?",
    answer:
      "Yes. Use the built-in Test sandbox inside Agent Studio to ask real visitor questions, refine your knowledge sources, and verify tone before switching your agent Live.",
  },
  {
    question: "How do I install the widget on my website?",
    answer:
      "Add your website domain to the allowed list in Install, go Live, and paste the single <script> embed snippet into your site’s HTML or tag manager.",
  },
  {
    question: "What happens if a visitor asks something the agent doesn’t know?",
    answer:
      "Unanswered questions appear in your Inbox tab so you can review what visitors are looking for and add the answer to Knowledge in one click.",
  },
];

const KNOWLEDGE_INPUTS = [
  { Icon: Globe, label: "Website Pages", meta: "Auto-indexed" },
  { Icon: HelpCircle, label: "FAQs", meta: "Q&A pairs" },
  { Icon: FileText, label: "PDF & DOCX", meta: "Docs & guides" },
  { Icon: MessageSquareText, label: "Business Notes", meta: "Custom rules" },
  { Icon: ShieldCheck, label: "Domain Guard", meta: "Allowlist" },
  { Icon: Code2, label: "1-Line Embed", meta: "<script>" },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    Icon: Wand2,
    title: "Setup",
    detail: "Describe your business in a quick guided chat to build your agent’s profile automatically.",
    output: "Business profile ready",
  },
  {
    num: "02",
    Icon: FileText,
    title: "Knowledge",
    detail: "Add website pages, FAQs, uploaded documents, and internal notes as grounded sources.",
    output: "Verified source index",
  },
  {
    num: "03",
    Icon: Palette,
    title: "Customize",
    detail: "Match your brand colors, choose an orb or custom avatar, and set greeting & starter questions.",
    output: "Branded widget UI",
  },
  {
    num: "04",
    Icon: MessageSquareText,
    title: "Test",
    detail: "Try real customer questions in the Agent Studio sandbox and tighten responses before launch.",
    output: "Pre-launch QA passed",
  },
  {
    num: "05",
    Icon: Code2,
    title: "Install",
    detail: "Allowlist your website domain, switch status to Live, and paste the single <script> snippet.",
    output: "Live 24/7 on your site",
  },
];

const AGENT_PRO_CARDS = [
  {
    num: "01",
    shape: "palette",
    title: "Widget Customization",
    detail:
      "Tune brand colors, orb or custom avatars, widget position, language, and starter questions.",
    grainientColors: ["#120c3a", "#2e1065", "#4338ca", "#6366f1", "#a5b4fc"],
    frameBg: "#04004a",
    flapBg: "#04004a",
    flapText: "#ffffff",
    numColor: "#ffffff",
    faceStops: ["#020617", "#1d4ed8", "#7c3aed", "#93c5fd"],
  },
  {
    num: "02",
    shape: "leads",
    title: "Lead Capture & Emails",
    detail:
      "Collect visitor inquiries with built-in forms, CSV export, and automated owner or visitor follow-ups.",
    grainientColors: ["#090d16", "#1e1b4b", "#9a3412", "#ea580c", "#fdba74"],
    frameBg: "#cfd6e0",
    flapBg: "#e6e9ef",
    flapText: "#09090b",
    numColor: "#09090b",
    faceStops: ["#1f0802", "#9a3412", "#f97316", "#fde047"],
  },
  {
    num: "03",
    shape: "inbox",
    title: "Unanswered Inbox",
    detail:
      "Spot real visitor questions your agent couldn’t answer yet and turn them into knowledge in one click.",
    grainientColors: ["#05070a", "#0f172a", "#1e293b", "#64748b", "#bae6fd"],
    frameBg: "#05070a",
    flapBg: "#101b21",
    flapText: "#ffffff",
    numColor: "#ffffff",
    faceStops: ["#020617", "#0f172a", "#0284c7", "#bae6fd"],
  },
  {
    num: "04",
    shape: "analytics",
    title: "Analytics & Domain Guard",
    detail:
      "Track conversation volume and resolved questions while locking your widget to allowed domains.",
    grainientColors: ["#1a0b2e", "#581c87", "#db2777", "#f97316", "#fde047"],
    frameBg: "#e6dcd0",
    flapBg: "#f5efe7",
    flapText: "#18181b",
    numColor: "#18181b",
    faceStops: ["#1a0526", "#6d28d9", "#ec4899", "#fb923c"],
  },
];

function AgentPrismShape({ shape, id, faceStops }) {
  const rimId = `wa-rim-${id}`;
  const faceId = `wa-face-${id}`;
  const sheenId = `wa-sheen-${id}`;
  const specId = `wa-spec-${id}`;
  const clipId = `wa-clip-${id}`;

  const paths = {
    // 01: Rounded squircle palette/orb mark
    palette: "M64,14 C96,14 114,32 114,64 C114,96 96,114 64,114 C32,114 14,96 14,64 C14,32 32,14 64,14 Z M64,42 A22,22 0 1,0 64,86 A22,22 0 1,0 64,42 Z",
    // 02: Sculpted 4-point spark / inquiry beacon
    leads: "M64,10 Q72,54 118,64 Q72,74 64,118 Q56,74 10,64 Q56,54 64,10 Z",
    // 03: Sculpted chat / inbox bubble prism
    inbox: "M24,22 L104,22 Q116,22 116,34 L116,84 Q116,96 104,96 L56,96 L32,116 L36,96 L24,96 Q12,96 12,84 L12,34 Q12,22 24,22 Z",
    // 04: Shield / domain guard prism
    analytics: "M64,12 L108,30 L108,64 C108,92 86,110 64,120 C42,110 20,92 20,64 L20,30 Z",
  };

  const d = paths[shape] || paths.palette;

  return (
    <svg viewBox="0 0 132 132" className="cf-prism-svg" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <path d={d} clipRule="evenodd" />
        </clipPath>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="18%" stopColor="#38bdf8" />
          <stop offset="38%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="56%" stopColor="#ff6a2b" />
          <stop offset="72%" stopColor="#facc15" />
          <stop offset="86%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
        <radialGradient id={faceId} cx="35%" cy="30%" r="78%">
          <stop offset="0%" stopColor={faceStops[0]} stopOpacity="0.92" />
          <stop offset="48%" stopColor={faceStops[1]} stopOpacity="0.72" />
          <stop offset="82%" stopColor={faceStops[2]} stopOpacity="0.58" />
          <stop offset="100%" stopColor={faceStops[3]} stopOpacity="0.88" />
        </radialGradient>
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="28%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="58%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id={specId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g transform="translate(7, 5)">
        <path
          d={d}
          fill={`url(#${rimId})`}
          fillRule="evenodd"
          stroke={`url(#${rimId})`}
          strokeWidth="6.5"
          strokeLinejoin="round"
        />
      </g>

      <path
        d={d}
        fill={`url(#${faceId})`}
        fillRule="evenodd"
        stroke="rgba(255, 255, 255, 0.94)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      <g clipPath={`url(#${clipId})`}>
        <ellipse
          cx="48"
          cy="34"
          rx="54"
          ry="14"
          transform="rotate(-24 48 34)"
          fill={`url(#${specId})`}
        />
        <ellipse
          cx="76"
          cy="94"
          rx="42"
          ry="8"
          transform="rotate(-24 76 94)"
          fill="rgba(255, 255, 255, 0.16)"
        />
      </g>

      <path
        d={d}
        fill={`url(#${sheenId})`}
        fillRule="evenodd"
        stroke="rgba(255, 255, 255, 0.45)"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AgentKnowledgeStrip() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const reduce = useReducedMotion();

  return (
    <section ref={ref} className="ai-inputs-section" aria-label="Supported agent knowledge sources">
      <div className="ai-inputs-inner">
        <div className="ai-inputs-head">
          <MaskedLinesReveal
            as="span"
            className="new-hero-eyebrow"
            trigger="scroll"
            delay={0.03}
            lines={["GROUNDED KNOWLEDGE"]}
          />
          <MaskedLinesReveal
            as="p"
            className="ai-inputs-sub"
            trigger="scroll"
            delay={0.1}
            lines={["Answers strictly from your site pages, FAQs, files, and business notes."]}
          />
        </div>

        <motion.div
          className={`ai-inputs-marquee${reduce ? " is-reduced" : ""}`}
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={reduce || inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="ai-inputs-track">
            {[0, 1].map((dupIdx) => (
              <div key={dupIdx} className="ai-inputs-group" aria-hidden={dupIdx === 1}>
                {KNOWLEDGE_INPUTS.map(({ Icon, label, meta }) => (
                  <div key={`${dupIdx}-${label}`} className="ai-input-pill">
                    <span className="ai-input-icon" aria-hidden="true">
                      <Icon size={15} />
                    </span>
                    <strong>{label}</strong>
                    <span className="ai-input-meta">{meta}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

const WORKFLOW_BACKDROPS = [
  "radial-gradient(circle at 72% 24%, rgba(255, 106, 43, 0.52), transparent 56%), linear-gradient(145deg, #160c08 0%, #2a120a 52%, #09090b 100%)",
  "radial-gradient(circle at 68% 28%, rgba(99, 102, 241, 0.54), transparent 58%), linear-gradient(145deg, #0b0e26 0%, #1e1b4b 52%, #09090b 100%)",
  "radial-gradient(circle at 65% 26%, rgba(236, 72, 153, 0.48), transparent 56%), linear-gradient(145deg, #1d0919 0%, #4c1d95 54%, #09090b 100%)",
  "radial-gradient(circle at 70% 24%, rgba(20, 184, 166, 0.48), transparent 56%), linear-gradient(145deg, #061817 0%, #115e59 52%, #09090b 100%)",
  "radial-gradient(circle at 66% 24%, rgba(56, 189, 248, 0.48), transparent 56%), linear-gradient(145deg, #071321 0%, #1e3a8a 52%, #09090b 100%)",
];

export function AgentStudioWorkflow() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.16 });
  const reduce = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 960px)");
    const update = () => setIsCompact(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Desktop: 340px expanded + 4 * (84px strip + 8px gap) = 708px total width
  // Mobile/Tablet: 248px expanded + 4 * (54px strip + 8px gap) = 496px total height
  const EXP_W = 340;
  const STRIP_W = 84;
  const GAP = 8;
  const EXP_H = 248;
  const STRIP_H = 54;

  return (
    <section ref={ref} id="wa-workflow" className="h40-section" aria-labelledby="wa-flow-title">
      <div className="h40-inner">
        {/* Left Column: Hero-40 Split Copy & CTAs */}
        <div className="h40-copy-col">
          <MaskedLinesReveal
            as="div"
            className="new-hero-eyebrow"
            trigger="scroll"
            delay={0.04}
            lines={["5-STEP AI CHATBOT WORKFLOW"]}
          />
          <LuminousType
            as="h2"
            id="wa-flow-title"
            trigger="scroll"
            delay={0.08}
            stagger={0.08}
            className="h40-title"
            lines={["Setup, train,", "customize, test,", "install."]}
          />
          <MaskedLinesReveal
            as="p"
            className="h40-sub"
            trigger="scroll"
            delay={0.16}
            duration={0.6}
            lines={[
              "Follow five guided steps inside Chatbot Studio to train from scratch, brand your widget, test replies, and go live with one line.",
            ]}
          />
          <motion.div
            className="h40-ctas"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={reduce || inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.52, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            <a href="/agents?app=true" className="h40-pill-btn">
              Open Chatbot Studio
            </a>
            <a href="#wa-hero-title" className="h40-link-btn">
              <span>See live preview</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </motion.div>
        </div>

        {/* Right Column: Hero-40 Clip-Path 5-Stage Accordion */}
        <motion.div
          className={`h40-accordion${isCompact ? " is-compact" : ""}`}
          role="group"
          aria-label="5-step website AI chatbot workflow"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={reduce || inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.6, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
        >
          {WORKFLOW_STEPS.map(({ num, Icon, title, detail, output }, idx) => {
            const isExpanded = idx === activeStep;
            const tx = isCompact
              ? 0
              : idx * (STRIP_W + GAP) + (idx > activeStep ? EXP_W - STRIP_W : 0);
            const ty = isCompact
              ? idx * (STRIP_H + GAP) + (idx > activeStep ? EXP_H - STRIP_H : 0)
              : 0;
            const clipPath = isCompact
              ? isExpanded
                ? "inset(0px round 20px)"
                : `inset(0px 0px ${EXP_H - STRIP_H}px 0px round 20px)`
              : isExpanded
                ? "inset(0px round 24px)"
                : `inset(0px ${EXP_W - STRIP_W}px 0px 0px round 24px)`;
            const innerShift = isCompact
              ? isExpanded
                ? "translateY(0px)"
                : `translateY(-${Math.round((EXP_H - STRIP_H) * 0.42)}px)`
              : isExpanded
                ? "translateX(0px)"
                : `translateX(-${Math.round((EXP_W - STRIP_W) * 0.44)}px)`;

            return (
              <button
                key={num}
                type="button"
                aria-expanded={isExpanded}
                className={`h40-card${isExpanded ? " is-expanded" : ""}`}
                style={{
                  transform: `translate3d(${tx}px, ${ty}px, 0)`,
                  clipPath,
                }}
                onClick={() => setActiveStep(idx)}
              >
                <div
                  className="h40-card-visual"
                  style={{
                    background: WORKFLOW_BACKDROPS[idx % WORKFLOW_BACKDROPS.length],
                    transform: innerShift,
                  }}
                >
                  <div className="h40-card-grid-overlay" aria-hidden="true" />
                  <span className="h40-card-wm" aria-hidden="true">
                    {num}
                  </span>
                </div>
                <div className="h40-card-scrim" aria-hidden="true" />
                <div className="h40-card-overlay">
                  <div className="h40-card-badge-row">
                    <span className="h40-card-num">{num}</span>
                    <span className="h40-card-icon" aria-hidden="true">
                      <Icon size={14} />
                    </span>
                  </div>
                  <strong className="h40-card-title">{title}</strong>
                  <div className="h40-card-caption" aria-hidden={!isExpanded}>
                    <p>{detail}</p>
                    <span className="h40-card-output">{output}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}

export function AgentStudioProFeatures() {
  const ref = useRef(null);
  const cardsRef = useRef(null);
  const cardsInView = useInView(cardsRef, { once: true, amount: 0.2 });
  const reduce = useReducedMotion();

  return (
    <section ref={ref} className="rts-pro-section" aria-labelledby="wa-pro-title">
      <div className="rts-inner">
        <div className="rts-head">
          <MaskedLinesReveal
            as="div"
            className="new-hero-eyebrow"
            trigger="scroll"
            delay={0.04}
            lines={["AGENT STUDIO CAPABILITIES"]}
          />
          <LuminousType
            as="h2"
            id="wa-pro-title"
            trigger="scroll"
            delay={0.1}
            className="rts-title"
            lines={["Built to capture leads and improve over time."]}
          />
          <MaskedLinesReveal
            as="p"
            className="rts-sub"
            trigger="scroll"
            delay={0.18}
            duration={0.62}
            lines={[
              "Customize the widget, review unanswered questions, and track visitor insights in one place.",
            ]}
          />
        </div>

        <div ref={cardsRef} className="rts-pro-grid">
          {AGENT_PRO_CARDS.map(({ num, shape, title, detail, grainientColors, frameBg, flapBg, flapText, numColor, faceStops }, idx) => (
            <motion.a
              key={num}
              href="/agents?app=true"
              className="cf-card"
              style={{
                "--cf-frame": frameBg,
                "--cf-flap": flapBg,
                "--cf-text": flapText,
                "--cf-num": numColor,
              }}
              initial={reduce ? false : { opacity: 0, y: 34, scale: 0.94 }}
              animate={
                reduce || cardsInView
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 34, scale: 0.94 }
              }
              transition={{
                duration: 0.58,
                delay: reduce ? 0 : 0.08 + idx * 0.085,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <div className="cf-inner">
                <div className="cf-bg" aria-hidden="true">
                  <Grainient
                    colors={grainientColors}
                    type="linear"
                    angle={42 + idx * 14}
                    bands={1}
                    speed={0.55}
                    flow={0.55}
                    scale={1.08}
                    softness={1.15}
                  />
                </div>

                <div className="cf-pop" aria-hidden="true">
                  <AgentPrismShape shape={shape} id={num} faceStops={faceStops} />
                </div>

                <div className="cf-flap" aria-hidden="true">
                  <svg
                    className="cf-flap-svg"
                    viewBox="0 0 300 32"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M0,32 L0,16 Q0,0 16,0 L84,0 Q98,0 108,14 L112,20 Q119,28 132,28 L282,28 Q300,28 300,32 Z"
                      fill={flapBg}
                    />
                  </svg>
                  <div className="cf-flap-body">
                    <div className="cf-flap-head">
                      <span className="cf-num">{num}</span>
                      <span className="cf-arrow">
                        <ArrowUpRight size={20} strokeWidth={2.1} />
                      </span>
                    </div>
                  </div>
                </div>

                <div className="cf-copy">
                  <div style={{ overflow: "hidden" }}>
                    <motion.h3
                      initial={reduce ? false : { y: "110%", opacity: 0 }}
                      animate={
                        reduce || cardsInView ? { y: "0%", opacity: 1 } : { y: "110%", opacity: 0 }
                      }
                      transition={{
                        duration: 0.5,
                        delay: reduce ? 0 : 0.14 + idx * 0.085,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {title}
                    </motion.h3>
                  </div>
                  <div style={{ overflow: "hidden" }}>
                    <motion.p
                      initial={reduce ? false : { y: "100%", opacity: 0 }}
                      animate={
                        reduce || cardsInView ? { y: "0%", opacity: 1 } : { y: "100%", opacity: 0 }
                      }
                      transition={{
                        duration: 0.52,
                        delay: reduce ? 0 : 0.2 + idx * 0.085,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {detail}
                    </motion.p>
                  </div>
                </div>
              </div>
            </motion.a>
          ))}
        </div>

        <motion.div
          className="rts-pro-cta-wrap"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={reduce || cardsInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.52, delay: reduce ? 0 : 0.38, ease: [0.16, 1, 0.3, 1] }}
        >
          <a href="/agents?app=true" className="btn btn-primary rts-pro-cta">
            <span>Open Agent Studio</span>
            <ArrowRight size={15} />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
