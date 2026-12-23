import { useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Cpu, FileText, Layers, Sparkles, Upload } from "lucide-react";
import MaskedLinesReveal from "./MaskedLinesReveal";
import LuminousType from "./LuminousType";
import SpinShutterTemplates from "./SpinShutterTemplates";
import Grainient from "./Grainient";

export const RESUME_TOOLS_FAQS = [
  {
    question: "Which resume templates are available in Zenoxi?",
    answer:
      "Zenoxi includes our Classic ATS-safe layout plus templates tailored for FAANG/MAANG, WITCH & enterprise MNCs, Modern tech roles, and Professional executive profiles.",
  },
  {
    question: "How does Zenoxi internally analyze and regenerate my resume?",
    answer:
      "Your uploaded PDF, DOCX, or text is converted to structured text, parsed section by section, and analyzed by an LLM across Skills, Experience, Projects, and relevant Certifications to regenerate your Professional Summary and role-aligned bullet points.",
  },
  {
    question: "Why use the Guided Resume Builder instead of quick tailoring?",
    answer:
      "Guided Builder is our advanced mode: it uses AI LLMs to generate project bullet points from scratch, regenerate your professional summary, rank entries by job relevance, and control 1-page vs multi-page A4 length.",
  },
  {
    question: "Does Zenoxi invent fake skills or experience?",
    answer:
      "Never. Missing keywords from a job description are surfaced for review and only added if you confirm you have actually used them.",
  },
];

const FIVE_TEMPLATES = [
  {
    id: "classic",
    badge: "Current Default",
    name: "Classic Monochrome",
    audience: "Universal · All ATS Systems",
    desc: "Single-column layout with clear section rules and traditional serif type.",
    accent: "#18181b",
    highlights: ["Single-column ATS safe", "Dense chronological bullets", "A4 PDF and Word exports"],
  },
  {
    id: "faang",
    badge: "Top Tech",
    name: "FAANG / MAANG",
    audience: "Google · Meta · Amazon · Apple · Netflix",
    desc: "Places projects and experience near the top so recruiters see your engineering work first.",
    accent: "#ff6a2b",
    highlights: ["Work before education", "Project & system scale focus", "Concise technical stack"],
  },
  {
    id: "witch",
    badge: "Enterprise MNC",
    name: "WITCH / MNC",
    audience: "TCS · Infosys · Wipro · Accenture · Cognizant",
    desc: "Structured for enterprise campus & lateral hiring with Skills Matrix, Certifications, and Client Projects.",
    accent: "#2563eb",
    highlights: ["Skills & tools matrix", "Certifications spotlight", "Client & delivery blocks"],
  },
  {
    id: "modern",
    badge: "Clean Type",
    name: "Modern Teal",
    audience: "Startups · Product · Design · Full-Stack",
    desc: "Teal headings and a left-aligned header keep your work easy to scan in a single column.",
    accent: "#0f766e",
    highlights: ["Single-column reading order", "Color-coded section headers", "Visual skill grouping"],
  },
  {
    id: "professional",
    badge: "Executive",
    name: "Professional",
    audience: "Leads · Managers · Finance · Consulting",
    desc: "Polished executive header with a strong Professional Summary, leadership scope, and board-ready typography.",
    accent: "#7c3aed",
    highlights: ["Executive summary block", "Leadership & ownership scope", "Serif typography"],
  },
];

