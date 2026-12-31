import ChristmasGreeting, { ChristmasSnow } from "./ChristmasGreeting";
import { useNewYearCelebration, NewYearEffects, NewYearGreeting } from "./NewYearCelebration";
import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { animate, motion, AnimatePresence, LayoutGroup, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Code2,
  Mail,
  Sparkles,
  Target,
  X,
  ShieldCheck,
  Download,
  Menu,
  ArrowUp,
  SearchCheck,
  ChevronLeft,
  Phone,
  Video,
  MoreHorizontal,
  Plus,
  Image as ImageIcon,
  Mic,
  Heart,
  Signal,
  Wifi,
  BatteryFull,
  Bot,
  Instagram,
  MessageSquare,
  Users,
  MessageCircle,
  FileText,
  Paperclip,
} from "./DrawingIcons";
import { Printer } from "lucide-react";
import Orb3D from "./Orb3D";
import AuraOrb from "./AuraOrb";
import LandingAssistant from "./LandingAssistant";
import { readSiteStats } from "../siteMetrics";
import ZenoxiWordmark from "./ZenoxiWordmark";
import Aurora from "./Aurora";
import ThemeToggle from "./ThemeToggle";
import { API } from "../config";
import { installAuthFetch } from "../auth";
import GridRise from "./GridRise";
import FramerTOC from "./FramerTOC";
import Stats24 from "./Stats24";
import MaskedLinesReveal from "./MaskedLinesReveal";
import LuminousType from "./LuminousType";
import HeroChatBar from "./HeroChatBar";
import FeatureShowcase from "./FeatureShowcase";
import WorkspacePipeline from "./WorkspacePipeline";
import About13 from "./About13";
import FAQFlexRail from "./FAQFlexRail";
import QuoteSection from "./QuoteSection";
import ContactCircles from "./ContactCircles";
import VaporType from "./VaporType";
import BlinkingSquares from "./BlinkingSquares";
import ChatMacWindow from "./ChatMacWindow";
import Grainient from "./Grainient";
import OrbitPet from "./OrbitPet";
import ConcentricTides from "./ConcentricTides";
import HorizonBloom from "./HorizonBloom";
import TerminalRain from "./TerminalRain";
import SpiralFunnel from "./SpiralFunnel";
import DottedWaves from "./DottedWaves";
const ResumeHero51 = lazy(() => import("./ResumeHero51"));
import PerspectiveGrid from "./PerspectiveGrid";
const ResumeToolsSectionsPage = lazy(() => import("./ResumeToolsSectionsPage"));
const WebsiteAgentLiveDemo = lazy(() => import("./WebsiteAgentLiveDemo"));
const MessagingPage = lazy(() => import("./MessagingSections"));
const LegalPage = lazy(() => import("./LegalPages"));
const WebsiteAgentSectionsPage = lazy(() => import("./WebsiteAgentSectionsPage"));
import "./Landing.css";
import "./NewLanding.css";

installAuthFetch(API);

const FEATURE_LINKS = [
  { href: "/ai-chat", label: "AI Chat", description: "Ask questions, search the web, and work with files." },
  { href: "/website-agent", label: "Website AI Chatbot", description: "Answer visitor questions from your site content." },
  { href: "/messaging", label: "Instagram & WhatsApp", description: "Continue Instagram & WhatsApp chats in Zenoxi." },
  { href: "/resume-tools", label: "Resume Tools", description: "Check job match, tailor a draft, and export a resume." },
  { href: "/faq", label: "FAQ", description: "Get answers about Zenoxi features." },
];

const PUBLIC_PAGES = {
  "/ai-chat": { title: "AI Chat Assistant for Questions, Web Search & Files", description: "Use Zenoxi AI chat to explore ideas, search the web, and ask questions about supported documents in one conversation.", keywords: "AI chat assistant, AI assistant for files, web search AI chat, online AI chat tool", component: "chat" },
  "/website-agent": { title: "Website AI Chatbot for Visitor Questions", description: "Create a website AI chatbot that answers visitor questions using your website content and business knowledge.", keywords: "website AI chatbot, AI website assistant for businesses, website chatbot for digital marketing teams, website customer support chatbot", component: "agents" },
  "/messaging": { title: "Instagram & WhatsApp AI Chat That Continues in Zenoxi", description: "Chat with Zenoxi on Instagram today and WhatsApp soon, then send /web to continue the same conversation in the Zenoxi app.", keywords: "Instagram AI chat, WhatsApp AI chat, Instagram DM assistant, continue chat on web", component: "messaging" },
  "/instagram": { title: "Instagram & WhatsApp AI Chat That Continues in Zenoxi", description: "Chat with Zenoxi on Instagram today and WhatsApp soon, then send /web to continue the same conversation in the Zenoxi app.", keywords: "Instagram AI chat, Instagram DM assistant, WhatsApp AI chat, continue Instagram chat on web", component: "messaging" },
  "/whatsapp": { title: "Instagram & WhatsApp AI Chat That Continues in Zenoxi", description: "Chat with Zenoxi on Instagram today and WhatsApp soon, then send /web to continue the same conversation in the Zenoxi app.", keywords: "Zenoxi WhatsApp chat, Instagram AI chat, WhatsApp AI assistant coming soon", component: "messaging" },
  "/resume-tools": { title: "Resume ATS Match Analysis & Tailoring Tools", description: "Review estimated resume and job-description alignment, tailor a draft using your experience, and export a clean PDF or Word document.", keywords: "resume ATS match checker, AI resume tailoring, resume and job description match, resume PDF export, resume analysis tool", component: "resume" },
  "/faq": { title: "Zenoxi FAQ: AI Chat, Website AI Chatbots & Resume Tools", description: "Find answers about Zenoxi AI chat, website AI chatbots, Instagram chat continuity, and resume match and tailoring tools.", keywords: "Zenoxi FAQ, AI chat questions, website AI chatbot help, resume ATS tool FAQ", component: "faq" },
  "/privacy": { title: "Privacy Policy", description: "How Zenoxi collects, uses, and protects your information across web, WhatsApp, and Instagram.", keywords: "Zenoxi privacy policy, data protection", component: "privacy" },
  "/terms": { title: "Terms of Service", description: "The terms and acceptable use guidelines for using Zenoxi.", keywords: "Zenoxi terms of service, acceptable use", component: "terms" },
  "/docs": { title: "Documentation", description: "Guides and API documentation for Zenoxi AI Chatbot, Website AI Chatbots, and Resume Builder.", keywords: "Zenoxi documentation, API docs, website chatbot setup", component: "docs" },
  "/data-deletion": { title: "Data Deletion", description: "Step-by-step instructions to delete your Zenoxi chats, files, and account.", keywords: "Zenoxi data deletion, delete account", component: "deletion" },
  "/sitemap": { title: "Sitemap", description: "Directory of all Zenoxi AI chat, website AI chatbot, messaging, resume, and legal pages.", keywords: "Zenoxi sitemap, page directory", component: "sitemap" },
};

export function isPublicLandingPath(pathname) {
  return Object.hasOwn(PUBLIC_PAGES, pathname.replace(/\/$/, ""));
}

