import { useEffect, useRef, useState } from "react";
import { LayoutGroup, motion, useInView, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  FileText,
  Mail,
  MessageSquare,
  Send,
  Smartphone,
  Sparkles,
} from "lucide-react";
import Orb from "./Orb";
import AuraOrb from "./AuraOrb";
import LuminousType from "./LuminousType";

const ORBIT_ROWS = [
  {
    radius: 250,
    duration: 28,
    reverse: false,
    opacity: 0.9,
    items: [
      { id: "chat", Icon: MessageSquare, label: "AI Chat" },
      { id: "agent", Icon: Bot, label: "Website AI Chatbot" },
      { id: "resume", Icon: FileText, label: "Resume ATS" },
      { id: "mail", Icon: Mail, label: "Support Mail" },
    ],
  },
  {
    radius: 345,
    duration: 36,
    reverse: true,
    opacity: 0.6,
    items: [
      { id: "spark", Icon: Sparkles, label: "Open Source" },
      { id: "mobile", Icon: Smartphone, label: "/web Sync" },
      { id: "orb", useOrb: true, label: "Zenoxi" },
      { id: "send", Icon: Send, label: "Feedback" },
      { id: "msg", Icon: MessageSquare, label: "Collab" },
    ],
  },
  {
    radius: 440,
    duration: 44,
    reverse: false,
    opacity: 0.35,
    items: [
      { id: "r1", Icon: FileText, label: "A4 PDF" },
      { id: "r2", Icon: Bot, label: "Leads" },
      { id: "r3", Icon: Mail, label: "Bugs" },
      { id: "r4", useOrb: true, label: "Aura" },
      { id: "r5", Icon: Sparkles, label: "Students" },
      { id: "r6", Icon: Smartphone, label: "Continuity" },
    ],
  },
];

const TOPICS = ["Feedback", "Bug", "Collab", "Idea"];
const SUPPORT_EMAIL = "vadlaanilchary225@gmail.com";
const MASK_EASE = [0.16, 1, 0.3, 1];