const PIPELINE_STEPS = [
  {
    num: "01",
    Icon: Upload,
    title: "Resume → Text",
    detail: "Extracts clean text from PDF, DOCX, TXT, or Guided Builder fields.",
    output: "Raw text stream normalized",
  },
  {
    num: "02",
    Icon: FileText,
    title: "Section Parsing",
    detail: "Splits content into Skills, Experience, Projects, Education & Certifications.",
    output: "5 structured JSON blocks",
  },
  {
    num: "03",
    Icon: Cpu,
    title: "LLM Section Analysis",
    detail: "Evaluates each section against target role keywords and 7 ATS rules.",
    output: "Keyword + relevance scores",
  },
  {
    num: "04",
    Icon: Sparkles,
    title: "LLM Bullet & Summary Regen",
    detail: "Regenerates Professional Summary + rewrites Project & Experience bullets using your verified skills.",
    output: "Role-tailored bullets + summary",
  },
  {
    num: "05",
    Icon: Layers,
    title: "Guided A4 Export",
    detail: "Renders your chosen template (Classic, FAANG, WITCH, Modern, Professional) to PDF or Word.",
    output: "1-page A4 PDF / DOCX",
  },
];

export function ResumeTemplatesShowcase() {
  const ref = useRef(null);
  const cardsRef = useRef(null);
  const rightStageRef = useRef(null);
  const cardsInView = useInView(cardsRef, { once: true, amount: 0.22 });
  const reduce = useReducedMotion();
  const [activeId, setActiveId] = useState("faang");

  const handleSelectTemplate = (id) => {
    setActiveId(id);
    if (typeof window !== "undefined" && window.innerWidth <= 900 && rightStageRef.current) {
      rightStageRef.current.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
    }
  };

  return (
    <section ref={ref} id="resume-templates" className="rts-section" aria-labelledby="rts-tpl-title">
      <div className="rts-inner">
        <div className="rts-head">
          <MaskedLinesReveal
            as="div"
            className="new-hero-eyebrow"
            trigger="scroll"
            delay={0.04}
            lines={["5 REAL-WORLD TEMPLATES"]}
          />
          <LuminousType
            as="h2"
            id="rts-tpl-title"
            trigger="scroll"
            delay={0.1}
            className="rts-title"
            lines={["Built for FAANG, MNCs, and everyday applications."]}
          />
          <MaskedLinesReveal
            as="p"
            className="rts-sub"
            trigger="scroll"
            delay={0.18}
            duration={0.62}
            lines={[
              "Start with our Classic layout or switch between FAANG/MAANG, WITCH enterprise, Modern, and Professional formats tailored to where you apply.",
            ]}
          />
        </div>

        <div ref={cardsRef} className="rts-tpl-shell">
          <div className="rts-tpl-tabs" role="tablist" aria-label="Resume templates">
            {FIVE_TEMPLATES.map((tpl, idx) => {
              const isSelected = tpl.id === activeId;
              return (
                <motion.button
                  key={tpl.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`rts-tpl-tab${isSelected ? " is-active" : ""}`}
                  style={{ "--tpl-accent": tpl.accent }}
                  onClick={() => handleSelectTemplate(tpl.id)}
                  initial={reduce ? false : { opacity: 0, x: -28, y: 18, scale: 0.95 }}
                  animate={
                    reduce || cardsInView
                      ? { opacity: 1, x: 0, y: 0, scale: 1 }
                      : { opacity: 0, x: -28, y: 18, scale: 0.95 }
                  }
                  transition={{
                    duration: 0.58,
                    delay: reduce ? 0 : idx * 0.09,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <span className="rts-tpl-tab-top" style={{ overflow: "hidden" }}>
                    <motion.strong
                      style={{ display: "inline-block" }}
                      initial={reduce ? false : { y: "110%", opacity: 0 }}
                      animate={
                        reduce || cardsInView ? { y: "0%", opacity: 1 } : { y: "110%", opacity: 0 }
                      }
                      transition={{
                        duration: 0.48,
                        delay: reduce ? 0 : 0.08 + idx * 0.09,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {tpl.name}
                    </motion.strong>
                    <span className="rts-tpl-badge">{tpl.badge}</span>
                  </span>
                  <span style={{ display: "block", overflow: "hidden" }}>
                    <motion.span
                      className="rts-tpl-audience"
                      style={{ display: "block" }}
                      initial={reduce ? false : { y: "110%", opacity: 0 }}
                      animate={
                        reduce || cardsInView ? { y: "0%", opacity: 1 } : { y: "110%", opacity: 0 }
                      }
                      transition={{
                        duration: 0.48,
                        delay: reduce ? 0 : 0.13 + idx * 0.09,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {tpl.audience}
                    </motion.span>
                  </span>
                </motion.button>
              );
            })}
          </div>

          <motion.div
            ref={rightStageRef}
            className="rts-tpl-right"
            initial={reduce ? false : { opacity: 0, y: 36, scale: 0.95 }}
            animate={
              reduce || cardsInView
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 36, scale: 0.95 }
            }
            transition={{ duration: 0.72, delay: reduce ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <SpinShutterTemplates
              templates={FIVE_TEMPLATES}
              activeId={activeId}
              onSelect={handleSelectTemplate}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

const PRO_FEATURES = [
  {
    num: "01",
    shape: "chevron",
    title: "Fresher & Experienced Modes",
    detail:
      "Automatically reorders sections—Education & Projects first for freshers, Experience first for seasoned roles.",
    grainientColors: ["#120c3a", "#2e1065", "#4338ca", "#6366f1", "#a5b4fc"],
    frameBg: "#04004a",
    flapBg: "#04004a",
    flapText: "#ffffff",
    numColor: "#ffffff",
    faceStops: ["#020617", "#1d4ed8", "#7c3aed", "#93c5fd"],
  },
  {
    num: "02",
    shape: "spark",
    title: "AI Bullet & Summary Regen",
    detail:
      "Turns rough project notes into action-led bullets and drafts a role-targeted summary from your real skills.",
    grainientColors: ["#090d16", "#1e1b4b", "#9a3412", "#ea580c", "#fdba74"],
    frameBg: "#cfd6e0",
    flapBg: "#e6e9ef",
    flapText: "#09090b",
    numColor: "#09090b",
    faceStops: ["#1f0802", "#9a3412", "#f97316", "#fde047"],
  },
  {
    num: "03",
    shape: "ring",
    title: "Target Role & Skill Toggles",
    detail:
      "Suggests best-fit roles from your resume and lets you toggle skills on or off against job keywords.",
    grainientColors: ["#05070a", "#0f172a", "#1e293b", "#64748b", "#bae6fd"],
    frameBg: "#05070a",
    flapBg: "#101b21",
    flapText: "#ffffff",
    numColor: "#ffffff",
    faceStops: ["#020617", "#0f172a", "#0284c7", "#bae6fd"],
  },
  {
    num: "04",
    shape: "sheet",
    title: "True A4 Page Guard",
    detail:
      "Previews exact 1-page or 2-page A4 paper proportions in real time before exporting clean PDF or Word.",
    grainientColors: ["#1a0b2e", "#581c87", "#db2777", "#f97316", "#fde047"],
    frameBg: "#e6dcd0",
    flapBg: "#f5efe7",
    flapText: "#18181b",
    numColor: "#18181b",
    faceStops: ["#1a0526", "#6d28d9", "#ec4899", "#fb923c"],
  },
];

function FolderPrismShape({ shape, id, faceStops }) {
  const rimId = `cf-rim-${id}`;
  const faceId = `cf-face-${id}`;
  const sheenId = `cf-sheen-${id}`;
  const specId = `cf-spec-${id}`;
  const clipId = `cf-clip-${id}`;

  const paths = {
    // 01: Sculpted 3D chevron prism (matching reference)
    chevron: "M18,22 L106,56 Q116,60 110,70 L64,120 Q56,128 50,118 L40,80 L16,64 Q8,58 14,48 Z",
    // 02: 4-point sculpted AI sparkle star
    spark: "M64,10 Q72,54 118,64 Q72,74 64,118 Q56,74 10,64 Q56,54 64,10 Z",
    // 03: Concentric target / precision squircle-ring
    ring: "M64,14 A50,50 0 1,0 64,114 A50,50 0 1,0 64,14 Z M64,42 A22,22 0 1,1 64,86 A22,22 0 1,1 64,42 Z",
    // 04: Sculpted A4 document sheet with rounded corners
    sheet: "M30,14 L78,14 L102,38 L102,106 Q102,116 92,116 L30,116 Q20,116 20,106 L20,24 Q20,14 30,14 Z",
  };

  const d = paths[shape] || paths.chevron;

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

      {/* Extruded 3D iridescent glass depth layer */}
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

      {/* Translucent glossy crystal face */}
      <path
        d={d}
        fill={`url(#${faceId})`}
        fillRule="evenodd"
        stroke="rgba(255, 255, 255, 0.94)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      {/* Specular glass reflection streak clipped inside face */}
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

      {/* Inner glass bevel highlight */}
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

export function ResumeProFeatures() {
  const ref = useRef(null);
  const cardsRef = useRef(null);
  const cardsInView = useInView(cardsRef, { once: true, amount: 0.2 });
  const reduce = useReducedMotion();

  return (
    <section ref={ref} className="rts-pro-section" aria-labelledby="rts-pro-title">
      <div className="rts-inner">
        <div className="rts-head">
          <MaskedLinesReveal
            as="div"
            className="new-hero-eyebrow"
            trigger="scroll"
            delay={0.04}
            lines={["PRO RESUME FEATURES"]}
          />
          <LuminousType
            as="h2"
            id="rts-pro-title"
            trigger="scroll"
            delay={0.1}
            className="rts-title"
            lines={["Built for precision, not generic rewrites."]}
          />
          <MaskedLinesReveal
            as="p"
            className="rts-sub"
            trigger="scroll"
            delay={0.18}
            duration={0.62}
            lines={[
              "Focused AI controls that keep every line grounded in your real experience.",
            ]}
          />
        </div>

        <div ref={cardsRef} className="rts-pro-grid">
          {PRO_FEATURES.map(({ num, shape, title, detail, grainientColors, frameBg, flapBg, flapText, numColor, faceStops }, idx) => (
            <motion.a
              key={num}
              href="/resume?app=true"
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
                {/* Layer 1: Grainient animated shader background */}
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

                {/* Layer 2: Iridescent Shape Magic 3D prism popping out of folder */}
                <div className="cf-pop" aria-hidden="true">
                  <FolderPrismShape shape={shape} id={num} faceStops={faceStops} />
                </div>

                {/* Layer 3: Foreground folder pocket with smooth sloped tab */}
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

                {/* Layer 4: Stationary bottom-left copy */}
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
          <a href="/resume?app=true" className="btn btn-primary rts-pro-cta">
            <span>Open Resume Studio</span>
            <ArrowRight size={15} />
          </a>
        </motion.div>
      </div>
    </section>
  );
}

export function ResumeInternalPipeline() {
  const ref = useRef(null);
  const cardsRef = useRef(null);
  const cardsInView = useInView(cardsRef, { once: true, amount: 0.24 });
  const reduce = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section ref={ref} className="rts-pipe-section" aria-labelledby="rts-pipe-title">
      <div className="rts-inner">
        <div className="rts-head">
          <MaskedLinesReveal
            as="div"
            className="new-hero-eyebrow"
            trigger="scroll"
            delay={0.04}
            lines={["HOW ZENOXI WORKS INTERNALLY"]}
          />
          <LuminousType
            as="h2"
            id="rts-pipe-title"
            trigger="scroll"
            delay={0.1}
            className="rts-title"
            lines={["From raw file to LLM-regenerated sections."]}
          />
          <MaskedLinesReveal
            as="p"
            className="rts-sub"
            trigger="scroll"
            delay={0.18}
            duration={0.62}
            lines={[
              "Guided Resume Builder uses AI LLMs to parse every section, generate project & experience bullet points from your skills, include key certifications, and regenerate your professional summary.",
            ]}
          />
        </div>

        <div ref={cardsRef} className="rts-steps-shell">
          {/* Bottom-aligned expanding step cards (Framer Steps pattern) */}
          <div className="rts-steps-cards" role="tablist" aria-label="Zenoxi internal pipeline steps">
            {PIPELINE_STEPS.map(({ num, Icon, title, detail, output }, idx) => {
              const isActive = idx === activeStep;
              return (
                <motion.button
                  key={num}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: 44, scale: 0.92 }}
                  animate={
                    reduce || cardsInView
                      ? { opacity: 1, y: 0, scale: 1 }
                      : { opacity: 0, y: 44, scale: 0.92 }
                  }
                  transition={{
                    layout: { type: "spring", bounce: 0.2, duration: 0.42 },
                    opacity: { duration: 0.52, delay: reduce ? 0 : idx * 0.1 },
                    y: { duration: 0.64, delay: reduce ? 0 : idx * 0.1, ease: [0.16, 1, 0.3, 1] },
                    scale: { duration: 0.64, delay: reduce ? 0 : idx * 0.1, ease: [0.16, 1, 0.3, 1] },
                  }}
                  className={`rts-step-card${isActive ? " is-active" : ""}`}
                  onClick={() => setActiveStep(idx)}
                  onMouseEnter={() => setActiveStep(idx)}
                >
                  <div className="rts-step-card-top">
                    <span className="rts-pipe-icon" aria-hidden="true">
                      <Icon size={15} />
                    </span>
                    <span className="rts-step-mini-num">{num}</span>
                  </div>
                  <div className="rts-step-card-body">
                    <div style={{ overflow: "hidden" }}>
                      <motion.h3
                        initial={reduce ? false : { y: "110%", opacity: 0 }}
                        animate={
                          reduce || cardsInView ? { y: "0%", opacity: 1 } : { y: "110%", opacity: 0 }
                        }
                        transition={{
                          duration: 0.52,
                          delay: reduce ? 0 : 0.1 + idx * 0.1,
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
                          duration: 0.54,
                          delay: reduce ? 0 : 0.16 + idx * 0.1,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        {detail}
                      </motion.p>
                    </div>
                  </div>
                  <motion.span
                    className="rts-pipe-out"
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={
                      reduce || cardsInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }
                    }
                    transition={{
                      duration: 0.42,
                      delay: reduce ? 0 : 0.22 + idx * 0.1,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {output}
                  </motion.span>
                </motion.button>
              );
            })}
          </div>

          {/* Horizontal divider line + clickable 01..05 numbering pills */}
          <div className="rts-steps-track" aria-hidden="true">
            <div className="rts-steps-line">
              <motion.span
                className="rts-steps-line-fill"
                animate={{
                  scaleX: cardsInView || reduce ? (activeStep + 1) / PIPELINE_STEPS.length : 0,
                }}
                transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.18, duration: 0.45 }}
              />
            </div>
            <div className="rts-steps-numbers">
              {PIPELINE_STEPS.map(({ num }, idx) => {
                const isActive = idx === activeStep;
                const isPast = idx < activeStep;
                return (
                  <div
                    key={num}
                    className={`rts-steps-num-slot${isActive ? " is-active" : ""}`}
                  >
                    <motion.button
                      type="button"
                      tabIndex={-1}
                      initial={reduce ? false : { opacity: 0, y: 14, scale: 0.86 }}
                      animate={
                        reduce || cardsInView
                          ? { opacity: 1, y: 0, scale: 1 }
                          : { opacity: 0, y: 14, scale: 0.86 }
                      }
                      transition={{
                        duration: 0.45,
                        delay: reduce ? 0 : 0.2 + idx * 0.08,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className={`rts-step-pill${isActive ? " is-active" : ""}${isPast ? " is-past" : ""}`}
                      onClick={() => setActiveStep(idx)}
                    >
                      {num}
                    </motion.button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