function DesktopNav() {
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const navigation = useRef(null);
  const closeTimer = useRef(null);
  const id = useId();

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (!featuresOpen) return;
    function closeOutside(event) {
      if (!navigation.current?.contains(event.target)) setFeaturesOpen(false);
    }
    function onEscape(event) {
      if (event.key !== "Escape") return;
      const nav = navigation.current;
      if (nav?.contains(document.activeElement)) {
        nav.querySelector('[aria-expanded="true"]')?.focus();
      }
      setFeaturesOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [featuresOpen]);

  return (
    <nav ref={navigation} className="nav-links" aria-label="Main navigation">
      <a href="/" className="nav-link" onPointerEnter={() => setFeaturesOpen(false)}>Home</a>
      <div
        className="nav-menu-item"
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") return;
          window.clearTimeout(closeTimer.current);
          setFeaturesOpen(true);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse" && !event.currentTarget.querySelector(":focus-visible")) {
            closeTimer.current = window.setTimeout(() => setFeaturesOpen(false), 140);
          }
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setFeaturesOpen(false);
        }}
      >
        <button
          type="button"
          className="nav-link nav-disclosure"
          aria-expanded={featuresOpen}
          aria-controls={id}
          onClick={() => setFeaturesOpen((open) => !open)}
          onFocus={(event) => {
            if (event.currentTarget.matches(":focus-visible")) setFeaturesOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown") return;
            event.preventDefault();
            setFeaturesOpen(true);
            window.requestAnimationFrame(() => document.getElementById(id)?.querySelector("a")?.focus());
          }}
        >
          Features<span className="nav-disclosure-chevron" aria-hidden="true" />
        </button>
        <div id={id} className="nav-drop" data-open={featuresOpen} aria-hidden={!featuresOpen}>
          <div className="nav-drop-inner">
            {FEATURE_LINKS.map(({ href, label, description }, index) => (
              <a
                key={href}
                href={href}
                tabIndex={featuresOpen ? undefined : -1}
                className="nav-feature-link"
                style={{ "--nav-item-index": index }}
                onClick={() => setFeaturesOpen(false)}
              >
                <span><strong>{label}</strong><small>{description}</small></span>
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
      <a href="/faq" className="nav-link" onPointerEnter={() => setFeaturesOpen(false)}>FAQ</a>
    </nav>
  );
}

function NavBar({ onSignIn }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <motion.header
      className="landing-nav"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="nav-inner">
        <a href="/" className="nav-brand" aria-label="Zenoxi home">
          <ZenoxiWordmark className="nav-title" />
        </a>
        <DesktopNav />
        <div className="nav-actions">
          <ThemeToggle className="theme-toggle-nav" />
          <button className="btn btn-ghost" onClick={onSignIn}>Sign in</button>
          <button className="btn btn-primary" onClick={onSignIn}>Optimize resume</button>
          <button className="nav-menu-toggle" type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {menuOpen && <nav className="nav-mobile-menu" aria-label="Mobile navigation">
        <a href="/" onClick={() => setMenuOpen(false)}>Home</a>
        <a href="/faq" onClick={() => setMenuOpen(false)}>FAQ</a>
        <div className="nav-mobile-features-label">Features</div>
        {FEATURE_LINKS.map(({ href, label }) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
        <button type="button" className="btn btn-primary" onClick={() => { setMenuOpen(false); onSignIn(); }}>Optimize resume</button>
        <button type="button" className="btn btn-ghost" onClick={() => { setMenuOpen(false); onSignIn(); }}>Sign in / Create account</button>
      </nav>}
    </motion.header>
  );
}

const SAMPLE_RESUME_MATCH = {
  matched: ["React", "TypeScript"],
  missing: ["Testing"],
};

function SampleResume({ className }) {
  return (
    <div className={`sample-paper ${className}`} aria-hidden="true">
      <div className="sample-paper-title"><strong>Resume</strong><small>Match your experience to the role</small></div>
      <div className="sample-paper-profile">
        <div className="sample-paper-avatar"><Briefcase size={18} /></div>
        <div className="sample-paper-lines"><span /><span /><span /></div>
      </div>
      <div className="sample-paper-section">
        <strong>Experience</strong>
        <div className="sample-paper-lines"><span /><span /><span /><span /></div>
      </div>
      <div className="sample-paper-section">
        <strong>Skills</strong>
        <div className="sample-paper-lines"><span /><span /><span /></div>
      </div>
      <div className="sample-paper-section">
        <strong>Education</strong>
        <div className="sample-paper-lines"><span /><span /></div>
      </div>
    </div>
  );
}

function Hero({ onSignIn }) {
  const reduce = useReducedMotion();
  const [hasScrolled, setHasScrolled] = useState(false);

  useEffect(() => {
    const hideHintAfterScroll = () => {
      if (window.scrollY > 40) setHasScrolled(true);
    };
    window.addEventListener("scroll", hideHintAfterScroll, { passive: true });
    hideHintAfterScroll();
    return () => window.removeEventListener("scroll", hideHintAfterScroll);
  }, []);

  return (
    <motion.section className="landing-hero" aria-labelledby="hero-title">
      <div className="hero-bg" aria-hidden="true">
        <Aurora energy={0} />
      </div>
      <div className="hero-content">
        <motion.div
          className="hero-visual"
          initial={reduce ? { opacity: 1 } : { opacity: 0, y: 40 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <div className="hero-product-scene" role="group" aria-label="Previews of Zenoxi’s resume tools and website AI chatbot">
            <article className="hero-preview-card hero-resume-sheet" tabIndex={0} aria-label="Sample resume">
              <SampleResume className="hero-resume-page" />
            </article>
            <div className="hero-preview-side">
              <article className="hero-preview-card hero-agent-card" tabIndex={0} aria-label="Website assistant preview">
                <div className="hero-agent-head"><div><strong><ZenoxiWordmark /></strong><span className="hero-agent-description">Website assistant</span></div><span className="hero-agent-dot" /></div>
                <div className="hero-agent-message visitor">Where can I find the product guide?</div>
                <div className="hero-agent-message assistant">I can help you find the right page. What are you looking for?</div>
                <div className="hero-agent-input">Ask a question… <ArrowRight size={16} /></div>
              </article>
              <article className="hero-preview-card hero-match-card" tabIndex={0} aria-label="Resume match preview">
                <strong><SearchCheck size={17} /> Match details</strong>
                <span>Skills and experience</span>
                <div className="sample-paper-lines" aria-hidden="true"><span /><span /></div>
                <span>Keywords to review</span>
                <div className="sample-paper-lines" aria-hidden="true"><span /></div>
              </article>
            </div>
          </div>
        </motion.div>
        <motion.div
          className="hero-text"
          initial={reduce ? { opacity: 1 } : { opacity: 0, y: 30 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <h1 id="hero-title" className="hero-headline">
            One workspace for <span className="gradient-text">AI chat</span>, <span className="gradient-text">resume tools</span>, and <span className="gradient-text">website AI chatbots</span>
          </h1>
          <p className="hero-subtitle">
            Chat with Zenoxi, continue Instagram conversations in the app, review resume matches, and add an AI assistant to your website.
          </p>
          <div className="hero-cta">
            <button className="btn btn-primary btn-lg" onClick={onSignIn}>
              <Sparkles size={18} /> Explore Zenoxi
            </button>
            <a className="btn btn-ghost btn-lg" href="#how">
              See how it works
            </a>
          </div>
          <p className="hero-trust">
            <ShieldCheck size={14} /> AI chat · Resume tools · Website AI chatbots
          </p>
        </motion.div>
      </div>
      <motion.div
        className="hero-scroll-hint"
        animate={hasScrolled ? { opacity: 0, y: 12 } : { opacity: 1, y: [0, 10, 0] }}
        transition={hasScrolled ? { duration: 0.2 } : { duration: 1.5, repeat: Infinity }}
        style={{ pointerEvents: hasScrolled ? "none" : undefined }}
        aria-hidden="true"
      >
        <ArrowUp size={22} />
      </motion.div>
    </motion.section>
  );
}

function RollingNumber({ value }) {
  const [ready, setReady] = useState(false);
  const formatted = value.toLocaleString();

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      <span className="sr-only">{formatted}</span>
      <span className="rolling-number" aria-hidden="true">
        {formatted.split("").map((character, index) => {
          if (!/\d/.test(character)) return <span key={`${character}-${index}`}>{character}</span>;
          return (
            <span className="rolling-digit-window" key={`digit-${index}`}>
              <span className="rolling-digit-strip" style={{ transform: `translateY(-${ready ? Number(character) * 10 : 0}%)` }}>
                {Array.from({ length: 10 }, (_, digit) => <span key={digit}>{digit}</span>)}
              </span>
            </span>
          );
        })}
      </span>
    </>
  );
}

function SiteStats() {
  const [counts, setCounts] = useState(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const controller = new AbortController();
    readSiteStats(controller.signal).then(setCounts).catch(() => {});
    return () => controller.abort();
  }, []);
  const stats = [
    [MessageSquare, "Chats", counts?.chats],
    [Bot, "Website AI chatbots", counts?.website_agents],
    [FileText, "Resumes generated", counts?.resumes_generated],
    [Users, "Site visits", counts?.site_visits],
  ];
  return (
    <dl className="landing-site-stats" aria-label="Zenoxi activity">
      {stats.map(([Icon, label, value], index) => (
        <motion.div
          className="landing-stat-card"
          key={label}
          initial={reduce ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: reduce ? 0 : 0.45, delay: reduce ? 0 : index * 0.08 }}
        >
          <dt><span className="landing-stat-icon" aria-hidden="true"><Icon size={18} /></span>{label}</dt>
          <dd>{Number.isInteger(value) ? <RollingNumber value={value} /> : "—"}</dd>
        </motion.div>
      ))}
    </dl>
  );
}

function SectionWrapper({ id, children, className = "", bg = null }) {
  const reduce = useReducedMotion();

  return (
    <section id={id} className={`landing-section section-${id} ${className}`} aria-labelledby={`${id}-title`}>
      {bg}
      <motion.div
        className="section-content"
        initial={reduce ? false : { opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.7 }}
      >
        {children}
      </motion.div>
    </section>
  );
}

const AI_CHAT_CAPABILITIES = [
  {
    Icon: SearchCheck,
    tag: "Real-Time",
    title: "Live Web Search",
    desc: "Toggle web search anytime to pull fresh facts, docs, and source citations straight into your answer.",
  },
  {
    Icon: Paperclip,
    tag: "Up to 10 MB",
    title: "File & Code Parsing",
    desc: "Upload PDFs, Word docs, CSVs, and source files for grounded Q&A, summaries, and debugging.",
  },
  {
    Icon: MessageSquare,
    tag: "/web Sync",
    title: "One Thread Everywhere",
    desc: "Type /web in Instagram (and soon WhatsApp) to open that exact conversation in Zenoxi Web.",
  },
];

const AI_CHAT_FAQS = [
  {
    question: "Which file types and sizes can I upload in AI Chat?",
    answer:
      "You can upload PDFs, Word documents, CSVs, Markdown, and code files up to 10 MB per file for grounded Q&A and summaries.",
  },
  {
    question: "How does live Web Search keep chatbot answers accurate?",
    answer:
      "When Web Search is enabled, Zenoxi fetches current web results, grounds the LLM response in retrieved snippets, and attaches source badges.",
  },
  {
    question: "How does /web continuity work with Instagram and WhatsApp?",
    answer:
      "Send /web inside your Instagram DM thread to generate a direct link that opens that exact conversation inside Zenoxi Web with full history.",
  },
  {
    question: "Do I need a paid subscription to chat with files or web search?",
    answer:
      "No. Core AI chat, file uploads, and web search are free to start — just sign in from Open App or Try now.",
  },
];

function SearchCapabilityStage({ inView, reduce }) {
  const [phase, setPhase] = useState("done");

  useEffect(() => {
    if (reduce || !inView) {
      setPhase("done");
      return undefined;
    }
    let timeoutId;
    const cycle = () => {
      setPhase("searching");
      timeoutId = setTimeout(() => {
        setPhase("done");
        timeoutId = setTimeout(cycle, 3200);
      }, 1500);
    };
    timeoutId = setTimeout(cycle, 2400);
    return () => clearTimeout(timeoutId);
  }, [inView, reduce]);

  const sites = [
    { id: "react", bg: "#087EA4", label: "R" },
    { id: "mdn", bg: "#18181B", label: "M" },
    { id: "arxiv", bg: "#B31B1B", label: "A" },
    { id: "github", bg: "#24292F", label: "G" },
  ];

  const lines = [
    { text: "Actions & optimistic UI built-in", cite: "docs.react.dev" },
    { text: "Streaming SSR cuts hydration latency", cite: "mdn.io" },
    { text: "Grounded citations attached inline", cite: "arxiv.org" },
  ];

  const isSearching = phase === "searching" && !reduce;

  return (
    <div className="ai-cap-stage is-search" aria-hidden="true">
      <div className="ai-cgpt-pill">
        <span className="ai-cgpt-pill-left">
          <motion.span
            className="ai-cgpt-globe"
            animate={isSearching ? { rotate: 360 } : { rotate: 0 }}
            transition={
              isSearching
                ? { duration: 1.6, repeat: Infinity, ease: "linear" }
                : { duration: 0.4 }
            }
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
          </motion.span>
          <span className={`ai-cgpt-status${isSearching ? " is-shimmer" : ""}`}>
            {isSearching ? "Searching the web…" : "Searched 4 sites"}
          </span>
        </span>

        <span className="ai-cgpt-logo-stack">
          {sites.map((site, idx) => (
            <motion.span
              key={site.id}
              className="ai-cgpt-logo-badge"
              style={{ background: site.bg, zIndex: sites.length - idx }}
              initial={reduce ? false : { opacity: 0, scale: 0.5, x: -8 }}
              animate={
                reduce || inView
                  ? {
                      opacity: 1,
                      scale: isSearching ? [0.92, 1.08, 0.92] : 1,
                      x: 0,
                    }
                  : { opacity: 0, scale: 0.5, x: -8 }
              }
              transition={
                isSearching
                  ? { duration: 0.9, delay: idx * 0.14, repeat: Infinity, ease: "easeInOut" }
                  : { duration: 0.35, delay: idx * 0.07, ease: [0.16, 1, 0.3, 1] }
              }
            >
              {site.id === "react" ? (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#61DAFB" strokeWidth="2">
                  <circle cx="12" cy="12" r="2.2" fill="#61DAFB" />
                  <ellipse cx="12" cy="12" rx="9.5" ry="4" />
                  <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(60 12 12)" />
                  <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(120 12 12)" />
                </svg>
              ) : (
                site.label
              )}
            </motion.span>
          ))}
        </span>
      </div>

      <div className="ai-cgpt-answer">
        {lines.map((row, i) => (
          <motion.div
            key={row.cite}
            className="ai-cgpt-line"
            animate={{
              opacity: isSearching ? 0.38 : 1,
              y: isSearching ? 2 : 0,
            }}
            transition={{ duration: 0.35, delay: i * 0.08 }}
          >
            <span className="ai-cgpt-line-dot" />
            <span className="ai-cgpt-line-text">{row.text}</span>
            <span className="ai-cgpt-cite">{row.cite}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function FilesCapabilityStage({ inView, reduce }) {
  const [fileIdx, setFileIdx] = useState(0);
  const files = [
    { name: "Q4_report.pdf", meta: "2.4 MB · 42 chunks", status: "Indexed" },
    { name: "app.jsx", meta: "48 KB · AST parsed", status: "Ready" },
    { name: "metrics.csv", meta: "1.1 MB · 1,280 rows", status: "Indexed" },
  ];

  useEffect(() => {
    if (reduce || !inView) return undefined;
    const id = setInterval(() => {
      setFileIdx((prev) => (prev + 1) % files.length);
    }, 2600);
    return () => clearInterval(id);
  }, [inView, reduce]);

  const current = files[fileIdx];

  return (
    <div className="ai-cap-stage is-files" aria-hidden="true">
      <div className="ai-cap-file-chips">
        {files.map((file, i) => {
          const isActive = i === fileIdx;
          return (
            <span
              key={file.name}
              className={`ai-cap-file-chip${isActive ? " is-active" : ""}`}
            >
              {isActive && (
                <motion.span
                  layoutId="ai-cap-file-pill"
                  className="ai-cap-file-pill-bg"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className="ai-cap-file-chip-label">{file.name}</span>
            </span>
          );
        })}
      </div>

      <div className="ai-cap-file-card">
        <div className="ai-cap-file-row">
          <FileText size={12} />
          <motion.span
            key={current.meta}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {current.meta}
          </motion.span>
          <span className="ai-cap-file-ok">{current.status} ✓</span>
        </div>

        <div className="ai-cap-chunks">
          {["#01", "#02", "#03"].map((chunkId, i) => (
            <motion.div
              key={`${fileIdx}-${chunkId}`}
              className="ai-cap-chunk-row"
              initial={reduce ? false : { opacity: 0.35, x: -6 }}
              animate={reduce ? { opacity: 1, x: 0 } : { opacity: 1, x: 0 }}
              transition={{ duration: 0.35, delay: i * 0.12 }}
            >
              <span className="ai-cap-chunk-id">{chunkId}</span>
              <span className="ai-cap-chunk-track">
                <motion.span
                  className="ai-cap-chunk-fill"
                  initial={reduce ? { width: "100%" } : { width: "18%" }}
                  animate={{ width: ["30%", "100%", "84%"] }}
                  transition={{
                    duration: 2.1,
                    delay: i * 0.22,
                    repeat: reduce ? 0 : Infinity,
                    ease: "easeInOut",
                  }}
                />
              </span>
            </motion.div>
          ))}
        </div>

        {!reduce && (
          <motion.span
            className="ai-cap-laser"
            animate={{ top: ["12%", "86%", "12%"] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
      </div>
    </div>
  );
}

function SyncCapabilityStage({ inView, reduce }) {
  return (
    <div className="ai-cap-stage is-sync" aria-hidden="true">
      <div className="ai-sync-grid">
        <div className="ai-sync-pane">
          <div className="ai-sync-pane-head">
            <Instagram size={11} />
            <span>IG DM</span>
          </div>
          <div className="ai-sync-bubble">Summarize Q4 PDF</div>
          <motion.span
            className="ai-sync-cmd"
            animate={reduce ? undefined : { scale: [1, 1.06, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            /web
          </motion.span>
        </div>

        <div className="ai-sync-bridge">
          <span className="ai-sync-line">
            {!reduce && inView && (
              <>
                <motion.span
                  className="ai-sync-pulse"
                  animate={{ left: ["-10%", "105%"], opacity: [0, 1, 1, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.span
                  className="ai-sync-pulse"
                  animate={{ left: ["-10%", "105%"], opacity: [0, 1, 1, 0] }}
                  transition={{ duration: 1.6, delay: 0.8, repeat: Infinity, ease: "easeInOut" }}
                />
              </>
            )}
          </span>
          <span className="ai-sync-arrow-pill">Sync</span>
        </div>

        <div className="ai-sync-pane is-web">
          <div className="ai-sync-pane-head">
            <Sparkles size={11} />
            <span>Zenoxi Web</span>
            <motion.span
              className="ai-sync-live-dot"
              animate={reduce ? undefined : { opacity: [0.45, 1, 0.45], scale: [0.85, 1.2, 0.85] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
          <motion.div
            className="ai-sync-bubble is-mirrored"
            animate={reduce ? undefined : { opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          >
            Thread synced · 0.2s
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function CapabilityStage({ type, inView, reduce }) {
  if (type === "search") {
    return <SearchCapabilityStage inView={inView} reduce={reduce} />;
  }
  if (type === "files") {
    return <FilesCapabilityStage inView={inView} reduce={reduce} />;
  }
  return <SyncCapabilityStage inView={inView} reduce={reduce} />;
}

function ChatCapabilitiesSection() {
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.18 });
  const reduce = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const lineScale = useTransform(scrollYProgress, [0.08, 0.55], [0, 1]);
  const ribbonY = useTransform(scrollYProgress, [0, 0.32], [28, 0]);
  const stageTypes = ["search", "files", "sync"];

  useEffect(() => {
    if (!inView || revealed) return undefined;
    const t = setTimeout(() => setRevealed(true), 800);
    return () => clearTimeout(t);
  }, [inView, revealed]);

  return (
    <section ref={sectionRef} className="ai-cap-section" aria-labelledby="ai-cap-title">
      <div className="ai-cap-inner">
        <div className="ai-cap-head">
          <MaskedLinesReveal
            as="div"
            className="new-hero-eyebrow"
            delay={0.05}
            lines={["CHATBOT CAPABILITIES"]}
          />
          <LuminousType
            as="h2"
            id="ai-cap-title"
            trigger="scroll"
            delay={0.12}
            className="ai-cap-title"
            lines={["Built for real answers, not filler."]}
          />
        </div>

        <div className="ai-cap-progress-track" aria-hidden="true">
          <motion.span
            className="ai-cap-progress-fill"
            style={reduce ? { scaleX: 1 } : { scaleX: lineScale }}
          />
        </div>

        <motion.div
          className="ai-frc-root"
          style={reduce ? undefined : { y: ribbonY }}
          initial={reduce ? false : { opacity: 0, scale: 0.97 }}
          animate={reduce || inView ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="ai-frc-grainient-frame" aria-hidden="true">
            <Grainient
              colors={["#0c0908", "#240c05", "#9a3412", "#f97316", "#fdba74"]}
              type="linear"
              angle={42}
              bands={1}
              speed={0.6}
              flow={0.6}
              scale={1.05}
              softness={1.15}
              silk={0.35}
              grainAmount={0.11}
              grainSize={1.25}
              grainAnimated={!reduce}
              interactive={!reduce}
              stir={0.8}
              clickSwirl={false}
              intro={false}
            />
          </div>

          <div className="ai-frc-strip" role="tablist" aria-label="Chatbot capabilities">
            {AI_CHAT_CAPABILITIES.map(({ Icon, tag, title, desc }, idx) => {
              const active = activeIdx === idx;
              const num = String(idx + 1).padStart(2, "0");
              const cardDelay = revealed ? 0 : 0.08 + idx * 0.13;
              return (
                <motion.article
                  key={title}
                  className="ai-frc-card"
                  data-active={active}
                  role="tab"
                  aria-selected={active}
                  tabIndex={0}
                  onClick={() => setActiveIdx(idx)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveIdx(idx);
                    }
                  }}
                  initial={reduce ? false : { opacity: 0, y: 42, scale: 0.94, flexGrow: active ? 2.65 : 1 }}
                  animate={
                    reduce || inView
                      ? { opacity: 1, y: 0, scale: 1, flexGrow: active ? 2.65 : 1 }
                      : { opacity: 0, y: 42, scale: 0.94, flexGrow: active ? 2.65 : 1 }
                  }
                  transition={
                    reduce
                      ? { duration: 0 }
                      : {
                          flexGrow: { duration: 0.6, ease: [0.2, 0.75, 0.2, 1], delay: 0 },
                          opacity: { duration: 0.55, delay: cardDelay, ease: [0.16, 1, 0.3, 1] },
                          y: { duration: 0.68, delay: cardDelay, ease: [0.16, 1, 0.3, 1] },
                          scale: { duration: 0.68, delay: cardDelay, ease: [0.16, 1, 0.3, 1] },
                        }
                  }
                >
                  <div className="ai-frc-top">
                    <span className="ai-frc-index">
                      <span className="ai-frc-index-icon" aria-hidden="true">
                        <Icon size={14} />
                      </span>
                      {num} / {tag.replace(/^\//, "").toUpperCase()}
                    </span>
                    <span className="ai-frc-icon" aria-hidden="true">
                      <ArrowRight size={15} />
                    </span>
                  </div>

                  <div className="ai-frc-stage-wrap" aria-hidden={!active}>
                    <CapabilityStage
                      type={stageTypes[idx]}
                      inView={inView && active}
                      reduce={Boolean(reduce)}
                    />
                  </div>

                  <div className="ai-frc-bottom">
                    <h3 className="ai-frc-title">{title}</h3>
                    <div className="ai-frc-detail">
                      <p className="ai-frc-description">{desc}</p>
                      <a
                        href="#ai-chat-demo"
                        className="ai-frc-action"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Try in chat <ArrowRight size={14} />
                      </a>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

const SUPPORTED_INPUTS = [
  { Icon: FileText, label: "PDF", detail: "10 MB max" },
  { Icon: Paperclip, label: "DOCX", detail: "Word & Docs" },
  { Icon: Target, label: "CSV", detail: "Tables & Data" },
  { Icon: Code2, label: "Code", detail: "JSX · PY · TS" },
  { Icon: Mic, label: "Voice", detail: "Live Audio" },
  { Icon: SearchCheck, label: "Web", detail: "Live Citations" },
];

const SUPPORTED_SPEED_METRICS = [
  { label: "10 MB", detail: "Max File Upload" },
  { label: "0.2s", detail: "/web Thread Sync" },
  { label: "Live", detail: "Cited Web Answers" },
  { label: "AST", detail: "Code & Diff Parsing" },
  { label: "Free", detail: "Instant Access" },
  { label: "24/7", detail: "IG & Web Continuity" },
];

function SupportedInputsStrip() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const laneParallax = useTransform(scrollYProgress, [0, 1], [32, -32]);
  const reverseParallax = useTransform(scrollYProgress, [0, 1], [-24, 24]);

  return (
    <section ref={ref} className="ai-inputs-section" aria-label="Supported inputs and speed">
      <div className="ai-inputs-inner">
        <div className="ai-inputs-head">
          <MaskedLinesReveal
            as="div"
            className="new-hero-eyebrow"
            delay={0.04}
            lines={["SUPPORTED INPUTS & SPEED"]}
          />
          <LuminousType
            as="p"
            trigger="scroll"
            luminous={false}
            delay={0.1}
            className="ai-inputs-sub"
            lines={["Drop files up to 10 MB, speak, or pull live web sources in one thread."]}
          />
        </div>

        <motion.div
          className={`ai-inputs-marquee${reduce ? " is-reduced" : ""}`}
          style={reduce ? undefined : { x: laneParallax }}
          initial={reduce ? false : { opacity: 0, y: 28, scale: 0.96 }}
          animate={reduce || inView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 28, scale: 0.96 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="ai-inputs-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="ai-inputs-group" aria-hidden={dup === 1}>
                {SUPPORTED_INPUTS.map(({ Icon, label, detail }, idx) => (
                  <motion.div
                    key={`${dup}-${label}`}
                    className="ai-input-pill"
                    initial={reduce || dup === 1 ? false : { opacity: 0, y: 16, scale: 0.92 }}
                    animate={
                      reduce || inView
                        ? { opacity: 1, y: 0, scale: 1 }
                        : { opacity: 0, y: 16, scale: 0.92 }
                    }
                    transition={{
                      duration: 0.48,
                      delay: dup === 0 ? 0.08 + idx * 0.055 : 0,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    <motion.span
                      className="ai-input-pill-icon"
                      aria-hidden="true"
                      animate={reduce ? undefined : { scale: [1, 1.12, 1] }}
                      transition={{
                        duration: 2.2,
                        delay: idx * 0.28,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    >
                      <Icon size={14} />
                    </motion.span>
                    <span className="ai-input-pill-label">{label}</span>
                    <span className="ai-input-pill-detail">{detail}</span>
                  </motion.div>
                ))}
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className={`ai-inputs-marquee is-reverse${reduce ? " is-reduced" : ""}`}
          style={reduce ? undefined : { x: reverseParallax }}
          initial={reduce ? false : { opacity: 0, y: 22 }}
          animate={reduce || inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 }}
          transition={{ duration: 0.72, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="ai-inputs-track is-reverse">
            {[0, 1].map((dup) => (
              <div key={dup} className="ai-inputs-group" aria-hidden={dup === 1}>
                {SUPPORTED_SPEED_METRICS.map(({ label, detail }) => (
                  <div key={`${dup}-${label}`} className="ai-input-pill is-metric">
                    <span className="ai-input-metric-dot" aria-hidden="true" />
                    <span className="ai-input-pill-label">{label}</span>
                    <span className="ai-input-pill-detail">{detail}</span>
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

function ChatSection({ standalone = false, onSignIn, ready = true }) {
  const Heading = standalone ? "h1" : "h2";
  const reduce = useReducedMotion();
  const canAnimate = reduce || ready;
  if (standalone) {
    return (
      <SectionWrapper
        id="chat"
        bg={<BlinkingSquares direction="top" />}
      >
        <div className="ai-chat-hero-stack">
          <div className="ai-chat-hero-head">
            {canAnimate && (
              <MaskedLinesReveal
                as="div"
                className="new-hero-eyebrow"
                delay={0.08}
                lines={["ZENOXI AI CHAT"]}
              />
            )}
            {canAnimate && (
              <LuminousType
                as="h1"
                id="chat-title"
                className="new-hero-headline ai-chat-hero-title"
                delay={0.18}
                stagger={0.12}
                lines={[
                  "Think faster with an LLM",
                  "built for live web search,",
                  "files, and one continuous thread.",
                ]}
              />
            )}
            <motion.div
              className="ai-chat-hero-cta"
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={canAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              transition={{
                duration: reduce ? 0 : 0.55,
                delay: reduce ? 0 : 0.46,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <div className="ai-chat-try-slot">
                <div className="ai-try-orb-buddy" aria-hidden="true">
                  <div className="ai-try-orb-body">
                    <AuraOrb size={32} />
                    <span className="hero-orb-eyes">
                      <span className="hero-orb-eye" />
                      <span className="hero-orb-eye" />
                    </span>
                  </div>
                  <span className="ai-try-orb-hand is-top" />
                  <span className="ai-try-orb-hand is-bottom" />
                </div>
                <button type="button" className="ai-chat-try-btn" onClick={onSignIn}>
                  <span>Try now</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </motion.div>
          </div>
          <motion.div
            className="ai-mac-motion"
            style={{ width: "100%", willChange: "transform, opacity" }}
            initial={reduce ? false : { opacity: 0, y: 44 }}
            animate={canAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: 44 }}
            transition={{
              duration: reduce ? 0 : 0.85,
              delay: reduce ? 0 : 0.62,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <ChatMacWindow onSignIn={onSignIn} />
          </motion.div>
        </div>
      </SectionWrapper>
    );
  }
  return (
    <SectionWrapper id="chat">
      <div className="section-grid">
        <div className="section-text">
          <span className="section-kicker"><Sparkles size={14} /> AI Chat</span>
          <Heading id="chat-title" className="section-title">Chat that thinks with you</Heading>
          <p className="section-desc">
            Zenoxi chat streams answers, searches the web when you ask, and reads files you attach.
            Continue Instagram conversations in Zenoxi with <code>/web</code>. WhatsApp chat is coming soon.
          </p>
          <ul className="feature-list">
            <li><CheckCircle2 size={18} /> Streaming responses with live thinking indicator</li>
            <li><CheckCircle2 size={18} /> Web search toggle for live answers</li>
            <li><CheckCircle2 size={18} /> Upload PDFs, Word docs, code, CSVs — up to 10 MB</li>
            <li><CheckCircle2 size={18} /><span>Send <code>/web</code> in Instagram to continue the conversation in Zenoxi.</span></li>
            <li><CheckCircle2 size={18} /> Light & dark themes, keyboard shortcuts, reduced motion</li>
          </ul>
        </div>
        <div className="section-visual">
          <div className="chat-preview" role="img" aria-label="Zenoxi chat interface preview">
            <div className="chat-preview-header">
              <div className="preview-title"><ZenoxiWordmark /></div>
            </div>
            <div className="chat-preview-messages">
              <div className="preview-msg user">
                <div className="msg-bubble">Can you help me understand this React concept?</div>
              </div>
              <div className="preview-msg assistant">
                <div className="msg-avatar"><Orb3D size={24} state="thinking" /></div>
                <div className="msg-bubble">Sure. Share the part you’re working on, and I’ll walk through it with you.</div>
              </div>
              <div className="preview-msg user">
                <div className="msg-bubble">Can I continue this chat on Instagram?</div>
              </div>
              <div className="preview-msg assistant">
                <div className="msg-avatar"><Orb3D size={24} state="streaming" /></div>
                <div className="msg-bubble">Send <code>/web</code> in Instagram to continue that conversation in the Zenoxi app.</div>
              </div>
            </div>
            <div className="chat-preview-composer">
              <div className="composer-dots"><span /><span /><span /></div>
            </div>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

const WA_HERO_HEADLINES = [
  ["What if visitors could", "just ask your website?"],
  ["Give visitors answers without", "making them dig through menus."],
  ["AI that answers from your", "website, not generic guesses."],
  ["Help visitors find the right", "page, product, or service."],
  ["Be there for the questions", "that come in after hours."],
];

function AgentsHero() {
  const reduce = useReducedMotion();
  const [headlineIdx, setHeadlineIdx] = useState(0);
  const [isDark, setIsDark] = useState(
    () => typeof document !== "undefined" && document.documentElement.dataset.theme === "dark"
  );

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.dataset.theme === "dark");
    window.addEventListener("zenoxi:theme-change", sync);
    return () => window.removeEventListener("zenoxi:theme-change", sync);
  }, []);

  useEffect(() => {
    if (reduce) return undefined;
    const timer = window.setInterval(() => {
      setHeadlineIdx((prev) => (prev + 1) % WA_HERO_HEADLINES.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [reduce]);

  return (
    <section className="wa-hero" aria-labelledby="wa-hero-title">
      <PerspectiveGrid
        className="wa-hero-grid"
        color="#ff6a2b"
        bottomFade={isDark ? "#0a0a0c" : "#ffffff"}
        speed={0.5}
        gridScale={1.15}
        lineThickness={1}
        opacity={isDark ? 0.62 : 0.42}
        fadeSmoothness={1.15}
        gridLength={11}
        curve={1.1}
      >
        <div className="wa-hero-inner">
          <MaskedLinesReveal
            as="div"
            className="new-hero-eyebrow"
            delay={0.04}
            lines={["ZENOXI WEBSITE AI CHATBOT"]}
          />
          <div className="wa-hero-headline-slot">
            <AnimatePresence mode="wait">
              <motion.div
                key={headlineIdx}
                initial={reduce ? false : { opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={reduce ? undefined : { opacity: 0, y: -10, transition: { duration: 0.24, ease: [0.4, 0, 1, 1] } }}
              >
                <LuminousType
                  as="h1"
                  id="wa-hero-title"
                  delay={0.05}
                  stagger={0.09}
                  className="rh51-headline wa-hero-title"
                  lines={WA_HERO_HEADLINES[headlineIdx]}
                />
              </motion.div>
            </AnimatePresence>
          </div>
          <motion.p
            className="rh51-blurb wa-hero-blurb"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            Tell Zenoxi about your business in a quick chat. It builds an assistant that answers visitors from your knowledge and collects inquiries — with one line of embed code.
          </motion.p>
          <motion.div
            className="rh51-cta-row wa-hero-ctas"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.42, ease: [0.16, 1, 0.3, 1] }}
          >
            <a href="/agents?app=true" className="rh51-pill-btn">
              Open Agent Studio
            </a>
            <a href="#wa-workflow" className="rh51-link-btn">
              <span>See How It Works</span>
              <ArrowRight size={15} />
            </a>
          </motion.div>
        </div>
      </PerspectiveGrid>
      <div className="wa-hero-window-wrap">
        <WebsiteAgentLiveDemo embedded />
      </div>
    </section>
  );
}

function AgentsSection({ standalone = false }) {
  const Heading = "h2";
  if (standalone) {
    return <AgentsHero />;
  }
  return (
    <SectionWrapper id="agents">
      <div className="section-grid reverse">
        <div className="section-text">
          <span className="section-kicker"><Bot size={14} /> Website AI Chatbots</span>
          <Heading id="agents-title" className="section-title">An AI assistant for your website</Heading>
          <p className="section-desc">
            Tell Zenoxi about your business in a quick chat. It builds an assistant that answers visitors from your knowledge and collects inquiries — then you add it to your site with one line of code.
          </p>
          <ul className="feature-list">
            <li><CheckCircle2 size={18} /> Interview flow builds your business profile automatically</li>
            <li><CheckCircle2 size={18} /> Add website pages, documents, FAQs, and notes as knowledge</li>
            <li><CheckCircle2 size={18} /> Customizable widget: colors, avatar, language, position</li>
            <li><CheckCircle2 size={18} /> Lead capture forms with email notifications</li>
            <li><CheckCircle2 size={18} /> Add the widget to your site with a short embed snippet</li>
          </ul>
        </div>
        <div className="section-visual">
          <div className="agent-preview" role="group" aria-label="Example website AI chatbot widget">
            <div className="agent-widget-preview">
              <div className="widget-header">
                <div className="widget-avatar"><Orb3D size={36} state="idle" /></div>
                <div className="widget-info">
                  <strong>Acme Assistant</strong>
                  <span>Website assistant</span>
                </div>
              </div>
              <div className="widget-messages">
                <div className="wmsg bot">Hi, I'm Zenoxi, your Acme assistant. How can I help?</div>
                <div className="wmsg user">What are your pricing plans?</div>
                <div className="wmsg bot">I can help visitors find information from the business’s website and knowledge sources.</div>
              </div>
              <div className="widget-suggestions">
                <button type="button">Product details</button>
                <button type="button">Common questions</button>
              </div>
              <div className="widget-composer">
                <input type="text" placeholder="Ask me anything…" readOnly />
              </div>
            </div>
            <div className="agent-embed-code">
              <span className="embed-label">Embed code</span>
              <code>{'<script src="https://zenoxi.vercel.app/widget.js" data-agent="YOUR_AGENT_ID" async></script>'}</code>
            </div>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

function InstagramSection({ standalone = false }) {
  const Heading = standalone ? "h1" : "h2";
  return (
    <SectionWrapper id="instagram">
      <div className="section-grid">
        <div className="section-text">
          <span className="section-kicker"><Instagram size={14} /> Instagram Integration</span>
          <Heading id="instagram-title" className="section-title">Continue Instagram chats in Zenoxi</Heading>
          <p className="section-desc">
            Chat with Zenoxi in Instagram DMs. When you need the full workspace — files, web search, history — send <code>/web</code> and get a private link that opens the same conversation here.
          </p>
          <div className="insta-flow">
            <div className="flow-step">
              <span className="step-num">1</span>
              <div>
                <strong>Chat in Instagram</strong>
                <p>Message Zenoxi on Instagram like any contact.</p>
              </div>
            </div>
            <div className="flow-step">
              <span className="step-num">2</span>
              <div>
                <strong>Send <code>/web</code></strong>
                <p>Zenoxi replies with a one-time secure link.</p>
              </div>
            </div>
            <div className="flow-step">
              <span className="step-num">3</span>
              <div>
                <strong>Open in Zenoxi</strong>
                <p>Same conversation, full tools: files, search, history.</p>
              </div>
            </div>
          </div>
        </div>
        <div className="section-visual">
          <div className="insta-preview" role="img" aria-label="Instagram to Zenoxi handoff preview">
            <div className="phone-mockup" aria-label="iPhone 18 Pro Max Instagram DM preview">
              <div className="phone-screen">
                <div className="iphone-top">
                  <div className="iphone-status"><span>9:41</span><span className="iphone-status-icons"><Signal size={12} /><Wifi size={13} /><BatteryFull size={16} /></span></div>
                  <div className="phone-dynamic-island"><span /><i /></div>
                </div>
                <div className="ig-header">
                  <ChevronLeft size={23} />
                  <span className="ig-header-avatar"><Orb3D size={32} state="idle" /></span>
                  <span className="ig-header-name"><strong>zenoxi.ai</strong><small><ZenoxiWordmark /></small></span>
                  <Phone size={19} /><Video size={20} /><MoreHorizontal size={20} />
                </div>
                <div className="ig-chat">
                  <div className="ig-chat-date">Today 9:41 AM</div>
                  <div className="ig-msg user"><div className="ig-bubble">Can you help tailor my resume for a job?</div></div>
                  <div className="ig-msg bot"><div className="ig-avatar"><Orb3D size={23} state="idle" /></div><div className="ig-bubble">Yes. Send /web to open this chat in Zenoxi, where you can upload your resume.</div></div>
                  <div className="ig-msg user"><div className="ig-bubble ig-command">/web</div></div>
                  <div className="ig-msg bot special"><div className="ig-avatar"><Orb3D size={23} state="idle" /></div><div className="ig-bubble ig-link-card"><span>zenoxi.vercel.app</span><strong>Continue in Zenoxi <ArrowRight size={13} /></strong></div></div>
                </div>
                <div className="ig-composer"><Plus size={19} /><div className="ig-compose-field"><span>Message...</span><Mic size={17} /><ImageIcon size={17} /><Heart size={17} /></div></div>
                <div className="iphone-home-indicator" aria-hidden="true"><span /></div>
              </div>
            </div>
            <div className="handoff-app-preview">
              <div className="handoff-app-screen">
                <div className="handoff-window-controls" aria-hidden="true"><span /><span /><span /></div>
                <div className="handoff-app-header">
                  <ZenoxiWordmark />
                  <span className="handoff-app-source"><Instagram size={12} /> Via Instagram</span>
                </div>
                <div className="handoff-app-messages">
                  <div className="handoff-app-user">Can you help tailor my resume for a job?</div>
                  <div className="handoff-app-reply">Upload your resume here and we’ll pick up from where we left off.</div>
                </div>
                <div className="handoff-app-composer"><Paperclip size={14} /><span>Message Zenoxi</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

function WhatsAppSection({ standalone = false }) {
  const Heading = standalone ? "h1" : "h2";
  return (
    <SectionWrapper id="whatsapp">
      <div className="section-grid">
        <div className="section-text">
          <span className="section-kicker"><MessageCircle size={14} /> WhatsApp</span>
          <Heading id="whatsapp-title" className="section-title">Pick up the same chat, right where you are</Heading>
          <p className="section-desc">
            WhatsApp chat is on the way. We’re preparing another place to keep your conversations with Zenoxi moving.
          </p>
          <p className="whatsapp-coming-note"><span className="coming-indicator" /> Coming soon</p>
        </div>
        <div className="section-visual">
          <div className="wa-preview" role="img" aria-label="Illustration of a Zenoxi WhatsApp conversation continuing in the app">
            <div className="wa-topbar"><span className="wa-back">‹</span><span><strong><ZenoxiWordmark /></strong><small>AI assistant</small></span><MessageCircle size={19} /></div>
            <div className="wa-chat">
              <div className="wa-date">Today</div>
              <div className="wa-message wa-in">Can we keep this conversation going?</div>
              <div className="wa-message wa-out">WhatsApp chat is coming soon to Zenoxi.</div>
              <div className="wa-time">A new way to chat with Zenoxi</div>
            </div>
            <div className="wa-composer"><span>Message</span><span className="wa-send">➤</span></div>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

function ResumeScorePreview() {
  const report = useRef(null);
  const inView = useInView(report, { once: true, amount: 0.35 });
  const reduce = useReducedMotion();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    const animation = animate(0, 1, { duration: 1.15, ease: "easeOut", onUpdate: setProgress });
    return () => animation.stop();
  }, [inView, reduce]);

  const portion = reduce ? 1 : progress;
  const overall = Math.round(72 * portion);

  return (
    <div ref={report} className="resume-score-preview" aria-label="Example scores: ATS match 72 out of 100, keywords 67%, format 85%" role="img">
      <div className="resume-score-row">
        <div className="score-ring-preview">
          <svg viewBox="0 0 120 120" className="score-svg" aria-hidden="true">
            <circle className="score-track" cx="60" cy="60" r="50" />
            <circle className="score-value" cx="60" cy="60" r="50" pathLength="100" strokeDasharray={`${72 * portion} 100`} opacity={portion > 0 ? 1 : 0} />
          </svg>
          <div className="score-center"><strong>{overall}</strong><span>of 100</span></div>
        </div>
        <strong>ATS match</strong>
      </div>
      <div className="score-breakdown">
        {[["Keywords", 67], ["Format", 85]].map(([label, score]) => (
          <div className="score-metric" key={label}>
            <div className="score-bar"><span>{label}</span><strong>{Math.round(score * portion)}%</strong></div>
            <div className="score-meter" aria-hidden="true"><span style={{ width: `${score * portion}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResumeSection({ standalone = false }) {
  const Heading = "h2";
  if (standalone) {
    return <ResumeHero51 />;
  }
  return (
    <SectionWrapper id="resume">
      <div className="section-grid reverse">
        <div className="section-text">
          <span className="section-kicker"><Briefcase size={14} /> Resume Tools</span>
          <Heading id="resume-title" className="section-title">ATS match analysis & tailored resumes</Heading>
          <p className="section-desc">
            Upload your resume and paste a job description. Zenoxi scores keyword coverage, checks formatting against common ATS rules, and rewrites your resume to match the role — without inventing experience you don't have.
          </p>
          <ul className="feature-list resume-benefits">
            {[
              ["Analyze match", "Review keyword alignment and seven resume formatting checks."],
              ["Tailor with a job description", "Focus a resume draft on the role using your experience."],
              ["Tailor without one", "Create a general resume draft without a job post."],
              ["Export your draft", "Download a one-page PDF or Word document."],
              ["Remove your files", "Clear the uploaded resume and generated draft when finished."],
            ].map(([title, detail], index) => <motion.li
              key={title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
            ><CheckCircle2 size={18} /><span><strong>{title}</strong><span>{detail}</span></span></motion.li>)}
          </ul>
          <p className="section-disclaimer">
            <ShieldCheck size={14} /> ATS match scores are estimates to help you review alignment. Employers use different screening systems and criteria.
          </p>
        </div>
        <div className="section-visual">
          <div className="resume-preview" role="group" aria-labelledby="resume-preview-title">
            <header className="resume-preview-header">
              <span className="resume-preview-icon"><FileText size={18} /></span>
              <strong id="resume-preview-title">Resume review</strong>
              <span className="resume-preview-example">Example</span>
            </header>
            <div className="resume-preview-grid">
              <div className="resume-preview-report">
                <ResumeScorePreview />
                <div className="resume-keywords">
                  <div>
                    <span className="kw-title">Matched</span>
                    <div className="kw-chips">
                      {SAMPLE_RESUME_MATCH.matched.map((skill) => <span className="kw-chip hit" key={skill}>{skill}</span>)}
                    </div>
                  </div>
                  <div>
                    <span className="kw-title">To review</span>
                    <div className="kw-chips">
                      {SAMPLE_RESUME_MATCH.missing.map((skill) => <span className="kw-chip miss" key={skill}>{skill}</span>)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="resume-preview-document">
                <span className="resume-preview-format">A4 PDF</span>
                <SampleResume className="resume-paper-mini" />
              </div>
            </div>
            <div className="resume-preview-footer">
              <span><Download size={15} /> PDF and Word export</span>
              <a href="/resume?app=true" className="btn btn-ghost">Open Resume Tools <ArrowRight size={15} /></a>
            </div>
          </div>
        </div>
      </div>
    </SectionWrapper>
  );
}

function HowItWorks({ standalone = false }) {
  const steps = [
    { num: "01", title: "Create an account", desc: "Sign in with an email code or Google." },
    { num: "02", title: "Pick a tool", desc: "Chat, build a website AI chatbot, or tailor a resume." },
    { num: "03", title: "Get results", desc: "Streaming answers, tailored PDF, live widget code." },
    { num: "04", title: "Take it anywhere", desc: "Continue Instagram chats in Zenoxi. WhatsApp chat is coming soon." },
  ];

  return (
    <SectionWrapper id="how" className={`how-section${standalone ? " standalone-how" : ""}`}>
      <div className="section-header">
        <span className="section-kicker"><Target size={14} /> How It Works</span>
        {standalone ? <h1 id="how-title" className="section-title">Four steps to working smarter</h1> : <h2 id="how-title" className="section-title">Four steps to working smarter</h2>}
      </div>
      <div className="steps-grid">
        {steps.map((step, i) => (
          <motion.article
            key={step.num}
            className="step-card"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, delay: 0.1 + i * 0.1 }}
          >
            <span className="step-number">{step.num}</span>
            <h3>{step.title}</h3>
            <p>{step.desc}</p>
          </motion.article>
        ))}
      </div>
    </SectionWrapper>
  );
}

function FAQSection({ standalone = false }) {
  const [openQuestion, setOpenQuestion] = useState(null);
  const faqId = useId();
  const questions = [
    { question: "What can I do with Zenoxi?", answer: "Use AI chat, analyze and tailor resumes, build a website assistant, and continue Instagram conversations in the Zenoxi app with /web." },
    { question: "Does a resume match score guarantee an interview?", answer: "No. The score is an estimate to help you review how a resume aligns with a job description. Employers use different screening systems and hiring criteria." },
    { question: "Can I tailor a resume without a job description?", answer: "Yes. You can create a general resume draft, or provide a job description for a role-focused draft." },
    { question: "How does the website assistant answer visitors?", answer: "It uses the website and business information configured for that agent to respond to visitor questions. You can also add supporting knowledge sources in the agent setup." },
    { question: "What does /web do in Instagram?", answer: "Send /web in your Instagram conversation to get a link that continues that conversation in the Zenoxi app." },
  ];

  return (
    <SectionWrapper id="faq" className={`faq-section${standalone ? " standalone-faq" : ""}`}>
      <div className="faq-layout">
        <div className="faq-heading">
          <span className="section-kicker"><MessageSquare size={14} /> Common questions</span>
          {standalone ? <h1 id="faq-title" className="section-title">Frequently asked questions</h1> : <h2 id="faq-title" className="section-title">A few things to know.</h2>}
          <p className="section-desc">Quick answers about Zenoxi’s tools and how they work.</p>
        </div>
        <div className="faq-list">
          {questions.map(({ question, answer }, index) => {
            const isOpen = openQuestion === index;
            const answerId = `${faqId}-answer-${index}`;
            return (
              <div className="faq-item" key={question}>
                <h3 className="faq-question">
                  <button type="button" aria-expanded={isOpen} aria-controls={answerId} onClick={() => setOpenQuestion(isOpen ? null : index)}>
                    {question}<span aria-hidden="true">+</span>
                  </button>
                </h3>
                <div id={answerId} className="faq-answer" data-open={isOpen} aria-hidden={!isOpen}>
                  <div className="faq-answer-inner"><p>{answer}</p></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SectionWrapper>
  );
}

const CTA_COPY_BY_PAGE = {
  resume: {
    eyebrow: "GUIDED RESUME STUDIO",
    title: "Ready to land more interviews?",
    desc: "Upload your draft or build from scratch with LLM-tailored bullets, ATS match scoring, and 5 A4 templates.",
    primaryLabel: "Open Resume Studio",
    primaryHref: "/resume?app=true",
    secondaryLabel: "Sign in to save",
  },
  agents: {
    eyebrow: "ZENOXI AGENT STUDIO",
    title: "Ready to put an AI agent on your site?",
    desc: "Train an assistant on your pages and FAQs, customize the widget, and go live with one line of code.",
    primaryLabel: "Open Agent Studio",
    primaryHref: "/agents?app=true",
    secondaryLabel: "Sign in to save",
  },
  messaging: {
    eyebrow: "MESSAGING CONTINUITY",
    title: "Ready to pick up your DM in Zenoxi?",
    desc: "Start on Instagram — and soon WhatsApp — then send /web anytime to continue in the full workspace.",
    primaryLabel: "Open Zenoxi",
    primaryHref: null,
    secondaryLabel: "Sign in",
  },
  default: {
    eyebrow: "START WITH ZENOXI",
    title: "Ready to think clearer?",
    desc: "Explore AI chat, resume tools, Instagram chat continuity, and website AI chatbots in one place.",
    primaryLabel: "Get started",
    primaryHref: null,
    secondaryLabel: "Sign in",
  },
};

function FinalCTA({ onSignIn, pageComponent }) {
  const copy = CTA_COPY_BY_PAGE[pageComponent] || CTA_COPY_BY_PAGE.default;
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center"],
  });
  const panelY = useTransform(scrollYProgress, [0, 1], [32, 0]);
  const panelScale = useTransform(scrollYProgress, [0, 1], [0.965, 1]);

  return (
    <section ref={ref} id="cta" className="cta13-section" aria-labelledby="cta13-title">
      <motion.div
        className="cta13-panel"
        style={reduce ? undefined : { y: panelY, scale: panelScale }}
        initial={reduce ? false : { opacity: 0, y: 28 }}
        animate={reduce || inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
        transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
      >
        {pageComponent === "chat" ? (
          <ConcentricTides className="cta13-tides" />
        ) : pageComponent === "resume" ? (
          <TerminalRain className="cta13-tides" />
        ) : pageComponent === "agents" ? (
          <SpiralFunnel className="cta13-tides" />
        ) : pageComponent === "messaging" ? (
          <DottedWaves className="cta13-tides" />
        ) : (
          <HorizonBloom className="cta13-tides" />
        )}
        <div className="cta13-halftone" aria-hidden="true" />

        <div className="cta13-content">
          <motion.div
            className="cta13-orb"
            initial={reduce ? false : { opacity: 0, scale: 0.72 }}
            animate={
              reduce
                ? { opacity: 1, scale: 1 }
                : inView
                  ? { opacity: 1, scale: 1, y: [0, -6, 0] }
                  : { opacity: 0, scale: 0.72 }
            }
            transition={
              reduce
                ? { duration: 0 }
                : {
                    opacity: { duration: 0.5 },
                    scale: { type: "spring", stiffness: 130, damping: 14 },
                    y: { duration: 3.8, repeat: Infinity, ease: "easeInOut" },
                  }
            }
          >
            <Orb3D size={84} state="idle" track />
          </motion.div>

          <MaskedLinesReveal
            as="span"
            className="new-hero-eyebrow cta13-eyebrow"
            delay={0.05}
            lines={[copy.eyebrow]}
          />

          <LuminousType
            as="h2"
            id="cta13-title"
            trigger="scroll"
            luminous={false}
            delay={0.12}
            className="cta13-title"
            lines={[copy.title]}
          />

          <motion.p
            className="cta13-desc"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={reduce || inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.6, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {copy.desc}
          </motion.p>

          <motion.div
            className="cta13-actions"
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.96 }}
            animate={reduce || inView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.62, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            {copy.primaryHref ? (
              <a href={copy.primaryHref} className="cta13-btn-primary">
                <span className="cta13-btn-sheen" aria-hidden="true" />
                <span>{copy.primaryLabel}</span>
                <span className="cta13-btn-arrow" aria-hidden="true">
                  <ArrowRight size={14} />
                </span>
              </a>
            ) : (
              <button type="button" className="cta13-btn-primary" onClick={onSignIn}>
                <span className="cta13-btn-sheen" aria-hidden="true" />
                <span>{copy.primaryLabel}</span>
                <span className="cta13-btn-arrow" aria-hidden="true">
                  <ArrowRight size={14} />
                </span>
              </button>
            )}
            <button type="button" className="cta13-btn-secondary" onClick={onSignIn}>
              <span>{copy.secondaryLabel}</span>
              <ArrowRight size={15} className="cta13-sec-arrow" />
            </button>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}

const FOOTER_MASK_EASE = [0.22, 1, 0.36, 1];

const FOOTER_COLUMNS = [
  {
    heading: "Product",
    links: [
      { label: "AI Chat", href: "/ai-chat" },
      { label: "Website AI Chatbots", href: "/website-agent" },
      { label: "Instagram & WhatsApp", href: "/messaging" },
      { label: "Resume Tools", href: "/resume-tools" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
      { label: "Data Deletion", href: "/data-deletion" },
      { label: "Sitemap", href: "/sitemap" },
    ],
  },
  {
    heading: "Connect",
    links: [
      { label: "Email", href: "mailto:vadlaanilchary225@gmail.com", Icon: Mail },
      {
        label: "GitHub",
        href: "https://github.com/anilchary225/chat-bot-ai",
        Icon: Code2,
        external: true,
      },
    ],
  },
];

function FooterReveal({ inView, reduce, delay = 0, children }) {
  return (
    <span style={{ display: "block", overflow: "hidden" }}>
      <motion.span
        style={{ display: "block", willChange: "transform, opacity" }}
        initial={reduce ? false : { y: "115%", opacity: 0 }}
        animate={reduce || inView ? { y: "0%", opacity: 1 } : { y: "115%", opacity: 0 }}
        transition={{ duration: reduce ? 0 : 0.62, delay: reduce ? 0 : delay, ease: FOOTER_MASK_EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

function Footer() {
  const footerRef = useRef(null);
  const inView = useInView(footerRef, { once: true, amount: 0.12 });
  const reduce = useReducedMotion();
  const activeElRef = useRef(null);

  useEffect(() => {
    if (reduce) return;
    let rafId = 0;

    const tick = (time) => {
      const el = activeElRef.current;
      if (el) {
        const x = 50 + Math.sin(time * 0.0028) * 44;
        const y = 50 + Math.cos(time * 0.0021) * 30;
        el.style.setProperty("--lx", `${x.toFixed(2)}%`);
        el.style.setProperty("--ly", `${y.toFixed(2)}%`);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reduce]);

  const handleLinkPointerOver = (e) => {
    const link = e.target.closest("a");
    if (link) activeElRef.current = link;
  };

  const handleNavPointerLeave = () => {
    activeElRef.current = null;
  };

  return (
    <footer ref={footerRef} className="landing-footer footer-modern" role="contentinfo">
      <div className="footer-modern-inner">
        <div className="footer-modern-top">
          <div className="footer-modern-brand">
            <a href="/" className="footer-modern-logo" aria-label="Zenoxi home">
              <ZenoxiWordmark />
            </a>
            <LuminousType
              as="p"
              trigger="scroll"
              luminous={false}
              delay={0.08}
              stagger={0.08}
              className="footer-modern-tagline"
              lines={[
                "AI chat, resume tools, and website",
                "agents in one calm, focused workspace.",
              ]}
            />
            <FooterReveal inView={inView} reduce={reduce} delay={0.24}>
              <div className="footer-modern-actions">
                <div className="footer-modern-pill">
                  <span className="footer-modern-dot" aria-hidden="true" />
                  <span>Workspace online</span>
                </div>
                <a href="/ai-chat" className="footer-modern-cta">
                  Open workspace <ArrowRight size={14} />
                </a>
              </div>
            </FooterReveal>
          </div>

          <nav
            className="footer-modern-cols"
            aria-label="Footer navigation"
            onPointerOver={handleLinkPointerOver}
            onPointerLeave={handleNavPointerLeave}
          >
            {FOOTER_COLUMNS.map((col, colIdx) => (
              <div className="footer-modern-col" key={col.heading}>
                <FooterReveal inView={inView} reduce={reduce} delay={0.06 + colIdx * 0.08}>
                  <span className="footer-modern-heading">{col.heading}</span>
                </FooterReveal>
                {col.links.map(({ label, href, Icon, external }, linkIdx) => (
                  <FooterReveal
                    key={href}
                    inView={inView}
                    reduce={reduce}
                    delay={0.12 + colIdx * 0.08 + linkIdx * 0.045}
                  >
                    <a
                      href={href}
                      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {Icon && <Icon size={15} />} {label}
                    </a>
                  </FooterReveal>
                ))}
              </div>
            ))}
          </nav>
        </div>

        <div className="footer-modern-meta">
          <FooterReveal inView={inView} reduce={reduce} delay={0.35}>
            <p>© {new Date().getFullYear()} Zenoxi. All rights reserved.</p>
          </FooterReveal>
          <button
            type="button"
            className="footer-modern-top-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            Back to top <ArrowUp size={14} />
          </button>
        </div>
      </div>

      <div className="footer-giant-wrap" aria-hidden="true">
        <VaporType
          text="ZENOXI"
          inView={inView}
          className="footer-giant-zenoxi"
        />
      </div>
    </footer>
  );
}

const DIRECTORY_ICONS = { chat: MessageSquare, agent: Bot, resume: FileText, instagram: Instagram, whatsapp: MessageCircle };

function renderDirectoryIcon(kind) {
  const Icon = DIRECTORY_ICONS[kind];
  return <Icon size={19} />;
}

function FeatureDirectory() {
  const items = [
    { href: "/ai-chat", kind: "chat", title: "AI chat", text: "Think through questions, search the web, and work with your files." },
    { href: "/website-agent", kind: "agent", title: "Website AI chatbot", text: "Help visitors find answers from your website and business knowledge.", preview: "Where’s the product guide?" },
    { href: "/resume-tools", kind: "resume", title: "Resume tools", text: "Review job match, tailor a draft, and create a PDF.", preview: "Resume preview" },
    { href: "/messaging", kind: "instagram", title: "Instagram & WhatsApp", text: "Continue Instagram DMs (and soon WhatsApp) in Zenoxi when you send /web.", preview: "Continue in Zenoxi" },
  ];
  return (
    <section id="features" className="feature-directory" aria-labelledby="features-title">
      <div className="feature-directory-heading"><h2 id="features-title">Choose what you need today.</h2></div>
      <div className="feature-directory-grid">
        {items.map(({ href, kind, title, text, preview, upcoming }) => <a
          className={`feature-directory-item directory-${kind}`}
          href={href}
          key={href}
        >
          <span className="directory-top">
            <span className="directory-icon">{renderDirectoryIcon(kind)}</span>
            <ArrowRight className="directory-arrow" size={18} aria-hidden="true" />
          </span>
          <span className="directory-copy">
            <strong>{title}{upcoming && <span className="coming-soon-badge">Coming soon</span>}</strong>
            <span>{text}</span>
          </span>
          {kind === "chat" && <span className="directory-chat-demo" aria-hidden="true">
            <span className="directory-chat-question">Can you summarize this guide?</span>
            <span className="directory-chat-answer"><FileText size={17} /><span>Here are the key points from your file.</span></span>
          </span>}
          {preview && <span className="directory-mini-preview" aria-hidden="true">
            {kind === "instagram" && <code>/web</code>}
            {kind === "resume" && <FileText size={15} />}
            {preview}
          </span>}
        </a>)}
      </div>
    </section>
  );
}

const FEATURE_DETAILS = {
  chat: {
    kicker: "A little more room to think",
    title: "One chat, useful ways to work",
    intro: "Move between questions, documents, and the web without losing the thread.",
    cards: [
      { icon: SearchCheck, title: "Look things up", preview: "Search the web with sources", text: "Turn on web search when you want current information with sources to review." },
      { icon: FileText, title: "Bring your documents", preview: "project-guide.pdf", text: "Attach supported files and ask questions about what they contain." },
      { icon: Instagram, title: "Pick up where you left off", preview: "/web", text: "Send /web in an Instagram chat to continue that conversation in Zenoxi." },
    ],
  },
  agents: {
    kicker: "Set up around your business",
    title: "Answers shaped by your knowledge",
    intro: "Give the agent context, check how it responds, then add it to your website when you’re ready.",
    cards: [
      { icon: FileText, title: "Add useful context", preview: "Website pages and FAQs", text: "Use your website, business profile, notes, FAQs, or uploaded knowledge sources." },
      { icon: MessageSquare, title: "Try real questions", preview: "What are your opening hours?", text: "Test answers in the agent dashboard and refine the information it can use." },
      { icon: Code2, title: "Add the website widget", preview: "<script …>", text: "Configure the look and allowed domains, then use the provided embed snippet." },
    ],
  },
  instagram: {
    kicker: "A simple handoff",
    title: "Your conversation keeps its context",
    intro: "Start in Instagram. Move into Zenoxi only when you need the full workspace.",
    cards: [
      { icon: Instagram, title: "Start in DMs", text: "Ask Zenoxi a question in Instagram.", preview: "Can you help with my resume?" },
      { icon: ArrowRight, title: "Send /web", text: "Send the command to get a private link to your conversation.", preview: "/web" },
      { icon: MessageSquare, title: "Continue in the app", text: "Open the link and pick up the same chat in Zenoxi.", preview: "Conversation continued" },
    ],
  },
  whatsapp: {
    kicker: "While we prepare it",
    title: "Explore the channels available today",
    intro: "WhatsApp chat is not available yet. You can use these Zenoxi experiences now.",
    cards: [
      { icon: Instagram, title: "Instagram chat", preview: "Continue from Instagram DMs", text: "Chat with Zenoxi in Instagram and use /web to continue in the app.", href: "/instagram", link: "See Instagram chat" },
      { icon: Sparkles, title: "AI chat", preview: "Ask a question with a file", text: "Ask questions, search the web, and work with supported documents.", href: "/ai-chat", link: "Explore AI chat" },
      { icon: Briefcase, title: "Resume tools", preview: "Resume match and export", text: "Review a resume match, tailor a draft, and export a document.", href: "/resume-tools", link: "Explore resume tools" },
    ],
  },
  resume: {
    kicker: "From review to a ready draft",
    title: "A practical resume workflow",
    intro: "Use your own experience as the source, then review the draft before you export it.",
    cards: [
      { icon: SearchCheck, title: "Review the match", preview: "Skills and keywords", text: "Compare resume keywords and formatting checks with a job description." },
      { icon: FileText, title: "Tailor your draft", preview: "Role-focused draft", text: "Focus your resume on a role or create a general draft without a job post." },
      { icon: Download, title: "Check and export", preview: "PDF or Word", text: "Review the changes, then download a PDF or Word document. Scores are estimates." },
    ],
  },
};

function FeatureDetails({ component, standalone = false }) {
  const details = FEATURE_DETAILS[component];
  if (!details) return null;
  return (
    <section className="feature-details-section" aria-labelledby="feature-details-title">
      <div className="feature-details-inner">
        <div className="feature-details-heading">
          <span className="section-kicker"><Sparkles size={14} /> {details.kicker}</span>
          {standalone ? <h1 id="feature-details-title">{details.title}</h1> : <h2 id="feature-details-title">{details.title}</h2>}
          <p>{details.intro}</p>
          {standalone && details.cta && <a className="btn btn-primary" href="/resume?app=true">{details.cta} <ArrowRight size={16} /></a>}
        </div>
        <div className="feature-details-grid" data-feature={component}>
          {details.cards.map(({ icon: Icon, title, text, href, link, preview }) => {
            const Card = href ? "a" : "article";
            const PreviewText = preview === "/web" || preview.startsWith("<") ? "code" : "span";
            return (
              <Card className="feature-detail-card" href={href} key={title}>
                <div className="feature-card-preview" aria-hidden="true">
                  <Icon size={21} />
                  <PreviewText>{preview}</PreviewText>
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
                {link && <span className="feature-detail-link">{link} <ArrowRight size={15} /></span>}
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function NewNavBar({ onSignIn, introPhase = "done" }) {
  return (
    <header className="new-top-nav">
      <a
        href="/"
        className={`new-nav-brand footer-logo${introPhase !== "done" ? " is-intro" : ""}`}
        aria-label="Zenoxi home"
      >
        <ZenoxiWordmark
          orbLayoutId="zenoxi-intro-orb"
          hideOrb={introPhase === "center"}
          animateLetters={introPhase !== "center"}
        />
      </a>
      <motion.div
        className="new-nav-actions"
        initial={false}
        animate={{
          opacity: introPhase === "done" ? 1 : 0,
          y: introPhase === "done" ? 0 : -6,
        }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        style={{ pointerEvents: introPhase === "done" ? "auto" : "none" }}
      >
        <ThemeToggle className="new-theme-toggle" />
        <button type="button" className="new-nav-cta" onClick={onSignIn}>
          Open App <ArrowRight size={15} />
        </button>
      </motion.div>
    </header>
  );
}

function NewHero({ onSignIn, ready = true }) {
  const reduce = useReducedMotion();
  const celebrating = useNewYearCelebration();
  return (
    <section id="overview" className={`new-hero${celebrating ? " is-new-year" : ""}`} aria-labelledby="hero-title">
      <GridRise />
      <ChristmasSnow />
      {celebrating && ready && <NewYearEffects />}
      <div className="new-hero-bottom-fade" aria-hidden="true" />
      {ready && (
        <div className="new-hero-center">
          <ChristmasGreeting listen />
          {celebrating && <NewYearGreeting />}
          <MaskedLinesReveal
            as="div"
            className="new-hero-eyebrow"
            delay={0.05}
            lines={["ALL-IN-ONE AI WORKSPACE"]}
          />
          <LuminousType
            className="new-hero-headline"
            delay={0.14}
            stagger={0.12}
            lines={[
              "Your all-in-one AI workspace",
              "for live chat, website AI chatbots,",
              "and instant resume matching.",
            ]}
          />
          <HeroChatBar onSignIn={onSignIn} startDelay={0.55} />
          <motion.div
            className="new-hero-actions"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.55, delay: reduce ? 0 : 0.95, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="hero-action-slot hero-printer-slot-wrap">
              <a href="/resume-tools" className="new-hero-action-btn hero-printer-btn">
                <span className="hero-printer-led" aria-hidden="true" />
                <Printer size={15} />
                <span>Optimize Resume</span>
                <span className="new-hero-action-tag">Free ATS</span>
                <span className="hero-printer-tray" aria-hidden="true" />
              </a>
              <div className="hero-printer-mask" aria-hidden="true">
                <div className="hero-printed-resume">
                  <div className="hero-resume-head">
                    <span className="hero-resume-title">ATS Resume</span>
                    <span className="hero-resume-score">98%</span>
                  </div>
                  <span className="hero-resume-bar is-name" />
                  <span className="hero-resume-bar is-role" />
                  <span className="hero-resume-line" />
                  <span className="hero-resume-line is-short" />
                  <span className="hero-resume-line" />
                </div>
              </div>
            </div>

            <div className="hero-action-slot hero-agent-slot">
              <div className="hero-orb-buddy" aria-hidden="true">
                <div className="hero-orb-body">
                  <AuraOrb size={34} />
                  <span className="hero-orb-eyes">
                    <span className="hero-orb-eye" />
                    <span className="hero-orb-eye" />
                  </span>
                </div>
                <span className="hero-orb-hand is-left" />
                <span className="hero-orb-hand is-right" />
              </div>

              <a href="/website-agent" className="new-hero-action-btn hero-agent-btn">
                <Bot size={15} />
                <span>Deploy Website AI Chatbot</span>
                <span className="new-hero-action-tag">24/7 Live</span>
              </a>

              <div className="hero-agent-drawer" aria-hidden="true">
                <div className="hero-agent-drawer-inner">
                  <div className="hero-agent-chatbox">
                    <div className="hero-agent-chat-head">
                      <span className="hero-agent-live-dot" />
                      <span>Website AI Chatbot</span>
                      <span className="hero-agent-status">Online</span>
                    </div>
                    <div className="hero-agent-msg is-user">Trained on my site PDFs?</div>
                    <div className="hero-agent-msg is-bot">Yes — live 24/7 + lead capture.</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </section>
  );
}

const LEGAL_PAGE_KEYS = new Set(["privacy", "terms", "deletion", "sitemap"]);

export default function Landing({ onSignIn }) {
  const [pathname, setPathname] = useState(() => window.location.pathname.replace(/\/$/, ""));
  const page = PUBLIC_PAGES[pathname];
  const isLegalPage = LEGAL_PAGE_KEYS.has(page?.component);
  const reduce = useReducedMotion();
  const [introPhase, setIntroPhase] = useState(() => (reduce || isLegalPage ? "done" : "center"));

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname.replace(/\/$/, ""));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigatePublic = (href) => {
    if (!href || !href.startsWith("/")) return;
    window.history.pushState({}, "", href);
    setPathname(href.replace(/\/$/, ""));
    setIntroPhase("done");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  useEffect(() => {
    if (reduce || isLegalPage) {
      setIntroPhase("done");
      return;
    }
    const dockTimer = window.setTimeout(() => setIntroPhase("dock"), 620);
    const doneTimer = window.setTimeout(() => setIntroPhase("done"), 1550);
    return () => {
      window.clearTimeout(dockTimer);
      window.clearTimeout(doneTimer);
    };
  }, [reduce, isLegalPage]);

  useEffect(() => {
    const title = page ? `${page.title} | Zenoxi` : "Zenoxi — AI Chat, Website AI Chatbots & Resume Tools";
    const description = page?.description || "Zenoxi brings AI chat, website AI chatbots, Instagram chat continuity, and resume match and tailoring tools together in one workspace.";
    document.title = title;
    document.documentElement.classList.add("has-landing-page");
    document.body.style.overflow = "auto";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute("content", description);
    const metaKeywords = document.querySelector('meta[name="keywords"]');
    if (metaKeywords) metaKeywords.setAttribute("content", page?.keywords || "AI tools for digital marketing teams, AI chat assistant, website AI chatbot, AI website assistant, Instagram AI chat, resume ATS match checker, AI resume tailoring, resume PDF export");
    const ogImage = document.querySelector('meta[property="og:image"]');
    if (ogImage) ogImage.setAttribute("content", "https://zenoxi.vercel.app/zenoxi-logo.png");
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", `${window.location.origin}${window.location.pathname}`);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute("content", `${window.location.origin}${window.location.pathname}`);
    return () => {
      document.documentElement.classList.remove("has-landing-page");
      document.body.style.overflow = "";
    };
  }, [page]);

  return (
    <LayoutGroup>
      <div className={`landing-page${page ? " feature-route" : " new-light-theme"}`}>
        {introPhase !== "done" && (
          <motion.div
            className="zenoxi-intro-overlay"
            initial={{ opacity: 1 }}
            animate={{ opacity: introPhase === "dock" ? 0 : 1 }}
            transition={{ duration: 0.45, delay: introPhase === "dock" ? 0.45 : 0 }}
            style={{ pointerEvents: introPhase === "dock" ? "none" : "auto" }}
            aria-hidden="true"
          >
            {introPhase === "center" && (
              <motion.div
                className="zenoxi-intro-orb-wrap"
                animate={{ scale: [0.92, 1.12, 0.98, 1.08, 1] }}
                transition={{ duration: 0.6, ease: "easeInOut" }}
              >
                <div className="zenoxi-intro-orb-glow" />
                <motion.img
                  layoutId="zenoxi-intro-orb"
                  src="/zenoxi-orb.svg"
                  alt=""
                  className="zenoxi-intro-orb"
                />
              </motion.div>
            )}
          </motion.div>
        )}
        {page ? (
          <NewNavBar onSignIn={onSignIn} introPhase={introPhase} />
        ) : (
          <>
            <NewNavBar onSignIn={onSignIn} introPhase={introPhase} />
            <FramerTOC />
          </>
        )}
      <main className="landing-main">
        {page ? (introPhase === "done" || reduce ? <Suspense fallback={<div role="status" style={{ minHeight: "80vh" }}>Loading…</div>}>
          {page.component === "chat" && (
            <>
              <ChatSection standalone onSignIn={onSignIn} ready />
              <ChatCapabilitiesSection />
              <SupportedInputsStrip />
              <FAQFlexRail items={AI_CHAT_FAQS} />
            </>
          )}
          {page.component === "agents" && (
            <>
              <AgentsSection standalone />
              <WebsiteAgentSectionsPage />
            </>
          )}
          {page.component === "messaging" && <MessagingPage onSignIn={onSignIn} />}
          {page.component === "resume" && (
            <>
              <ResumeSection standalone />
              <ResumeToolsSectionsPage />
            </>
          )}
          {page.component === "faq" && <FAQSection standalone />}
          {["privacy", "terms", "deletion", "sitemap", "docs"].includes(page.component) && (
            <LegalPage kind={page.component} onNavigate={navigatePublic} />
          )}
          {!["chat", "resume", "agents", "messaging", "privacy", "terms", "deletion", "sitemap", "docs"].includes(page.component) && (
            <FeatureDetails component={page.component} />
          )}
          {!["privacy", "terms", "deletion", "sitemap", "docs"].includes(page.component) && (
            <FinalCTA onSignIn={onSignIn} pageComponent={page.component} />
          )}
        </Suspense> : <div style={{ minHeight: "100vh" }} aria-hidden="true" />) : <>
          <NewHero onSignIn={onSignIn} ready={introPhase === "done"} />
          <Stats24 heroReady={introPhase === "done"} />
          <FeatureShowcase />
          <WorkspacePipeline />
          <About13 />
          <FAQFlexRail />
          <QuoteSection />
          <ContactCircles />
        </>}
      </main>
        <Footer />
        <LandingAssistant />
        {(introPhase === "done" || reduce) && !["privacy", "terms", "deletion", "sitemap", "docs"].includes(page?.component) && (
          <OrbitPet pageKey={page?.component || "home"} />
        )}
      </div>
    </LayoutGroup>
  );
}
