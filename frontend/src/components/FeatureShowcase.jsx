import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import Orb from "./Orb";
import AuraOrb from "./AuraOrb";
import LuminousType from "./LuminousType";
import FloatingParticlesBackground from "./FloatingParticlesBackground";
import MagicTransform from "./MagicTransform";

const FEATURES = [
  {
    id: "chat",
    title: "AI Chat",
    windowTitle: "zenoxi.ai — AI Chat",
    description:
      "Ask questions, search the web, and analyze files in one unified thread.",
    href: "/ai-chat",
    ctaLabel: "Explore AI Chat",
    preview: "chat",
  },
  {
    id: "agents",
    title: "Website AI Chatbots",
    windowTitle: "zenoxi.ai — Website AI Chatbots",
    description:
      "Train an AI assistant on your site content to answer visitors around the clock.",
    href: "/website-agent",
    ctaLabel: "Build Your Website AI Chatbot",
    preview: "agents",
  },
  {
    id: "resume",
    title: "Resume & ATS Tools",
    windowTitle: "zenoxi.ai — Resume Studio",
    description:
      "Check job-description match, tailor bullets with Project Coach, and export A4 PDFs.",
    href: "/resume-tools",
    ctaLabel: "Open Resume Studio",
    preview: "resume",
  },
  {
    id: "instagram",
    title: "Instagram Continuity",
    windowTitle: "zenoxi.ai — Instagram Sync",
    description:
      "Start a chat in Instagram DMs and type /web to pick up the exact thread in Zenoxi.",
    href: "/messaging",
    ctaLabel: "See Instagram Continuity",
    preview: "instagram",
  },
  {
    id: "whatsapp",
    title: "WhatsApp Continuity",
    windowTitle: "zenoxi.ai — WhatsApp (Coming Soon)",
    description:
      "Continue WhatsApp conversations straight into Zenoxi Web with /web — coming soon.",
    href: "/messaging",
    ctaLabel: "Preview WhatsApp Sync",
    preview: "whatsapp",
  },
];

const SMOOTH_EASE = [0.22, 1, 0.36, 1];

const AGENT_QUICK_PROMPTS = [
  {
    q: "How does doc sync work?",
    a: "Connect your URL or sitemap once — Zenoxi re-indexes updates automatically.",
  },
  {
    q: "Do you support SAML SSO?",
    a: "Yes — SAML 2.0 SSO and custom domain widgets are included on Pro.",
  },
];

/**
 * Interactive mini website preview with a clickable bottom-right AI Agent widget.
 */