function ContactReveal({ show, reduce, delay = 0, children }) {
  return (
    <span style={{ display: "block", overflow: "hidden" }}>
      <motion.span
        style={{ display: "block", willChange: "transform, opacity" }}
        initial={reduce ? false : { y: "105%", opacity: 0 }}
        animate={reduce || show ? { y: "0%", opacity: 1 } : { y: "105%", opacity: 0 }}
        transition={{ duration: reduce ? 0 : 0.78, delay: reduce ? 0 : delay, ease: MASK_EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * Unique `circles-tw`-inspired Contact & Collaboration hub:
 * Concentric dashed SVG orbital paths with counter-rotating upright icons
 * surrounding a minimalist, shadow-free unified message composer card.
 */
export default function ContactCircles() {
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.22 });
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(() => (reduce ? "docked" : "waiting"));
  const [topic, setTopic] = useState("Feedback");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (reduce) {
      setPhase("docked");
      return undefined;
    }
    if (!inView) return undefined;
    setPhase("center");
    const timer = window.setTimeout(() => setPhase("docked"), 780);
    return () => window.clearTimeout(timer);
  }, [inView, reduce]);

  const cardOpen = reduce || phase === "docked";

  const handleSubmit = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent(`[Zenoxi ${topic}] Message from ${email || "visitor"}`);
    const body = encodeURIComponent(
      `Topic: ${topic}\nFrom: ${email || "Not provided"}\n\n${message}`
    );
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    setSent(true);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section ref={sectionRef} id="contact" className="cc-section" aria-labelledby="cc-title">
      <LayoutGroup id="contact-orb-intro">
        {/* Concentric Circles Background (circles-tw) animating in one by one */}
        <div className="cc-orbits-stage" aria-hidden="true">
          <svg className="cc-paths-svg" viewBox="-500 -500 1000 1000">
            {ORBIT_ROWS.map((row, rIdx) => (
              <motion.circle
                key={row.radius}
                cx="0"
                cy="0"
                r={row.radius}
                fill="none"
                className="cc-orbit-path"
                strokeDasharray="8 8"
                initial={reduce ? false : { opacity: 0, scale: 0.84 }}
                animate={
                  reduce || inView
                    ? { opacity: row.opacity, scale: 1 }
                    : { opacity: 0, scale: 0.84 }
                }
                transition={{
                  duration: reduce ? 0 : 0.95,
                  delay: reduce ? 0 : 0.14 + rIdx * 0.28,
                  ease: MASK_EASE,
                }}
              />
            ))}
          </svg>

          {ORBIT_ROWS.map((row, rIdx) => (
            <motion.div
              key={row.radius}
              className="cc-orbit-reveal"
              style={{ willChange: "transform, opacity" }}
              initial={reduce ? false : { opacity: 0, scale: 0.84 }}
              animate={
                reduce || inView
                  ? { opacity: row.opacity, scale: 1 }
                  : { opacity: 0, scale: 0.84 }
              }
              transition={{
                duration: reduce ? 0 : 0.95,
                delay: reduce ? 0 : 0.14 + rIdx * 0.28,
                ease: MASK_EASE,
              }}
            >
              <ul
                className={`cc-orbit-ring${row.reverse ? " is-reverse" : ""}${reduce ? " is-static" : ""}`}
                style={{
                  width: row.radius * 2,
                  height: row.radius * 2,
                  "--cc-dur": `${row.duration}s`,
                  "--cc-blur": `${rIdx * 0.6}px`,
                }}
              >
                {row.items.map((item, idx) => {
                  const angle = -90 + (360 / row.items.length) * idx;
                  const Icon = item.Icon;
                  return (
                    <li
                      key={item.id}
                      className="cc-orbit-item"
                      style={{
                        "--cc-angle": `${angle}deg`,
                        "--cc-radius": `${row.radius}px`,
                      }}
                    >
                      <span
                        className={`cc-orbit-badge${row.reverse ? " is-reverse" : ""}${reduce ? " is-static" : ""}`}
                      >
                        {item.useOrb ? <AuraOrb size={18} /> : <Icon size={16} />}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          ))}
        </div>

        {/* Intro Center Eye Orb -> Flies to Top-Left of Card */}
        {phase === "center" && !reduce && (
          <motion.div
            className="cc-center-orb"
            layoutId="cc-eye-orb"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: MASK_EASE }}
          >
            <Orb size={62} track state="idle" />
          </motion.div>
        )}

        {/* Centered Minimalist Composer Card */}
        <motion.div
          className="cc-card"
          style={{ willChange: "transform, opacity" }}
          initial={reduce ? false : { opacity: 0, scale: 0.93, y: 12 }}
          animate={
            cardOpen
              ? { opacity: 1, scale: 1, y: 0 }
              : { opacity: 0, scale: 0.93, y: 12 }
          }
          transition={{
            duration: reduce ? 0 : 0.85,
            delay: reduce ? 0 : 0.16,
            ease: MASK_EASE,
          }}
        >
          {/* Top bar: Orb + Eyebrow + 1-click Copy Email */}
          <div className="cc-top-row">
            <div className="cc-brand-pill">
              {cardOpen ? (
                <motion.span
                  className="cc-docked-orb"
                  layoutId="cc-eye-orb"
                  transition={{ duration: 0.82, ease: MASK_EASE }}
                >
                  <Orb size={24} track state={sent ? "streaming" : "idle"} />
                </motion.span>
              ) : (
                <span className="cc-docked-orb" aria-hidden="true" />
              )}
              <ContactReveal show={cardOpen} reduce={Boolean(reduce)} delay={0.28}>
                <span>Reach Out</span>
              </ContactReveal>
            </div>
            <ContactReveal show={cardOpen} reduce={Boolean(reduce)} delay={0.32}>
              <button
                type="button"
                className="cc-copy-chip"
                onClick={handleCopy}
                aria-label="Copy support email"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? "Copied" : SUPPORT_EMAIL}</span>
              </button>
            </ContactReveal>
          </div>

          {/* Heading & Segmented Topic Bar */}
          <div className="cc-title-block">
            <LuminousType
              as="h2"
              id="cc-title"
              trigger="scroll"
              delay={0.36}
              className="cc-heading"
              lines={["Let's build something together."]}
            />
            <ContactReveal show={cardOpen} reduce={Boolean(reduce)} delay={0.44}>
              <p className="cc-sub">
                Send feedback, report a bug, or collaborate directly.
              </p>
            </ContactReveal>
          </div>

          <ContactReveal show={cardOpen} reduce={Boolean(reduce)} delay={0.52}>
            <div className="cc-seg-bar" role="radiogroup" aria-label="Message topic">
              {TOPICS.map((t) => {
                const active = topic === t;
                return (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`cc-seg-btn${active ? " is-active" : ""}`}
                    onClick={() => {
                      setTopic(t);
                      setSent(false);
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="cc-seg-pill"
                        className="cc-seg-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="cc-seg-label">{t}</span>
                  </button>
                );
              })}
            </div>
          </ContactReveal>

          {/* Unified Prompt-Style Message Composer */}
          <ContactReveal show={cardOpen} reduce={Boolean(reduce)} delay={0.6}>
            <form className="cc-composer" onSubmit={handleSubmit}>
              <div className="cc-composer-from">
                <span className="cc-from-label">From</span>
                <input
                  type="email"
                  className="cc-from-input"
                  placeholder="you@domain.com (optional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-label="Your email"
                />
              </div>

              <div className="cc-composer-body">
                <textarea
                  className="cc-composer-textarea"
                  rows={3}
                  required
                  placeholder={`Write your ${topic.toLowerCase()}...`}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (sent) setSent(false);
                  }}
                  aria-label="Your message"
                />
                <div className="cc-composer-foot">
                  <span className="cc-composer-hint">
                    {sent ? "Opened in your mail app" : "Direct to support mail"}
                  </span>
                  <button type="submit" className="cc-send-btn">
                    <span>{sent ? "Sent" : "Send"}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </form>
          </ContactReveal>
        </motion.div>
      </LayoutGroup>
    </section>
  );
}