function WebsiteAgentPreview() {
  const reduce = useReducedMotion();
  const msgsRef = useRef(null);
  const [open, setOpen] = useState(Boolean(reduce));
  const [messages, setMessages] = useState([
    {
      role: "user",
      text: "Do you support SAML SSO and custom knowledge sync?",
    },
    {
      role: "ai",
      text: "Yes — SAML 2.0 SSO is included on Pro, and your help center re-indexes automatically.",
    },
  ]);

  useEffect(() => {
    if (reduce) return undefined;
    setOpen(false);
    const timer = window.setTimeout(() => setOpen(true), 650);
    return () => window.clearTimeout(timer);
  }, [reduce]);

  useEffect(() => {
    const el = msgsRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  const handleQuickAsk = (item) => {
    setMessages((prev) => [
      ...prev.slice(-2),
      { role: "user", text: item.q },
      { role: "ai", text: item.a },
    ]);
  };

  return (
    <div className="fs-site-stage">
      {/* Mini Website Backdrop */}
      <div className="fs-site-nav" aria-hidden="true">
        <span className="fs-site-logo">acme.cloud</span>
        <div className="fs-site-links">
          <span>Docs</span>
          <span>Pricing</span>
          <span>Security</span>
        </div>
      </div>

      <div className="fs-site-hero" aria-hidden="true">
        <div className="fs-site-badge">Developer Platform</div>
        <div className="fs-site-h1">Automated infrastructure for modern teams</div>
        <div className="fs-site-sub">
          Deploy globally in seconds with built-in observability and SOC 2 compliance.
        </div>
        <div className="fs-site-cards">
          <div className="fs-site-card">
            <span className="fs-site-card-line is-short" />
            <span className="fs-site-card-line" />
          </div>
          <div className="fs-site-card">
            <span className="fs-site-card-line is-short" />
            <span className="fs-site-card-line" />
          </div>
        </div>
      </div>

      {/* Floating Chat Widget anchored above bottom-right launcher */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fs-site-widget"
            initial={reduce ? false : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.24, ease: SMOOTH_EASE }}
          >
            <div className="fs-site-widget-head">
              <div className="fs-site-widget-title">
                <AuraOrb size={16} />
                <span>Acme AI Agent</span>
                <span className="fs-live-dot" aria-hidden="true" />
              </div>
              <button
                type="button"
                className="fs-site-widget-close"
                onClick={() => setOpen(false)}
                aria-label="Close chat widget"
              >
                ×
              </button>
            </div>

            <div ref={msgsRef} className="fs-site-widget-msgs">
              {messages.map((m, i) => (
                <div
                  key={`${i}-${m.text.slice(0, 12)}`}
                  className={`fs-site-bubble ${m.role === "user" ? "is-user" : "is-ai"}`}
                >
                  {m.text}
                </div>
              ))}
            </div>

            <div className="fs-site-widget-prompts">
              {AGENT_QUICK_PROMPTS.map((item) => (
                <button
                  key={item.q}
                  type="button"
                  className="fs-site-prompt-btn"
                  onClick={() => handleQuickAsk(item)}
                >
                  {item.q}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-Right Clickable AI Agent Launcher */}
      <button
        type="button"
        className={`fs-site-fab${open ? " is-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close website AI chatbot" : "Open website AI chatbot"}
      >
        <AuraOrb size={20} thinking={!open} />
        <span className="fs-live-dot" aria-hidden="true" />
        <span>{open ? "Close" : "Ask AI"}</span>
      </button>
    </div>
  );
}

/**
 * Real iPhone Pro (9:19.5) Instagram DM mockup continuing into Zenoxi Web.
 */
function InstagramContinuityPreview() {
  return (
    <div className="fs-dash fs-dash-ig-phone">
      {/* Left: Real iPhone Pro Frame (9:19.5 aspect ratio, shadow-free) */}
      <div className="fs-ig-iphone-shell" aria-label="Instagram DM on iPhone">
        <span className="fs-iphone-btn fs-iphone-btn-action" aria-hidden="true" />
        <span className="fs-iphone-btn fs-iphone-btn-vol-up" aria-hidden="true" />
        <span className="fs-iphone-btn fs-iphone-btn-vol-dn" aria-hidden="true" />
        <span className="fs-iphone-btn fs-iphone-btn-power" aria-hidden="true" />

        <div className="fs-ig-iphone">
          {/* iOS Status Bar + Dynamic Island */}
          <div className="fs-iphone-statusbar" aria-hidden="true">
            <span className="fs-iphone-time">9:41</span>
            <div className="fs-ig-island">
              <span className="fs-ig-lens" />
            </div>
            <div className="fs-iphone-signals">
              <span className="fs-sig-bars">
                <i />
                <i />
                <i />
              </span>
              <span className="fs-sig-batt" />
            </div>
          </div>

          {/* Real Instagram DM Top Bar */}
          <div className="fs-ig-phone-head">
            <span className="fs-ig-phone-back" aria-hidden="true">‹</span>
            <AuraOrb size={18} />
            <div className="fs-ig-user-meta">
              <span className="fs-ig-phone-name">Zenoxi</span>
              <span className="fs-ig-phone-handle">zenoxi.ai</span>
            </div>
            <div className="fs-ig-head-icons" aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
            </div>
          </div>

          {/* Instagram DM Thread */}
          <div className="fs-ig-phone-msgs">
            <div className="fs-ig-time-stamp">Today 9:40 AM</div>
            <div className="fs-ig-dm-row is-out">
              <div className="fs-ig-bubble is-ig-out">
                Draft Q4 launch posts for our site
              </div>
            </div>
            <div className="fs-ig-dm-row is-in">
              <AuraOrb size={13} />
              <div className="fs-ig-bubble is-ig-in">
                Here are 3 launch hooks ready to go.
              </div>
            </div>
            <div className="fs-ig-dm-row is-out">
              <div className="fs-ig-bubble is-ig-out is-cmd">/web</div>
            </div>
            <div className="fs-ig-dm-row is-in">
              <AuraOrb size={13} />
              <div className="fs-ig-bubble is-ig-in">
                Synced! Open Zenoxi Web to continue.
              </div>
            </div>
          </div>

          {/* Instagram DM Bottom Composer + Home Indicator */}
          <div className="fs-ig-phone-footer" aria-hidden="true">
            <div className="fs-ig-composer">
              <span className="fs-ig-cam-btn">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9 3L7.17 5H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2h-3.17L15 3H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
                </svg>
              </span>
              <span className="fs-ig-composer-text">Message...</span>
              <span className="fs-ig-composer-actions">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="M21 15l-5-5L5 21" />
                </svg>
              </span>
            </div>
            <div className="fs-iphone-homebar" />
          </div>
        </div>
      </div>

      {/* Center: Continuity Bridge */}
      <div className="fs-ig-bridge" aria-hidden="true">
        <span className="fs-ig-sync-pill">
          <span className="fs-live-dot" />
          /web sync
        </span>
        <span className="fs-ig-arrow">→</span>
      </div>

      {/* Right: Zenoxi Web Continuation */}
      <div className="fs-ig-web" aria-label="Continued in Zenoxi Web">
        <div className="fs-ig-web-head">
          <div className="fs-ig-web-brand">
            <AuraOrb size={15} />
            <span>Zenoxi Web</span>
          </div>
          <span className="fs-ig-web-status">
            <span className="fs-live-dot" aria-hidden="true" />
            Synced
          </span>
        </div>
        <div className="fs-ig-web-banner">
          Continued from Instagram DM
        </div>
        <div className="fs-ig-web-msgs">
          <div className="fs-ig-bubble is-user">
            Draft Q4 launch posts for our site
          </div>
          <div className="fs-ig-bubble is-ai">
            Continuing your thread — ready to expand, edit, or export to docs.
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * ChatGPT-style AI Chat workspace preview (sidebar, top model bar, thread, bottom composer).
 */
function ChatWorkspacePreview() {
  return (
    <div className="fs-dash fs-gpt-shell">
      {/* Left Sidebar */}
      <aside className="fs-gpt-sidebar" aria-hidden="true">
        <div className="fs-gpt-new-btn">
          <span>+ New chat</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </div>

        <div className="fs-gpt-nav-group">
          <div className="fs-gpt-nav-label">Today</div>
          <div className="fs-gpt-nav-item is-active">Q4 Market Brief</div>
          <div className="fs-gpt-nav-item">API Docs Review</div>
          <div className="fs-gpt-nav-item">Agent Latency Audit</div>
        </div>

        <div className="fs-gpt-nav-group">
          <div className="fs-gpt-nav-label">Yesterday</div>
          <div className="fs-gpt-nav-item">Resume ATS Strategy</div>
        </div>

        <div className="fs-gpt-user-foot">
          <span className="fs-gpt-avatar">Z</span>
          <span className="fs-gpt-plan">Zenoxi Workspace</span>
        </div>
      </aside>

      {/* Main Chat Pane */}
      <div className="fs-gpt-main">
        {/* Top Model Bar */}
        <div className="fs-gpt-topbar">
          <span className="fs-gpt-model-pill">
            Zenoxi 4o <span aria-hidden="true">▾</span>
          </span>
          <span className="fs-gpt-share-pill">Share</span>
        </div>

        {/* Scrollable Thread */}
        <div className="fs-gpt-thread">
          <div className="fs-gpt-user-row">
            <div className="fs-gpt-user-bubble">
              Compare top AI agent frameworks and cite benchmarks.
            </div>
          </div>

          <div className="fs-gpt-ai-row">
            <div className="fs-gpt-ai-avatar">
              <AuraOrb size={18} />
            </div>
            <div className="fs-gpt-ai-body">
              <p>
                Here is a structured comparison across latency, tool
                reliability, and context retention:
              </p>
              <div className="fs-source-chips">
                <span className="fs-chip">github.com</span>
                <span className="fs-chip">arxiv.org</span>
                <span className="fs-chip">docs.zenoxi.ai</span>
              </div>
              <div className="fs-gpt-msg-actions" aria-hidden="true">
                <span>Copy</span>
                <span>·</span>
                <span>Regenerate</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom ChatGPT-style Composer */}
        <div className="fs-gpt-composer-wrap">
          <div className="fs-gpt-composer">
            <span className="fs-gpt-plus" aria-hidden="true">+</span>
            <span className="fs-gpt-placeholder">Message Zenoxi...</span>
            <span className="fs-gpt-web-chip">Search</span>
            <span className="fs-gpt-send" aria-hidden="true">↑</span>
          </div>
          <div className="fs-gpt-footnote" aria-hidden="true">
            Zenoxi can make mistakes. Check important info.
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Real iPhone Pro (9:19.5) WhatsApp chat mockup (Coming Soon) continuing into Zenoxi Web.
 */
function WhatsAppContinuityPreview() {
  return (
    <div className="fs-dash fs-dash-ig-phone">
      {/* Left: Real iPhone Pro Frame (9:19.5 aspect ratio, shadow-free) */}
      <div className="fs-ig-iphone-shell" aria-label="WhatsApp chat on iPhone">
        <span className="fs-iphone-btn fs-iphone-btn-action" aria-hidden="true" />
        <span className="fs-iphone-btn fs-iphone-btn-vol-up" aria-hidden="true" />
        <span className="fs-iphone-btn fs-iphone-btn-vol-dn" aria-hidden="true" />
        <span className="fs-iphone-btn fs-iphone-btn-power" aria-hidden="true" />

        <div className="fs-ig-iphone fs-wa-screen">
          {/* iOS Status Bar + Dynamic Island */}
          <div className="fs-iphone-statusbar" aria-hidden="true">
            <span className="fs-iphone-time">9:41</span>
            <div className="fs-ig-island">
              <span className="fs-ig-lens" />
            </div>
            <div className="fs-iphone-signals">
              <span className="fs-sig-bars">
                <i />
                <i />
                <i />
              </span>
              <span className="fs-sig-batt" />
            </div>
          </div>

          {/* WhatsApp Top Header */}
          <div className="fs-ig-phone-head fs-wa-head">
            <span className="fs-ig-phone-back" aria-hidden="true">‹</span>
            <AuraOrb size={18} />
            <div className="fs-ig-user-meta">
              <span className="fs-ig-phone-name">Zenoxi AI</span>
              <span className="fs-ig-phone-handle">WhatsApp · Soon</span>
            </div>
            <div className="fs-ig-head-icons" aria-hidden="true">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </div>
          </div>

          {/* WhatsApp Thread */}
          <div className="fs-ig-phone-msgs fs-wa-msgs">
            <div className="fs-ig-time-stamp">TODAY</div>
            <div className="fs-ig-dm-row is-out">
              <div className="fs-ig-bubble is-wa-out">
                Summarize today&apos;s client call <span className="fs-wa-ticks">✓✓</span>
              </div>
            </div>
            <div className="fs-ig-dm-row is-in">
              <div className="fs-ig-bubble is-wa-in">
                3 action items extracted &amp; ready.
              </div>
            </div>
            <div className="fs-ig-dm-row is-out">
              <div className="fs-ig-bubble is-wa-out is-cmd">
                /web <span className="fs-wa-ticks">✓✓</span>
              </div>
            </div>
          </div>

          {/* WhatsApp Composer + Home Indicator */}
          <div className="fs-ig-phone-footer" aria-hidden="true">
            <div className="fs-ig-composer fs-wa-composer">
              <span className="fs-ig-composer-text">Message</span>
              <span className="fs-wa-mic">●</span>
            </div>
            <div className="fs-iphone-homebar" />
          </div>
        </div>
      </div>

      {/* Center: Continuity Bridge */}
      <div className="fs-ig-bridge" aria-hidden="true">
        <span className="fs-ig-sync-pill">
          <span className="fs-live-dot" />
          Coming Soon
        </span>
        <span className="fs-ig-arrow">→</span>
      </div>

      {/* Right: Zenoxi Web Continuation */}
      <div className="fs-ig-web" aria-label="WhatsApp continuity coming soon in Zenoxi Web">
        <div className="fs-ig-web-head">
          <div className="fs-ig-web-brand">
            <AuraOrb size={15} />
            <span>Zenoxi Web</span>
          </div>
          <span className="fs-wa-soon-badge">Coming Soon</span>
        </div>
        <div className="fs-ig-web-banner">
          WhatsApp → Web Continuity
        </div>
        <div className="fs-ig-web-msgs">
          <div className="fs-ig-bubble is-user">
            Summarize today&apos;s client call
          </div>
          <div className="fs-ig-bubble is-ai">
            Pick up the exact WhatsApp thread inside Zenoxi Web with one /web command.
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Temporary dashboard previews rendered inside the shadow-free macOS window.
 */
function FeatureWindowBody({ preview }) {
  if (preview === "chat") {
    return <ChatWorkspacePreview />;
  }

  if (preview === "agents") {
    return <WebsiteAgentPreview />;
  }

  if (preview === "resume") {
    return (
      <div className="fs-dash fs-dash-resume">
        <MagicTransform height={274} />
      </div>
    );
  }

  if (preview === "whatsapp") {
    return <WhatsAppContinuityPreview />;
  }

  return <InstagramContinuityPreview />;
}

/**
 * Scroll-driven Features showcase:
 * 1) Centered Zenoxi Orb (with orbit & mouse-tracking eyes) appears on entry.
 * 2) Scrolling docks the Orb left beside the feature heading, opens AuraOrb in thinking mode,
 *    and streams the description letter by letter while the right macOS window opens.
 * 3) Further scrolling transitions out the current feature and slides the next macOS window up.
 */
export default function FeatureShowcase() {
  const sectionRef = useRef(null);
  const reduce = useReducedMotion();
  const [isDark, setIsDark] = useState(
    () => document.documentElement.dataset.theme === "dark"
  );
  const [phase, setPhase] = useState(reduce ? 0 : -1);
  const [isThinking, setIsThinking] = useState(false);
  const [typedCount, setTypedCount] = useState(0);

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.dataset.theme === "dark");
    window.addEventListener("zenoxi:theme-change", sync);
    return () => window.removeEventListener("zenoxi:theme-change", sync);
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const { scrollYProgress: entryProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "start start"],
  });

  const entryOrbScale = useTransform(entryProgress, [0, 0.35, 1], [3.8, 3.5, 1]);
  const entryOrbY = useTransform(entryProgress, [0, 0.35, 1], [-120, -96, 0]);
  const entryHintOpacity = useTransform(entryProgress, [0.72, 1], [0, 1]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (reduce) {
      setPhase(0);
      return;
    }
    if (p < 0.12) setPhase(-1);
    else if (p < 0.296) setPhase(0);
    else if (p < 0.472) setPhase(1);
    else if (p < 0.648) setPhase(2);
    else if (p < 0.824) setPhase(3);
    else setPhase(4);
  });

  const activeFeature = phase >= 0 ? FEATURES[phase] : null;

  useEffect(() => {
    if (!activeFeature) {
      setIsThinking(false);
      setTypedCount(0);
      return undefined;
    }

    const fullText = activeFeature.description;
    if (reduce) {
      setIsThinking(false);
      setTypedCount(fullText.length);
      return undefined;
    }

    setIsThinking(true);
    setTypedCount(0);

    let typeTimer = 0;
    const thinkTimer = window.setTimeout(() => {
      setIsThinking(false);
      let count = 0;
      typeTimer = window.setInterval(() => {
        count += 1;
        setTypedCount(count);
        if (count >= fullText.length) {
          window.clearInterval(typeTimer);
        }
      }, 15);
    }, 520);

    return () => {
      window.clearTimeout(thinkTimer);
      if (typeTimer) window.clearInterval(typeTimer);
    };
  }, [phase, activeFeature, reduce]);

  const revealedText = activeFeature
    ? activeFeature.description.slice(0, typedCount)
    : "";
  const isTypingDone = activeFeature
    ? typedCount >= activeFeature.description.length
    : false;

  return (
    <section
      id="features"
      ref={sectionRef}
      className="feature-showcase-section"
      aria-label="Zenoxi Features"
    >
      <div className="feature-showcase-sticky">
        <div className="fs-particles-bg" aria-hidden="true">
          <FloatingParticlesBackground
            particleCount={55}
            particleSize={2}
            particleOpacity={isDark ? 0.6 : 0.45}
            glowIntensity={8}
            movementSpeed={0.5}
            mouseInfluence={110}
            backgroundColor="transparent"
            particleColor={isDark ? "#FFFFFF" : "#FF6A2B"}
            mouseGravity="attract"
            gravityStrength={45}
            glowAnimation="ease"
          />
        </div>
        <div className="feature-showcase-inner">
          {phase < 0 ? (
            <div className="fs-entry-stage">
              <motion.div
                layoutId="fs-zenoxi-orb"
                className="fs-entry-orb"
                style={
                  reduce
                    ? undefined
                    : { scale: entryOrbScale, y: entryOrbY }
                }
                transition={{ type: "spring", stiffness: 220, damping: 26 }}
              >
                <Orb size={108} track state="idle" />
              </motion.div>
              <motion.span
                className="fs-entry-hint"
                style={reduce ? undefined : { opacity: entryHintOpacity }}
              >
                Scroll to explore features
              </motion.span>
            </div>
          ) : (
            <div className="fs-split-grid">
              {/* Left column: Orb + Heading + Thinking AuraOrb + Letter-by-letter text */}
              <div className="fs-left-col">
                <div className="fs-heading-row">
                  <motion.div
                    layoutId="fs-zenoxi-orb"
                    className="fs-docked-orb"
                    transition={{ type: "spring", stiffness: 220, damping: 26 }}
                  >
                    <Orb
                      size={56}
                      track
                      state={isThinking ? "thinking" : "idle"}
                    />
                  </motion.div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeFeature.id}
                      exit={reduce ? undefined : { opacity: 0, y: -12 }}
                      transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                    >
                      <LuminousType
                        as="h2"
                        trigger="load"
                        delay={0.04}
                        className="fs-feature-title"
                        lines={[activeFeature.title]}
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeFeature.id}
                    className="fs-ai-stream-block"
                    initial={reduce ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, y: -12 }}
                    transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                  >
                    <div className="fs-thinking-row">
                      <AuraOrb size={24} thinking={isThinking} />
                      <span
                        className={`fs-thinking-pill${isThinking ? " is-active" : ""}`}
                      >
                        <span className="fs-live-dot" aria-hidden="true" />
                        {isThinking
                          ? "Thinking..."
                          : isTypingDone
                          ? "Ready"
                          : "Generating..."}
                      </span>
                    </div>

                    <p className="fs-stream-copy" aria-live="polite">
                      {revealedText}
                      {!isTypingDone && !reduce && (
                        <span className="fs-stream-cursor" aria-hidden="true" />
                      )}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="fs-step-dots" aria-hidden="true">
                  {FEATURES.map((f, idx) => (
                    <span
                      key={f.id}
                      className={`fs-step-dot${idx === phase ? " is-active" : ""}`}
                    />
                  ))}
                </div>
              </div>

              {/* Right column: macOS window rising from bottom to top on feature change */}
              <div className="fs-right-col">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeFeature.id}
                    className="fs-mac-window"
                    initial={reduce ? false : { opacity: 0, y: 64 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, y: -48 }}
                    transition={{ duration: 0.42, ease: SMOOTH_EASE }}
                  >
                    <div className="fs-mac-titlebar">
                      <div className="fs-mac-lights" aria-hidden="true">
                        <span className="fs-mac-dot is-red" />
                        <span className="fs-mac-dot is-yellow" />
                        <span className="fs-mac-dot is-green" />
                      </div>
                      <span className="fs-mac-title">
                        {activeFeature.windowTitle}
                      </span>
                      <span className="fs-mac-spacer" aria-hidden="true" />
                    </div>
                    <div className="fs-mac-body">
                      <FeatureWindowBody preview={activeFeature.preview} />
                    </div>
                  </motion.div>
                </AnimatePresence>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeFeature.id}
                    className="fs-cta-row"
                    initial={reduce ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: SMOOTH_EASE }}
                  >
                    <a href={activeFeature.href} className="fs-cta-btn">
                      <span>{activeFeature.ctaLabel}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </a>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
