import ChristmasGreeting from "./components/ChristmasGreeting";
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence, LayoutGroup, MotionConfig, motion, useMotionValue, useSpring
} from "framer-motion";
import {
  Plus,
  Trash2,
  ArrowUp,
  PanelLeftClose,
  PanelLeftOpen,
  LoaderCircle,
  Copy,
  Check,
  AlertCircle,
  Menu,
  X,
  Sun,
  Moon,
  Search,
  Lightbulb,
  Code2,
  Rocket,
  PenLine,
  ArrowDown,
  Globe,
  Info,
  Upload,
  Briefcase,
  LogOut,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  MessageSquare,
  FileText,
  Bot,
} from "./components/DrawingIcons";
import {
  BarChart3,
  BookOpen,
  Briefcase as BriefcaseLucide,
  ChevronRight,
  Clock,
  Columns2,
  Command,
  ExternalLink,
  FilePenLine,
  Home,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Mail,
  Mic,
  MicOff,
  Palette,
  Pause,
  Play,
  Server,
  Settings,
  SlidersHorizontal,
  Square,
  Tag,
  User,
  Users,
  Volume2,
  Wand2,
} from "lucide-react";
import WorkspaceBanner from "./components/WorkspaceBanner";
import ResumeHome from "./components/ResumeHome";
import { resumeTemplates } from "./components/resumeTemplates";
import Orb from "./components/Orb";
import ZenoxiWordmark from "./components/ZenoxiWordmark";
import Aurora from "./components/Aurora";
import Markdown from "./components/Markdown";
import Sources from "./components/Sources";
const ResumeTool = lazy(() => import("./components/ResumeTool"));
const AgentStudio = lazy(() => import("./components/AgentStudio"));
const AdminPanel = lazy(() => import("./components/AdminPanel"));
const NotFound404 = lazy(() => import("./components/NotFound404"));
import ContinueOn from "./components/ContinueOn";
import {
  ApiModelSettingsPanel,
  CommandPaletteModal,
  DashboardDocsPage,
  DashboardLegalPage,
  DashboardProfilePage,
  DashboardSettingsPage,
  DashboardSupportPage,
  DashboardWhatsNewPage,
  FeatureIntroModal,
  FeedbackModal,
  FooterUtilityModal,
  JobTrackerComingSoon,
} from "./components/DashboardPanels";
import { forgetKey, keyHeaders, listHeaders, saveKey } from "./chatKeys";
import ChatAttachments from "./components/ChatAttachments";
import useDictation from "./hooks/useDictation";
import { AttachmentChip, MAX_FILE_BYTES, isSupported } from "./components/Attachments";

import { API } from "./config";
import appPackage from "../package.json";

const MOBILE_QUERY = "(max-width: 820px)";
const spring = { type: "spring", stiffness: 380, damping: 32 };
const softSpring = { type: "spring", stiffness: 220, damping: 26 };
// Bump this version and replace RELEASE_FEATURES for each user-facing release.
const APP_VERSION = appPackage.version;
const RELEASED_AT = Date.parse("2026-11-14T00:00:00+05:30");
const PRODUCT_FEATURES = [
  { icon: MessageSquare, title: "AI chat, anywhere", text: "Chat here or in Instagram DMs. Send /web in Instagram to continue the same conversation in Zenoxi.", action: "Try chat", view: "chat" },
  { icon: Briefcase, title: "Resume ATS Match", text: "Check a resume against a job description or tailor it without one.", action: "Try resume tools", view: "resume" },
  { icon: Bot, title: "Website AI Chatbots", text: "Create a website AI chatbot, add knowledge, and help answer visitor questions.", action: "Explore chatbots", view: "agents" },
];
// Keep these specific to APP_VERSION; PRODUCT_FEATURES are for the first-use welcome only.
const RELEASE_FEATURES = [
  { icon: Briefcase, title: "Tailor without a job description", text: "Create a general resume draft using only the resume you provide.", action: "Try resume tools", view: "resume" },
  { icon: Trash2, title: "Clear resume data", text: "Remove your uploaded or pasted resume and generated draft from the page when you're done.", action: "Open resume tools", view: "resume" },
];

function getInitialAnnouncement(user) {
  try {
    const account = encodeURIComponent(user?.id || user?.email || "user");
    const welcomed = localStorage.getItem(`zenoxi:onboarding:${account}`) === "1";
    const seenVersion = localStorage.getItem(`zenoxi:release:${account}`);
    if (!welcomed) {
      const createdAt = Date.parse(user?.created_at || "");
      return Number.isFinite(createdAt) && createdAt < RELEASED_AT ? "updates" : "welcome";
    }
    return seenVersion === APP_VERSION ? "" : "updates";
  } catch {
    return "";
  }
}

const SUGGESTIONS = [
  { icon: Lightbulb, title: "Explain it simply", text: "Explain a difficult topic in simple terms", tone: "ember" },
  { icon: Code2, title: "Write some code", text: "Help me write a Python script", tone: "amber" },
  { icon: Rocket, title: "Spark an idea", text: "Suggest ideas for a small app", tone: "sky" },
  { icon: PenLine, title: "Polish my words", text: "Rewrite this paragraph so it sounds clearer", tone: "mint" }
];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Up late";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function groupChats(chats) {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const today = start.getTime();
  const yesterday = today - 86400000;
  const week = today - 6 * 86400000;
  const groups = { Today: [], Yesterday: [], "This week": [], Earlier: [] };
  chats.forEach((chat) => {
    const t = new Date(chat.updated_at || chat.created_at || Date.now()).getTime();
    if (t >= today) groups.Today.push(chat);
    else if (t >= yesterday) groups.Yesterday.push(chat);
    else if (t >= week) groups["This week"].push(chat);
    else groups.Earlier.push(chat);
  });
  return Object.entries(groups).filter(([, list]) => list.length);
}

function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const sync = () => setMobile(mq.matches);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return mobile;
}

function TiltCard({ children, onClick, tone, index }) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 18 });
  const sry = useSpring(ry, { stiffness: 200, damping: 18 });
  const ref = useRef(null);

  const onMove = (event) => {
    if (event.pointerType !== "mouse") return;
    const box = ref.current.getBoundingClientRect();
    const px = (event.clientX - box.left) / box.width;
    const py = (event.clientY - box.top) / box.height;
    ry.set((px - 0.5) * 12);
    rx.set((0.5 - py) * 12);
    ref.current.style.setProperty("--mx", `${px * 100}%`);
    ref.current.style.setProperty("--my", `${py * 100}%`);
  };
  const reset = () => { rx.set(0); ry.set(0); };

  return (
    <motion.button
      ref={ref}
      type="button"
      className={`suggestion tone-${tone}`}
      style={{ rotateX: srx, rotateY: sry }}
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...softSpring, delay: 0.35 + index * 0.07 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
      onPointerMove={onMove}
      onPointerLeave={reset}
      onClick={onClick}
    >
      {children}
    </motion.button>
  );
}

const VERBS = ["explain", "build", "write", "plan", "debug", "imagine"];
function Welcome({ onPick, name }) {
  const [verb, setVerb] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setVerb((v) => (v + 1) % VERBS.length), 2200);
    return () => clearInterval(id);
  }, []);
  const first = (name || "").split(" ")[0];
  const words = `${greeting()}${first ? `, ${first}` : ""}.`.split(" ");

  return (
    <div className="welcome">
      <ChristmasGreeting />
      <motion.div
        className="welcome-orb"
        initial={{ opacity: 0, scale: 0.6, filter: "blur(12px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ type: "spring", stiffness: 120, damping: 14 }}
      >
        <Orb size={112} track />
      </motion.div>

      <h1>
        <span className="greeting">
          {words.map((word, i) => (
            <motion.span
              key={word + i}
              initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ delay: 0.1 + i * 0.08, duration: 0.5 }}
            >{word}&nbsp;</motion.span>
          ))}
        </span>
        <motion.span
          className="headline"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.5 }}
        >
          What should we{" "}
          <span className="verb-slot">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={VERBS[verb]}
                className="verb"
                initial={{ y: "70%", opacity: 0, filter: "blur(6px)" }}
                animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                exit={{ y: "-70%", opacity: 0, filter: "blur(6px)" }}
                transition={{ duration: 0.42, ease: [0.2, 0.8, 0.2, 1] }}
              >{VERBS[verb]}</motion.span>
            </AnimatePresence>
          </span>
          {" "}today?
        </motion.span>
      </h1>

      <motion.p
        className="welcome-subtitle"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.45 }}
      >
        Ask anything, or start with one of these.
      </motion.p>

      <div className="suggestions">
        {SUGGESTIONS.map(({ icon: Icon, title, text, tone }, index) => (
          <TiltCard key={text} tone={tone} index={index} onClick={() => onPick(text)}>
            <span className="suggestion-icon"><Icon size={17} /></span>
            <span className="suggestion-copy">
              <strong>{title}</strong>
              <span>{text}</span>
            </span>
            <ArrowUp className="suggestion-arrow" size={15} aria-hidden="true" />
          </TiltCard>
        ))}
      </div>
    </div>
  );
}

function FeatureAnnouncement({ mode, onDismiss, onTry }) {
  const isWelcome = mode === "welcome";
  return (
    <motion.div
      className="feature-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <motion.section
        className="feature-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="feature-dialog-title"
        aria-describedby="feature-dialog-description"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.98 }}
        transition={softSpring}
      >
        <button className="feature-close" type="button" aria-label="Close feature announcement" onClick={onDismiss} autoFocus>
          <X size={19} />
        </button>
        <div className="feature-kicker">
          {isWelcome ? <>WELCOME TO <ZenoxiWordmark /></> : <><Orb size={22} state="idle" /> { `WHAT'S NEW · v${APP_VERSION}` }</>}
        </div>
        <h2 id="feature-dialog-title">{isWelcome ? "A little more room to think." : "Two new ways to work with your resume."}</h2>
        <p id="feature-dialog-description" className="feature-description">
          {isWelcome
            ? "Meet the tools that help you think, create, and move forward. Everything here is available to every Zenoxi user."
            : `This version adds two resume actions: general tailoring without a job description and clearing resume data when you're done.`}
        </p>
        <div className={`feature-grid ${isWelcome ? "welcome-grid" : "release-grid"}`}>
          {(isWelcome ? PRODUCT_FEATURES : RELEASE_FEATURES).map(({ icon: Icon, title, text, action, view }, index) => (
            <motion.article
              className="feature-card"
              key={title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 + index * 0.06 }}
            >
              <span className="feature-icon"><Icon size={18} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
              {action && (
                <button type="button" className="feature-link" onClick={() => onTry(view)}>
                  {action}<ArrowRight size={15} />
                </button>
              )}
            </motion.article>
          ))}
        </div>
        {!isWelcome && <div className="feature-free"><ShieldCheck size={15} /> Added in v{APP_VERSION} · Included for everyone</div>}
        <div className="feature-footer">
          <span>{isWelcome ? "Free for everyone · No setup needed" : `Zenoxi ${APP_VERSION}`}</span>
          {isWelcome && <button type="button" className="feature-skip" onClick={onDismiss}>Maybe later</button>}
        </div>
      </motion.section>
    </motion.div>
  );
}

const PATH_TO_VIEW = {
  "/admin": "admin",
  "/agents": "agents",
  "/resume": "resume",
  "/jobs": "jobs",
  "/whatsnew": "whatsnew",
  "/docs": "docs",
  "/support": "support",
  "/settings": "settings",
  "/privacy": "privacy",
  "/terms": "terms",
};

function resolveViewFromPath(pathname) {
  const clean = pathname === "/" ? "/" : pathname.replace(/\/$/, "");
  if (clean === "/") return "chat";
  return PATH_TO_VIEW[clean] || "notfound";
}

const SLASH_PROMPTS = [
  { cmd: "/summarize", label: "Summarize", desc: "Key takeaways & action items", template: "Summarize the key takeaways and action items from:\n\n" },
  { cmd: "/fix-code", label: "Fix Code", desc: "Find bugs & edge cases", template: "Find bugs, edge cases, and improvements in this code:\n\n" },
  { cmd: "/email", label: "Draft Email", desc: "Concise professional email", template: "Draft a concise, professional email about: " },
  { cmd: "/explain", label: "Explain Simply", desc: "Clear explanation with example", template: "Explain this concept simply with a concrete example: " },
  { cmd: "/ats-bullets", label: "ATS Bullets", desc: "Impact-driven resume bullets", template: "Rewrite these resume bullets with strong action verbs and metrics:\n\n" },
];

function App({ user, onSignOut }) {
  const isMobile = useIsMobile();
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => !window.matchMedia(MOBILE_QUERY).matches);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("zenoxi-theme")
        || (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    } catch { return "dark"; }
  });
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [query, setQuery] = useState("");
  const [attachments, setAttachments] = useState([]);
  // Direct addresses: /admin, /agents, /resume, /jobs, /whatsnew, /docs, /support, /settings, /privacy, /terms open those views.
  const [view, setView] = useState(() => resolveViewFromPath(window.location.pathname));
  const [railExpanded, setRailExpanded] = useState(false);
  const [chatTab, setChatTab] = useState("conversations"); // conversations | tagged | api
  const [chatFilter, setChatFilter] = useState("all"); // all | tagged
  const [taggedChatIds, setTaggedChatIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem(`zenoxi_tagged_chats:${user?.id || user?.email || "guest"}`) || "[]"); } catch { return []; }
  });
  const [agentSubTab, setAgentSubTab] = useState("all"); // all | setup..analytics | api
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [profilePhoto, setProfilePhoto] = useState(() => {
    try { return localStorage.getItem(`zenoxi_user_photo:${user?.id || user?.email || "guest"}`) || ""; } catch { return ""; }
  });
  const introStorageKey = `zenoxi_feature_intro_seen_${(user?.email || user?.id || "guest").toLowerCase()}`;
  const [seenFeatures, setSeenFeatures] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(introStorageKey) || "null") || {};
    } catch {
      return {};
    }
  });
  const activeIntroFeature = ["chat", "agents", "resume", "jobs"].includes(view) && !seenFeatures[view] ? view : null;
  const dismissFeatureIntro = (featureKey) => {
    if (!featureKey) return;
    setSeenFeatures((prev) => {
      const next = { ...prev, [featureKey]: true };
      try {
        localStorage.setItem(introStorageKey, JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  };
  const [chatbotLive, setChatbotLive] = useState(true);
  const [resumeSubTab, setResumeSubTab] = useState(() => new URLSearchParams(window.location.search).has("template") ? "tailor" : "home"); // home | tailor | builder | api
  const [activeDocId, setActiveDocId] = useState("quickstart");
  const [settingsTab, setSettingsTab] = useState("profile");
  const [whatsNewFilter, setWhatsNewFilter] = useState("All");
  const [adminTab, setAdminTab] = useState("overview");
  const { listening, notice, toggle: toggleDictation, cancel: cancelDictation } = useDictation(input, setInput, activeId, view);
  const [speakingId, setSpeakingId] = useState(null);
  const [canvasArtifact, setCanvasArtifact] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleSpeak = (text, id) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    if (speakingId === id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utter);
  };
  const [recentResumes, setRecentResumes] = useState([]);
  const [resumesLoading, setResumesLoading] = useState(true);
  const [resumesError, setResumesError] = useState("");
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [utilModal, setUtilModal] = useState(null);
  const [announcement, setAnnouncement] = useState(() => getInitialAnnouncement(user));

  const toggleChatTag = async (id) => {
    const wasTagged = taggedChatIds.includes(id);
    const nextTagged = !wasTagged;
    setTaggedChatIds((prev) => {
      const next = nextTagged ? [...prev, id] : prev.filter((x) => x !== id);
      try { localStorage.setItem(`zenoxi_tagged_chats:${user?.id || user?.email || "guest"}`, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    try {
      const res = await fetch(`${API}/api/chats/${id}`, {
        method: "PATCH",
        headers: keyHeaders(id, { "Content-Type": "application/json" }),
        body: JSON.stringify({ tagged: nextTagged, pinned: nextTagged }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch {
      setTaggedChatIds((prev) => {
        const reverted = wasTagged ? [...prev, id] : prev.filter((x) => x !== id);
        try { localStorage.setItem(`zenoxi_tagged_chats:${user?.id || user?.email || "guest"}`, JSON.stringify(reverted)); } catch { /* ignore */ }
        return reverted;
      });
    }
  };

  const renameChat = async (chat) => {
    const nextTitle = window.prompt("Rename conversation:", chat.title || "");
    if (!nextTitle || !nextTitle.trim() || nextTitle.trim() === chat.title) return;
    try {
      const res = await fetch(`${API}/api/chats/${chat.id}`, {
        method: "PATCH",
        headers: keyHeaders(chat.id, { "Content-Type": "application/json" }),
        body: JSON.stringify({ title: nextTitle.trim() }),
      });
      if (!res.ok) throw new Error("Could not rename conversation");
      const updated = await res.json();
      setChats((prev) => prev.map((c) => (c.id === chat.id ? { ...c, title: updated.title || nextTitle.trim() } : c)));
    } catch (err) {
      setError(err?.message || "Could not rename conversation");
    }
  };

  const [savedItem, setSavedItem] = useState(null);
  const [resumeDeleteTarget, setResumeDeleteTarget] = useState(null);
  const [resumeDeleteError, setResumeDeleteError] = useState("");
  const [resumeDeleting, setResumeDeleting] = useState(false);
  const resumeTemplateLabel = (key) => resumeTemplates.find(([id]) => id === key)?.[1] || "Classic";
  const openSaved = (item) => {
    setSavedItem(item);
    setResumeSubTab("tailor");
    if (isMobile) setSidebarOpen(false);
  };
  const toggleResumeTag = async (id) => {
    const current = recentResumes.find((r) => r.id === id);
    if (!current) return;
    try {
      const res = await fetch(`${API}/api/resume/history/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tagged: !current.tagged }),
      });
      if (!res.ok) throw new Error();
      const { tagged } = await res.json();
      setRecentResumes((prev) => prev.map((r) => r.id === id ? { ...r, tagged } : r));
    } catch { window.alert("Could not save the tag. Please try again."); }
  };

  const deleteRecentResume = async (item) => {
    if (!item?.id || resumeDeleting) return;
    setResumeDeleting(true);
    setResumeDeleteError("");
    try {
      const res = await fetch(`${API}/api/resume/history/${item.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`Could not delete this resume (HTTP ${res.status}).`);
      setRecentResumes((list) => list.filter((r) => r.id !== item.id));
      setResumeDeleteTarget(null);
      return true;
    } catch {
      setResumeDeleteError("Could not delete the saved resume. Please try again.");
      return false;
    } finally {
      setResumeDeleting(false);
    }
  };
  const attachButton = useRef(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const [webSearch, setWebSearch] = useState(() => {
    try { return localStorage.getItem("zenoxi-web") === "1"; } catch { return false; }
  });
  const [atBottom, setAtBottom] = useState(true);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  const finishAnnouncement = (targetView) => {
    try {
      const account = encodeURIComponent(user?.id || user?.email || "user");
      localStorage.setItem(`zenoxi:onboarding:${account}`, "1");
      localStorage.setItem(`zenoxi:release:${account}`, APP_VERSION);
    } catch { /* the notice can still be dismissed if storage is unavailable */ }
    setAnnouncement("");
    if (targetView) setView(targetView);
  };

  useEffect(() => {
    if (!announcement) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event) => { if (event.key === "Escape") finishAnnouncement(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [announcement]);

  useEffect(() => {
    try { localStorage.setItem("zenoxi-web", webSearch ? "1" : "0"); } catch { /* ignore */ }
  }, [webSearch]);

  // Composer border glow follows streaming energy
  const energy = loading ? 1 : 0;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("zenoxi-theme", theme); } catch { /* ignore */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#faf7f2" : "#0b0a09");
  }, [theme]);

  useEffect(() => { setSidebarOpen(!isMobile); }, [isMobile]);

  useEffect(() => {
    if (!sidebarOpen || !isMobile) return undefined;
    const previousOverflow = document.body.style.overflow;
    const onKey = (event) => { if (event.key === "Escape") setSidebarOpen(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [sidebarOpen, isMobile]);

  useEffect(() => {
    if (!deleteTarget) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setDeleteTarget(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleteTarget]);

  useEffect(() => {
    if (!error) return undefined;
    const id = setTimeout(() => setError(""), 7000);
    return () => clearTimeout(id);
  }, [error]);

  // Auto-grow composer
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [input]);

  const refreshChats = async () => {
    const res = await fetch(`${API}/api/chats`, { headers: listHeaders() });
    if (!res.ok) throw new Error("Could not load conversations");
    const list = await res.json();
    setChats(list);
    const serverTagged = list.filter((c) => c.tagged || c.pinned).map((c) => c.id);
    if (serverTagged.length) {
      setTaggedChatIds((prev) => Array.from(new Set([...prev, ...serverTagged])));
    }
  };

  const refreshResumeHistory = async () => {
    setResumesLoading(true);
    setResumesError("");
    try {
      const res = await fetch(`${API}/api/resume/history`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const items = await res.json();
      setRecentResumes(Array.isArray(items) ? items : []);
    } catch (err) {
      setResumesError(err?.message || "Could not load resume history");
    } finally {
      setResumesLoading(false);
    }
  };

  useEffect(() => {
    // A private link from WhatsApp/Instagram ("/web") looks like /?chat=ID&key=KEY.
    const params = new URLSearchParams(window.location.search);
    const linkedId = params.get("chat");
    if (linkedId && params.get("key")) {
      saveKey(linkedId, params.get("key"));
      window.history.replaceState(null, "", window.location.pathname);
      loadMessages(linkedId);
    }
    refreshChats().catch(() => setError("Couldn't connect to Zenoxi. Check your connection and try again."));
    refreshResumeHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Keep the address bar in step with the open view while preserving query params (e.g. ?dashboard=true).
    if (view === "notfound") return;
    const path = view === "chat" ? "/" : `/${view}`;
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", `${path}${window.location.search}`);
    }
  }, [view]);

  useEffect(() => {
    const onBack = () => setView(resolveViewFromPath(window.location.pathname));
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  const scrollToBottom = (behavior = "smooth") => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  };

  useEffect(() => {
    if (atBottom && messages.length) scrollToBottom(loading ? "auto" : "smooth");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, loading]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
  };

  const loadMessages = async (id) => {
    setActiveId(id);
    setView("chat");
    setAttachments([]);
    setError("");
    setAtBottom(true);
    if (isMobile) setSidebarOpen(false);
    try {
      const res = await fetch(`${API}/api/chats/${id}/messages`, { headers: keyHeaders(id) });
      if (!res.ok) throw new Error();
      setMessages(await res.json());
    } catch {
      setError("Couldn't load that chat. Check your connection and try again.");
    }
  };

  const createChat = async () => {
    const res = await fetch(`${API}/api/chats`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New chat" })
    });
    if (!res.ok) throw new Error();
    const chat = await res.json();
    setChats((old) => [chat, ...old]);
    setActiveId(chat.id);
    return chat;
  };

  const newChat = async () => {
    try {
      await createChat();
      setView("chat");
      setMessages([]);
      setAttachments([]);
      setError("");
      if (isMobile) setSidebarOpen(false);
      inputRef.current?.focus();
    } catch {
      setError("Couldn't start a chat. Check your connection and try again.");
    }
  };

  const newChatRef = useRef(newChat);
  newChatRef.current = newChat;
  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        newChatRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const removeChat = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      const res = await fetch(`${API}/api/chats/${target.id}`, { method: "DELETE", headers: keyHeaders(target.id) });
      if (!res.ok) throw new Error();
      forgetKey(target.id);
      setChats((old) => old.filter((chat) => chat.id !== target.id));
      if (activeId === target.id) {
        setActiveId(null);
        setMessages([]);
      }
    } catch {
      setError("Couldn't delete that conversation. Try again.");
    }
  };

  const patchAttachment = (key, patch) =>
    setAttachments((old) => old.map((a) => (a.key === key ? { ...a, ...patch } : a)));

  const uploadFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    let chatId = activeId;
    if (!chatId) {
      try {
        chatId = (await createChat()).id;
      } catch {
        setError("Couldn't start a chat. Check your connection and try again.");
        return;
      }
    }
    files.forEach(async (file, i) => {
      const key = `${Date.now()}-${i}-${file.name}`;
      const base = { key, filename: file.name, size: file.size };
      if (!isSupported(file.name) && !/\.(png|jpe?g|webp)$/i.test(file.name)) {
        setAttachments((old) => [...old, { ...base, status: "error", error: "Unsupported file type" }]);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setAttachments((old) => [...old, { ...base, status: "error", error: "Larger than 10 MB" }]);
        return;
      }
      setAttachments((old) => [...old, { ...base, status: "uploading" }]);
      try {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch(`${API}/api/chats/${chatId}/documents`, { method: "POST", body: form, headers: keyHeaders(chatId) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Couldn't read this file");
        patchAttachment(key, { status: "ready", ...data });
      } catch (err) {
        patchAttachment(key, { status: "error", error: err.message || "Upload failed" });
      }
    });
  };

  const removeAttachment = async (item) => {
    setAttachments((old) => old.filter((a) => a.key !== item.key));
    if (item.status === "ready" && activeId) {
      fetch(`${API}/api/chats/${activeId}/documents/${item.id}`, { method: "DELETE", headers: keyHeaders(activeId) }).catch(() => {});
    }
  };

  const onDragEnter = (event) => {
    if (view !== "chat" || !event.dataTransfer?.types?.includes("Files")) return;
    event.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  };
  const onDragLeave = () => {
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (!dragDepth.current) setDragging(false);
  };
  const onDrop = (event) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (!loading) uploadFiles(event.dataTransfer.files);
  };

  useEffect(() => {
    let pending = "";
    try {
      pending = sessionStorage.getItem("zenoxi:pending-prompt") || "";
      if (pending) sessionStorage.removeItem("zenoxi:pending-prompt");
    } catch { /* storage unavailable */ }
    if (pending.trim()) {
      setView("chat");
      send(null, pending.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const readyFiles = attachments.filter((a) => a.status === "ready");
  const uploading = attachments.some((a) => a.status === "uploading");
  const canSend = (input.trim() || readyFiles.length > 0) && !loading && !uploading;

  const send = async (event, overrideText) => {
    event?.preventDefault();
    const rawText = typeof overrideText === "string" ? overrideText : input;
    const canSendNow = (rawText.trim() || readyFiles.length > 0) && !loading && !uploading;
    if (!canSendNow) return;
    cancelDictation();
    const text = rawText.trim() || (readyFiles.length > 1
      ? "Please read the attached files and give me a short summary of each."
      : "Please read the attached file and give me a short summary.");
    const sentFiles = readyFiles.map(({ id, filename, kind, pages }) => ({ id, filename, kind, pages }));
    let chatId = activeId;

    if (!chatId) {
      try {
        chatId = (await createChat()).id;
      } catch {
        setError("Couldn't start a chat. Check your connection and try again.");
        return;
      }
    }

    setInput("");
    setAttachments([]);
    setError("");
    setLoading(true);
    setAtBottom(true);
    const stamp = Date.now();
    setMessages((old) => [...old,
      { id: `user-${stamp}`, role: "user", content: text, attachments: sentFiles },
      { id: `assistant-${stamp}`, role: "assistant", content: "", pending: true, stage: webSearch ? "searching" : "thinking", sources: [] }
    ]);

    try {
      if (compareMode && !sentFiles.length) {
        const cmpRes = await fetch(`${API}/api/chats/${chatId}/compare`, {
          method: "POST",
          headers: keyHeaders(chatId, { "Content-Type": "application/json" }),
          body: JSON.stringify({ content: text }),
        });
        if (!cmpRes.ok) {
          const errText = await cmpRes.text().catch(() => "");
          throw new Error(errText || "Compare request failed");
        }
        const cmpData = await cmpRes.json();
        setMessages((old) =>
          old.map((m) =>
            m.pending
              ? {
                  ...m,
                  pending: false,
                  content: cmpData.primary || "",
                  compare: { primary: cmpData.primary || "", secondary: cmpData.secondary || "" },
                }
              : m
          )
        );
        await refreshChats();
      } else {
        const res = await fetch(`${API}/api/chats/${chatId}/messages`, {
          method: "POST",
          headers: keyHeaders(chatId, { "Content-Type": "application/json" }),
          body: JSON.stringify({ content: text, web_search: webSearch, attachment_ids: sentFiles.map((f) => f.id) })
        });
        if (!res.ok || !res.body) throw new Error("AI request failed");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let answer = "";
        const patchLast = (patch) => setMessages((old) => {
          const copy = [...old];
          copy[copy.length - 1] = { ...copy[copy.length - 1], ...patch };
          return copy;
        });

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (!line.trim()) continue;
            const evt = JSON.parse(line);
            if (evt.type === "token") {
              answer += evt.content;
              patchLast({ content: answer });
            } else if (evt.type === "status") {
              patchLast({ stage: evt.stage });
            } else if (evt.type === "sources") {
              patchLast({ sources: evt.sources, stage: "thinking" });
            } else if (evt.type === "notice") {
              patchLast({ notice: evt.message, stage: "thinking" });
            } else if (evt.type === "error") {
              throw new Error(evt.message);
            }
          }
        }

        await refreshChats();
        setMessages((old) => old.map((m) => (m.pending ? { ...m, pending: false } : m)));
      }
    } catch (err) {
      setMessages((old) => old.filter((m) => !m.pending));
      setError(err.message || "Zenoxi couldn't get a reply. Try again.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const copyMessage = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 1500);
    } catch { /* ignore */ }
  };

  const activeChat = chats.find((chat) => chat.id === activeId);

  // Live sync: linked chats can get new messages from WhatsApp/Instagram.
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  useEffect(() => {
    if (!activeId || view !== "chat" || loading || !activeChat?.private) return undefined;
    const poll = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`${API}/api/chats/${activeId}/messages`, { headers: keyHeaders(activeId) });
        if (!res.ok) return;
        const fresh = await res.json();
        const current = messagesRef.current;
        if (fresh.length !== current.length || fresh.at(-1)?.content !== current.at(-1)?.content) {
          setMessages(fresh);
          refreshChats().catch(() => {});
        }
      } catch { /* offline: try again next tick */ }
    };
    const id = setInterval(poll, 4000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, view, loading, activeChat?.private]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? chats.filter((c) => c.title.toLowerCase().includes(q)) : chats;
  }, [chats, query]);
  const grouped = useMemo(() => groupChats(filtered), [filtered]);
  const expanded = sidebarOpen || isMobile;
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const orbState = loading ? (lastAssistant?.content ? "streaming" : "thinking") : "idle";
  const searching = loading && !lastAssistant?.content && lastAssistant?.stage === "searching";

  const displayChats = chatFilter === "tagged"
    ? filtered.filter((c) => taggedChatIds.includes(c.id))
    : filtered;
  const displayGrouped = useMemo(() => groupChats(displayChats), [displayChats]);

  const MODULE_META = {
    chat: { title: "AI Chatbot", plan: "Workspace" },
    agents: { title: "Website AI Chatbot", plan: chatbotLive ? "Live" : "Paused" },
    resume: {
      title: "Resume Builder",
      plan: resumeSubTab === "home" ? "Home" : resumeSubTab === "builder" ? "Guided" : "ATS",
    },
    jobs: { title: "Job Tracker", plan: "Soon" },
    docs: { title: "Documentation", plan: "Guides" },
    support: { title: "Support", plan: "Help" },
    privacy: { title: "Privacy Policy", plan: "Legal" },
    terms: { title: "Terms & Conditions", plan: "Legal" },
    settings: { title: "Settings", plan: "Workspace" },
    profile: { title: "Profile", plan: "Account" },
    whatsnew: { title: "What’s New", plan: "Changelog" },
    admin: { title: "Admin", plan: "Console" },
  };
  const activeModule = MODULE_META[view] || MODULE_META.chat;

  const centerHeading =
    view === "chat"
      ? chatTab === "api"
        ? "AI Chatbot · API & Custom Model"
        : activeChat?.title || "AI Chatbot · Conversations"
      : view === "agents"
      ? agentSubTab === "api"
        ? "Website AI Chatbot · API & Custom Model"
        : `Website AI Chatbot · ${agentSubTab.charAt(0).toUpperCase() + agentSubTab.slice(1)}`
      : view === "resume"
      ? resumeSubTab === "home"
        ? "Resume Builder · Home"
        : resumeSubTab === "api"
        ? "Resume Builder · API & Custom Model"
        : resumeSubTab === "builder"
        ? "Resume Builder · Guided Builder"
        : "Resume Builder · ATS Optimizer"
      : view === "jobs"
      ? "Job Tracker · Coming Soon"
      : view === "docs"
      ? "Documentation · Workspace Guides"
      : view === "settings"
      ? "Workspace · Settings"
      : view === "profile"
      ? "Account · Profile & Activity Tracker"
      : view === "whatsnew"
      ? "What’s New · Product Changelog"
      : view === "admin"
      ? `Admin · ${adminTab === "aws-free-tier" ? "AWS Free Tier" : adminTab.charAt(0).toUpperCase() + adminTab.slice(1)}`
      : activeModule.title;

  const mobileHeading = {
    chat: chatTab === "api" ? "API settings" : activeChat?.title || "AI Chatbot",
    agents: agentSubTab === "all" ? "Website chatbot" : agentSubTab === "api" ? "API settings" : centerHeading.split(" · ").pop(),
    resume: { home: "Resume Builder", api: "API settings", builder: "Guided Builder", tailor: "ATS tailoring" }[resumeSubTab],
    admin: centerHeading.split(" · ").pop(),
  }[view] || activeModule.title;

  if (view === "notfound") {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={null}>
          <NotFound404
            homeLabel="Back to Zenoxi"
            onGoHome={() => {
              window.history.pushState(null, "", `/${window.location.search}`);
              setView("chat");
            }}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app-shell indus-shell${railExpanded ? " is-rail-open" : ""}${sidebarOpen ? " is-sub-open" : " is-sub-closed"}`}>
        <AnimatePresence>
          {isMobile && sidebarOpen && (
            <motion.button
              key="backdrop"
              className="sidebar-backdrop"
              type="button"
              aria-label="Close workspace menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* Primary Left Rail (Fixed 66px slot; expands as overlay above 2nd sidebar on hover) */}
        <div className="indus-rail-slot">
          <aside
            className={`indus-rail${railExpanded ? " is-expanded" : ""}`}
            aria-label="Primary modules"
            onMouseEnter={() => { if (!isMobile) setRailExpanded(true); }}
            onMouseLeave={() => { if (!isMobile) setRailExpanded(false); }}
          >
          <div className="indus-rail-top">
            <div className="indus-rail-brand">
              <Orb size={34} state={orbState} />
              {railExpanded && (
                <span className="indus-rail-org">
                  <strong>{user.name || "Zenoxi"}</strong>
                  <em>Workspace</em>
                </span>
              )}
            </div>

            <nav className="indus-rail-nav">
              {[
                { id: "chat", label: "AI Chatbot", shortLabel: "Chat", Icon: MessageSquare },
                { id: "agents", label: "Website AI Chatbot", shortLabel: "Web Bot", Icon: Bot },
                { id: "resume", label: "Resume Builder", shortLabel: "Resume", Icon: FileText },
                { id: "jobs", label: "Job Tracker", shortLabel: "Jobs", Icon: BriefcaseLucide, soon: true },
                ...(user.is_admin ? [{ id: "admin", label: "Admin", shortLabel: "Admin", Icon: ShieldCheck }] : []),
              ].map(({ id, label, shortLabel, Icon, soon }) => (
                <button
                  key={id}
                  type="button"
                  className={`indus-rail-item${view === id ? " is-active" : ""}`}
                  onClick={() => {
                    setView(id);
                    if (!sidebarOpen && !isMobile) setSidebarOpen(true);
                  }}
                  title={label}
                  aria-label={label}
                  aria-current={view === id ? "page" : undefined}
                >
                  <Icon size={22} strokeWidth={1.85} aria-hidden="true" />
                  <span className="indus-rail-mobile-label">{shortLabel}</span>
                  {railExpanded && <span className="indus-rail-label">{label}</span>}
                  {railExpanded && soon && <em className="indus-soon-tag">Soon</em>}
                </button>
              ))}
            </nav>
          </div>

          <div className="indus-rail-bottom">
            <button
              type="button"
              className="indus-rail-user"
              onClick={() => setView("profile")}
              title={user.email}
              aria-label="Profile & Account"
            >
              <span className="indus-rail-avatar">
                {(profilePhoto || user.picture)
                  ? <img src={profilePhoto || user.picture} alt="" referrerPolicy="no-referrer" />
                  : (user.name || user.email).trim()[0]?.toUpperCase()}
              </span>
              {railExpanded && (
                <span className="indus-rail-user-meta">
                  <strong>{user.name || "Zenoxi User"}</strong>
                  <em>{user.email}</em>
                </span>
              )}
            </button>
            {railExpanded && (
              <button type="button" className="indus-rail-item" onClick={onSignOut} title="Logout">
                <LogOut size={18} aria-hidden="true" />
                <span className="indus-rail-label">Logout</span>
              </button>
            )}
          </div>
          </aside>
        </div>

        {/* Secondary Contextual Sidebar */}
        <aside
          id="conversation-sidebar"
          className={`indus-subside${isMobile && sidebarOpen ? " is-mobile-open" : ""}${!isMobile && !sidebarOpen ? " is-collapsed" : ""}`}
          aria-label={`${activeModule.title} navigation`}
          aria-hidden={!sidebarOpen}
          inert={!sidebarOpen ? true : undefined}
        >
          <div className="indus-subside-inner">
            <div className="indus-sub-head">
              <div className="indus-sub-title-row">
                <div>
                  <strong>{activeModule.title}</strong>
                  <span className="indus-plan-pill">{activeModule.plan}</span>
                </div>
                {isMobile && (
                  <button
                    className="indus-icon-btn"
                    type="button"
                    aria-label="Close sidebar"
                    onClick={() => setSidebarOpen(false)}
                  >
                    <X size={17} />
                  </button>
                )}
              </div>

              {view === "chat" && (
                <>
                  <button
                    className="indus-new-btn"
                    type="button"
                    onClick={() => { setChatTab("conversations"); newChat(); }}
                  >
                    <Plus size={15} aria-hidden="true" />
                    <span>New chat</span>
                    <kbd>⌘K</kbd>
                  </button>
                  <label className="indus-search">
                    <Search size={14} aria-hidden="true" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search chats…"
                      aria-label="Search chats"
                    />
                  </label>
                </>
              )}
            </div>

            <div className="indus-sub-scroll">
              {/* 1) AI CHATBOT CONTEXT */}
              {view === "chat" && (
                <>
                  <div className="indus-sub-group">
                    <span className="indus-sub-label">Workspace</span>
                    <button
                      type="button"
                      className={`indus-sub-link${chatTab === "conversations" && chatFilter === "all" ? " is-active" : ""}`}
                      onClick={() => { setChatTab("conversations"); setChatFilter("all"); }}
                    >
                      <MessageSquare size={15} /> <span>All Conversations</span>
                    </button>
                    <button
                      type="button"
                      className={`indus-sub-link${chatTab === "conversations" && chatFilter === "tagged" ? " is-active" : ""}`}
                      onClick={() => { setChatTab("conversations"); setChatFilter("tagged"); }}
                    >
                      <Tag size={15} /> <span>Tagged Chats</span>
                      <em className="indus-count">{taggedChatIds.length}</em>
                    </button>
                    <button
                      type="button"
                      className={`indus-sub-link${chatTab === "api" ? " is-active" : ""}`}
                      onClick={() => setChatTab("api")}
                    >
                      <KeyRound size={15} /> <span>API &amp; Custom Model</span>
                    </button>
                  </div>

                  {chatTab === "conversations" && (
                    <div className="indus-chat-list">
                      {displayGrouped.map(([label, list]) => (
                        <div className="indus-chat-group" key={label}>
                          <span className="indus-sub-label">{label}</span>
                          {list.map((chat) => {
                            const active = activeId === chat.id;
                            const isTagged = taggedChatIds.includes(chat.id);
                            return (
                              <div key={chat.id} className={`indus-chat-row${active ? " is-active" : ""}`}>
                                <button
                                  type="button"
                                  className="indus-chat-btn"
                                  onClick={() => { loadMessages(chat.id); if (isMobile) setSidebarOpen(false); }}
                                  onDoubleClick={() => renameChat(chat)}
                                  title={`${chat.title} (double-click to rename)`}
                                >
                                  <MessageSquare size={14} aria-hidden="true" />
                                  <span>{chat.title}</span>
                                </button>
                                <button
                                  type="button"
                                  className={`indus-mini-act${isTagged ? " is-tagged" : ""}`}
                                  aria-label={isTagged ? "Untag chat" : "Tag chat"}
                                  title={isTagged ? "Untag" : "Tag chat"}
                                  onClick={() => toggleChatTag(chat.id)}
                                >
                                  <Tag size={12} />
                                </button>
                                <button
                                  type="button"
                                  className="indus-mini-act"
                                  aria-label={`Delete ${chat.title}`}
                                  title="Delete chat"
                                  onClick={() => setDeleteTarget(chat)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                      {displayChats.length === 0 && (
                        <p className="indus-empty-note">
                          {chatFilter === "tagged" ? "No tagged chats yet." : "Your chats will appear here."}
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* 2) WEBSITE AI CHATBOT CRM CONTEXT */}
              {view === "agents" && (
                <>
                  {selectedAgent && (
                    <button
                      type="button"
                      className="indus-selected-agent"
                      onClick={() => {
                        if (agentSubTab === "all") setAgentSubTab("setup");
                        if (isMobile) setSidebarOpen(false);
                      }}
                    >
                      <div className="indus-selected-agent-meta">
                        <strong>{selectedAgent.name}</strong>
                        <span>{selectedAgent.business_name || "Website Agent"}</span>
                      </div>
                      <span className={`indus-selected-agent-pill${selectedAgent.is_published ? " is-live" : ""}`}>
                        {selectedAgent.is_published ? "Live" : "Draft"}
                      </span>
                    </button>
                  )}

                  <div className="indus-live-card">
                    <div>
                      <strong>Chatbot Status</strong>
                      <span>{chatbotLive ? "Live on site" : "Paused"}</span>
                    </div>
                    <button
                      type="button"
                      className={`indus-live-toggle${chatbotLive ? " is-live" : ""}`}
                      onClick={() => setChatbotLive((v) => !v)}
                    >
                      {chatbotLive ? <Pause size={12} /> : <Play size={12} />}
                      <span>{chatbotLive ? "Pause" : "Go Live"}</span>
                    </button>
                  </div>

                  <div className="indus-sub-group">
                    <button
                      type="button"
                      className={`indus-sub-link${agentSubTab === "all" ? " is-active" : ""}`}
                      onClick={() => { setAgentSubTab("all"); if (isMobile) setSidebarOpen(false); }}
                    >
                      <Bot size={15} /> <span>All Website AI Chatbots</span>
                    </button>
                  </div>

                  <div className="indus-sub-group">
                    <span className="indus-sub-label">Build &amp; Train</span>
                    {[
                      ["setup", "Setup", Wand2],
                      ["knowledge", "Knowledge", BookOpen],
                      ["customize", "Customize", Palette],
                      ["test", "Test Sandbox", MessageSquare],
                      ["install", "Install (1-Line)", Code2],
                    ].map(([key, label, Icon]) => (
                      <button
                        key={key}
                        type="button"
                        disabled={!selectedAgent}
                        title={!selectedAgent ? "Select or create a website AI agent first" : undefined}
                        className={`indus-sub-link${agentSubTab === key ? " is-active" : ""}`}
                        onClick={() => { setAgentSubTab(key); if (isMobile) setSidebarOpen(false); }}
                      >
                        <Icon size={15} /> <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="indus-sub-group">
                    <span className="indus-sub-label">CRM &amp; Operations</span>
                    {[
                      ["leads", "Leads Management", BriefcaseLucide],
                      ["inbox", "Unanswered Inbox", Inbox],
                      ["emails", "Emails Setup", Mail],
                      ["analytics", "Analytics", BarChart3],
                      ["api", "API & Custom Model", KeyRound],
                    ].map(([key, label, Icon]) => (
                      <button
                        key={key}
                        type="button"
                        disabled={!selectedAgent}
                        title={!selectedAgent ? "Select or create a website AI agent first" : undefined}
                        className={`indus-sub-link${agentSubTab === key ? " is-active" : ""}`}
                        onClick={() => { setAgentSubTab(key); if (isMobile) setSidebarOpen(false); }}
                      >
                        <Icon size={15} /> <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* 3) RESUME BUILDER CONTEXT */}
              {view === "resume" && (
                <>
                  <div className="indus-sub-group">
                    <button
                      type="button"
                      className={`indus-sub-link${resumeSubTab === "home" ? " is-active" : ""}`}
                      onClick={() => { setResumeSubTab("home"); if (isMobile) setSidebarOpen(false); }}
                    >
                      <Home size={15} /> <span>Home</span>
                    </button>
                  </div>

                  <div className="indus-sub-group">
                    <span className="indus-sub-label">ATS Resume Optimizer</span>
                    <button
                      type="button"
                      className={`indus-sub-link${resumeSubTab === "tailor" ? " is-active" : ""}`}
                      onClick={() => { setResumeSubTab("tailor"); if (isMobile) setSidebarOpen(false); }}
                    >
                      <FileText size={15} /> <span>ATS Match &amp; Tailoring</span>
                    </button>
                  </div>

                  <div className="indus-sub-group">
                    <span className="indus-sub-label">Resume Guided Builder</span>
                    <button
                      type="button"
                      className={`indus-sub-link${resumeSubTab === "builder" ? " is-active" : ""}`}
                      onClick={() => { setResumeSubTab("builder"); if (isMobile) setSidebarOpen(false); }}
                    >
                      <Layers size={15} /> <span>Guided Resume</span>
                    </button>
                  </div>

                  <div className="indus-sub-group">
                    <span className="indus-sub-label">Settings</span>
                    <button
                      type="button"
                      className={`indus-sub-link${resumeSubTab === "api" ? " is-active" : ""}`}
                      onClick={() => { setResumeSubTab("api"); if (isMobile) setSidebarOpen(false); }}
                    >
                      <KeyRound size={15} /> <span>API &amp; Custom Model</span>
                    </button>
                  </div>

                  <div className="indus-sub-group">
                    <span className="indus-sub-label">Recent Resumes</span>
                    {recentResumes.map((r) => (
                      <div key={r.id} className={`indus-chat-row indus-resume-row${resumeDeleteTarget?.id === r.id ? " is-confirming" : ""}`}>
                        <button
                          type="button"
                          className="indus-chat-btn"
                          onClick={() => openSaved(r)}
                          title={`${r.status === "in_progress" ? "Continue editing" : "Open"} ${r.title} (${r.mode})`}
                        >
                          {r.status === "in_progress" ? <FilePenLine size={14} aria-hidden="true" /> : <FileText size={14} aria-hidden="true" />}
                          <span className="indus-resume-title">{r.title || r.target_role || "Saved resume"}
                            <small>{[resumeTemplateLabel(r.resume?.template || r.workflow?.template), r.status === "in_progress" && "In progress", (r.updated_at || r.created_at) && new Date(/(Z|[+-]\d\d:\d\d)$/.test(r.updated_at || r.created_at) ? (r.updated_at || r.created_at) : `${r.updated_at || r.created_at}Z`).toLocaleDateString(undefined, { month: "short", day: "numeric" })].filter(Boolean).join(" · ")}</small>
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`indus-mini-act${r.tagged ? " is-tagged" : ""}`}
                          aria-label="Tag resume"
                          title="Tag resume"
                          onClick={() => toggleResumeTag(r.id)}
                        >
                          <Tag size={12} />
                        </button>
                        <button
                          type="button"
                          className="indus-mini-act"
                          aria-label="Delete resume"
                          title="Delete resume"
                          onClick={() => { setResumeDeleteError(""); setResumeDeleteTarget(resumeDeleteTarget?.id === r.id ? null : r); }}
                        >
                          <Trash2 size={12} />
                        </button>
                        {resumeDeleteTarget?.id === r.id && <div className="indus-resume-confirm" role="group" aria-label={`Confirm deleting ${r.title}`}>
                          <span>Delete this saved resume?</span>
                          <button type="button" className="indus-mini-act" disabled={resumeDeleting} onClick={() => deleteRecentResume(r)} aria-label={`Confirm delete ${r.title}`} title="Confirm delete">{resumeDeleting ? "…" : "Delete"}</button>
                          <button type="button" className="indus-mini-act" onClick={() => { setResumeDeleteTarget(null); setResumeDeleteError(""); }} aria-label="Cancel delete" title="Cancel">Cancel</button>
                        </div>}
                      </div>
                    ))}
                    {resumeDeleteError && <p className="indus-empty-note" role="alert">{resumeDeleteError}</p>}
                    {recentResumes.length === 0 && (
                      <p className="indus-empty-note">No saved resumes.</p>
                    )}
                  </div>
                </>
              )}

              {/* 4) JOB TRACKER CONTEXT */}
              {view === "jobs" && (
                <div className="indus-sub-group">
                  <span className="indus-sub-label">CRM Pipeline</span>
                  {["Saved", "Applied", "Interview", "Offer"].map((stage) => (
                    <div key={stage} className="indus-sub-link is-static">
                      <BriefcaseLucide size={14} /> <span>{stage}</span>
                      <em className="indus-soon-tag">Soon</em>
                    </div>
                  ))}
                </div>
              )}

              {/* 5) DOCUMENTATION CONTEXT */}
              {view === "docs" && (
                <>
                  <div className="indus-sub-group">
                    <span className="indus-sub-label">Documentation</span>
                    {[
                      { id: "quickstart", label: "Getting Started", icon: Sparkles },
                      { id: "ai-chatbot", label: "AI Chatbot", icon: MessageSquare },
                      { id: "website-chatbot", label: "Website AI Chatbot", icon: Bot },
                      { id: "resume-builder", label: "Resume Builder", icon: FileText },
                      { id: "messaging", label: "Messaging (/web)", icon: Layers },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        className={`indus-sub-link${activeDocId === id || activeDocId.startsWith(`${id}-`) ? " is-active" : ""}`}
                        onClick={() => { setActiveDocId(id); if (isMobile) setSidebarOpen(false); }}
                      >
                        <Icon size={15} /> <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="indus-sub-group">
                    <span className="indus-sub-label">Quick Reference</span>
                    {[
                      { id: "quickstart-api", label: "API & Custom Model", icon: KeyRound },
                      { id: "website-chatbot", label: "1-Line Embed Script", icon: Bot },
                      { id: "resume-builder-guided", label: "Guided Resume Builder", icon: FileText },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        className={`indus-sub-link${activeDocId === id ? " is-active" : ""}`}
                        onClick={() => { setActiveDocId(id); if (isMobile) setSidebarOpen(false); }}
                      >
                        <Icon size={15} /> <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {/* 6) SETTINGS CONTEXT */}
              {view === "settings" && (
                <div className="indus-sub-group">
                  <span className="indus-sub-label">Settings Sections</span>
                  {[
                    ["profile", "Profile & Name", User],
                    ["appearance", "Appearance & Theme", Palette],
                    ["models", "AI & Custom Models", KeyRound],
                    ["notifications", "Notifications & /web", Mail],
                    ["danger", "Privacy & Delete Account", ShieldCheck],
                  ].map(([sectionId, label, Icon]) => (
                    <button
                      key={sectionId}
                      type="button"
                      className={`indus-sub-link${settingsTab === sectionId ? " is-active" : ""}`}
                      onClick={() => {
                        setSettingsTab(sectionId);
                        if (isMobile) setSidebarOpen(false);
                      }}
                    >
                      <Icon size={15} /> <span>{label}</span>
                    </button>
                  ))}
                </div>
              )}
              {/* 7) PROFILE CONTEXT */}
              {view === "profile" && (
                <div className="indus-sub-group">
                  <span className="indus-sub-label">Account</span>
                  <button
                    type="button"
                    className="indus-sub-link is-active"
                    onClick={() => { if (isMobile) setSidebarOpen(false); }}
                  >
                    <User size={15} /> <span>Profile &amp; Activity</span>
                  </button>
                  <button
                    type="button"
                    className="indus-sub-link"
                    onClick={() => { setView("settings"); if (isMobile) setSidebarOpen(false); }}
                  >
                    <Settings size={15} /> <span>Workspace Settings</span>
                  </button>
                </div>
              )}
              {/* 8) WHATS NEW CONTEXT */}
              {view === "whatsnew" && (
                <div className="indus-sub-group">
                  <span className="indus-sub-label">Release Categories</span>
                  {[
                    ["All", "All Releases", Sparkles],
                    ["AI Chatbot", "AI Chatbot", MessageSquare],
                    ["Website AI Chatbot", "Website AI Chatbot", Bot],
                    ["Resume Builder", "Resume Builder", FileText],
                    ["Messaging", "Messaging (/web)", Layers],
                  ].map(([cat, label, Icon]) => (
                    <button
                      key={cat}
                      type="button"
                      className={`indus-sub-link${whatsNewFilter === cat ? " is-active" : ""}`}
                      onClick={() => {
                        setWhatsNewFilter(cat);
                        if (isMobile) setSidebarOpen(false);
                      }}
                    >
                      <Icon size={15} /> <span>{label}</span>
                    </button>
                  ))}
                </div>
              )}
              {/* 9) LEGAL CONTEXT */}
              {(view === "privacy" || view === "terms") && (
                <div className="indus-sub-group">
                  <span className="indus-sub-label">Legal &amp; Policies</span>
                  <button
                    type="button"
                    className={`indus-sub-link${view === "privacy" ? " is-active" : ""}`}
                    onClick={() => { setView("privacy"); if (isMobile) setSidebarOpen(false); }}
                  >
                    <ShieldCheck size={15} /> <span>Privacy Policy</span>
                  </button>
                  <button
                    type="button"
                    className={`indus-sub-link${view === "terms" ? " is-active" : ""}`}
                    onClick={() => { setView("terms"); if (isMobile) setSidebarOpen(false); }}
                  >
                    <FileText size={15} /> <span>Terms &amp; Conditions</span>
                  </button>
                </div>
              )}

              {/* 10) ADMIN CONTEXT */}
              {view === "admin" && user.is_admin && (
                <>
                  <div className="indus-sub-group">
                    <span className="indus-sub-label">Core Operations</span>
                    {[
                      ["overview", "Overview", LayoutDashboard],
                      ["users", "Users", Users],
                      ["agents", "Agents", Bot],
                      ["emails", "Emails", Mail],
                      ["feedback", "Feedback & Support", Inbox],
                    ].map(([key, label, Icon]) => (
                      <button
                        key={key}
                        type="button"
                        className={`indus-sub-link${adminTab === key ? " is-active" : ""}`}
                        onClick={() => {
                          setAdminTab(key);
                          if (isMobile) setSidebarOpen(false);
                        }}
                      >
                        <Icon size={15} /> <span>{label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="indus-sub-group">
                    <span className="indus-sub-label">Modules &amp; Controls</span>
                    {[
                      ["resumes", "Resume & ATS", FileText],
                      ["messaging", "Messaging (/web)", Globe],
                      ["flags", "Feature Flags", SlidersHorizontal],
                      ["quotas", "Quotas & Limits", BarChart3],
                      ["models", "Model Routing", Sparkles],
                    ].map(([key, label, Icon]) => (
                      <button
                        key={key}
                        type="button"
                        className={`indus-sub-link${adminTab === key ? " is-active" : ""}`}
                        onClick={() => {
                          setAdminTab(key);
                          if (isMobile) setSidebarOpen(false);
                        }}
                      >
                        <Icon size={15} /> <span>{label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="indus-sub-group">
                    <span className="indus-sub-label">Infrastructure</span>
                    {[
                      ["moderation", "Abuse & Moderation", AlertCircle],
                      ["compliance", "Compliance & DPDP", Trash2],
                      ["audit", "Audit Log", ShieldCheck],
                      ["system", "System", Server],
                      ["aws-free-tier", "AWS Free Tier", Clock],
                    ].map(([key, label, Icon]) => (
                      <button
                        key={key}
                        type="button"
                        className={`indus-sub-link${adminTab === key ? " is-active" : ""}`}
                        onClick={() => {
                          setAdminTab(key);
                          if (isMobile) setSidebarOpen(false);
                        }}
                      >
                        <Icon size={15} /> <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Secondary Sidebar Bottom Utilities */}
            <div className="indus-sub-foot">
              <button
                type="button"
                className={`indus-foot-link${view === "whatsnew" ? " is-active" : ""}`}
                onClick={() => { setView("whatsnew"); if (isMobile) setSidebarOpen(false); }}
              >
                <Sparkles size={14} /> <span>What’s new</span>
                <em className="indus-new-pill">New</em>
              </button>
              <button
                type="button"
                className="indus-foot-link"
                onClick={() => {
                  setView("docs");
                  if (isMobile) setSidebarOpen(false);
                }}
              >
                <BookOpen size={14} /> <span>Documentation</span>
              </button>
              <button
                type="button"
                className="indus-foot-link"
                onClick={() => { setUtilModal("support"); if (isMobile) setSidebarOpen(false); }}
              >
                <LifeBuoy size={14} /> <span>Support</span>
              </button>
              <button
                type="button"
                className={`indus-foot-link${view === "settings" ? " is-active" : ""}`}
                onClick={() => { setView("settings"); if (isMobile) setSidebarOpen(false); }}
              >
                <Settings size={14} /> <span>Settings</span>
              </button>
              <button
                type="button"
                className="indus-foot-link"
                onClick={() => {
                  window.open("/privacy", "_blank", "noopener,noreferrer");
                  if (isMobile) setSidebarOpen(false);
                }}
              >
                <ShieldCheck size={14} /> <span>Privacy Policy</span>
                <ExternalLink size={13} className="indus-foot-ext" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="indus-foot-link"
                onClick={() => {
                  window.open("/terms", "_blank", "noopener,noreferrer");
                  if (isMobile) setSidebarOpen(false);
                }}
              >
                <FileText size={14} /> <span>Terms &amp; Conditions</span>
                <ExternalLink size={13} className="indus-foot-ext" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>

        <main
          className="main-panel"
          onDragEnter={onDragEnter}
          onDragOver={(event) => { if (dragging) event.preventDefault(); }}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          <AnimatePresence>
            {dragging && (
              <motion.div
                className="drop-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.div
                  className="drop-card"
                  initial={{ scale: 0.9, y: 10 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.95 }}
                  transition={spring}
                >
                  <motion.span
                    className="drop-icon"
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <Upload size={26} />
                  </motion.span>
                  <strong>Drop files to add them</strong>
                  <span>PDF, Word, TXT, Markdown, CSV, JSON or code · up to 10 MB</span>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
          <header className="topbar indus-topbar">
            <div className="indus-topbar-left">
              <button
                className="indus-icon-btn"
                type="button"
                aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
                aria-expanded={sidebarOpen}
                aria-controls="conversation-sidebar"
                onClick={() => setSidebarOpen((v) => !v)}
              >
                {isMobile ? <Menu size={19} /> : sidebarOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
              </button>
              <span className="indus-crumb">
                <span>{activeModule.title}</span>
                <ChevronRight size={13} aria-hidden="true" />
              </span>
            </div>

            <div className="indus-topbar-center">
              <span className="current-chat-title" title={centerHeading}>{isMobile ? mobileHeading : centerHeading}</span>
            </div>

            <div className="topbar-actions">
              <button
                type="button"
                className="indus-feedback-btn"
                onClick={() => setCmdOpen(true)}
                aria-label="Command palette" title="Command Palette (⌘K)"
              >
                <Command size={14} aria-hidden="true" />
                <span>⌘K</span>
              </button>
              <button
                type="button"
                className="indus-feedback-btn"
                aria-label="Feedback"
                onClick={() => setFeedbackOpen(true)}
              >
                <MessageSquare size={14} aria-hidden="true" />
                <span>Feedback</span>
              </button>
              {view === "chat" && activeId && (
                <ContinueOn
                  api={API}
                  chatId={activeId}
                  channels={activeChat?.channels}
                  onLinked={() => refreshChats().catch(() => {})}
                />
              )}
              <AnimatePresence>
                {loading && view === "chat" && (
                  <motion.div
                    className="live-chip"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                  >
                    <span className="eq"><i /><i /><i /><i /></span>
                    {searching ? "Searching" : orbState === "thinking" ? "Thinking" : "Writing"}
                  </motion.div>
                )}
              </AnimatePresence>
              <motion.button
                className="icon-btn theme-toggle"
                type="button"
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
                title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
                whileTap={{ scale: 0.88 }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={theme}
                    initial={{ rotate: -120, opacity: 0, scale: 0.5 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 120, opacity: 0, scale: 0.5 }}
                    transition={{ duration: 0.25 }}
                    style={{ display: "grid" }}
                  >
                    {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            </div>
          </header>

          {view === "whatsnew" ? (
            <section className="conversation tool-view">
              <DashboardWhatsNewPage
                filter={whatsNewFilter}
                onFilterChange={setWhatsNewFilter}
                onOpenModule={(target) => setView(target)}
              />
            </section>
          ) : view === "profile" ? (
            <section className="conversation tool-view">
              <DashboardProfilePage
                user={user}
                customPhoto={profilePhoto}
                onPhotoChange={setProfilePhoto}
                onSignOut={onSignOut}
                onOpenModule={(target) => setView(target)}
              />
            </section>
          ) : view === "settings" ? (
            <section className="conversation tool-view">
              <DashboardSettingsPage
                user={user}
                theme={theme}
                activeSection={settingsTab}
                onToggleTheme={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
                onSignOut={onSignOut}
                onOpenModule={(target) => {
                  setView(target);
                  if (target === "chat") setChatTab("api");
                  if (target === "agents") setAgentSubTab("api");
                  if (target === "resume") setResumeSubTab("api");
                }}
              />
            </section>
          ) : view === "docs" ? (
            <section className="conversation tool-view">
              {activeDocId === "quickstart" && (
                <WorkspaceBanner kind="docs" title="Get started with Zenoxi"
                  description="Explore the guides or jump straight to your first chatbot or resume.">
                  <button type="button" onClick={() => setActiveDocId("website-chatbot")}>Website chatbot guide</button>
                  <button type="button" onClick={() => setActiveDocId("resume-builder-guided")}>Resume guide</button>
                </WorkspaceBanner>
              )}
              <DashboardDocsPage
                activeDocId={activeDocId}
                onSelectDoc={setActiveDocId}
                onOpenModule={(target) => setView(target)}
              />
            </section>
          ) : view === "support" ? (
            <section className="conversation tool-view">
              <DashboardSupportPage />
            </section>
          ) : view === "privacy" || view === "terms" ? (
            <section className="conversation tool-view">
              <DashboardLegalPage
                kind={view}
                onSelectKind={(k) => setView(k)}
              />
            </section>
          ) : view === "jobs" ? (
            <section className="conversation tool-view">
              <JobTrackerComingSoon onResume={() => { setResumeSubTab("home"); setView("resume"); }} />
            </section>
          ) : view === "chat" && chatTab === "api" ? (
            <section className="conversation tool-view">
              <ApiModelSettingsPanel
                key="chat" scope="chat"
                title="AI Chatbot · API & Custom Model"
                subtitle="Configure your own OpenAI, Gemini, Anthropic, or OpenRouter key for AI Chat."
              />
            </section>
          ) : view === "agents" && agentSubTab === "api" ? (
            <section className="conversation tool-view">
              <ApiModelSettingsPanel
                key="agents" scope="agents"
                title="Website AI Chatbot · API & Custom Model"
                subtitle="Use your own LLM API key for higher limits and custom visitor responses."
              />
            </section>
          ) : view === "resume" && resumeSubTab === "home" ? (
            <section className="conversation tool-view">
              <ResumeHome api={API} resumes={recentResumes} loading={resumesLoading}
                error={resumesError} retry={refreshResumeHistory} onSelect={setResumeSubTab}
                onOpen={openSaved} onDelete={deleteRecentResume} />
            </section>
          ) : view === "resume" && resumeSubTab === "api" ? (
            <section className="conversation tool-view">
              <ApiModelSettingsPanel
                key="resume" scope="resume"
                title="Resume Builder · API & Custom Model"
                subtitle="Choose your preferred model for ATS analysis, bullet rewriting, and JSON export."
              />
            </section>
          ) : view === "resume" ? (
            <section className="conversation tool-view">
              <Suspense fallback={null}>
                <ResumeTool
                  api={API}
                  externalView={resumeSubTab === "builder" ? "builder" : "tailor"}
                  onViewChange={(v) => setResumeSubTab(v)}
                  savedItem={savedItem} onOpened={() => setSavedItem(null)}
                  onHistorySaved={refreshResumeHistory}
                />
              </Suspense>
            </section>
          ) : view === "agents" ? (
            <section className="conversation tool-view">
              <Suspense fallback={null}>
                <AgentStudio
                  apiBase={API}
                  onError={setError}
                  externalTab={agentSubTab}
                  onTabChange={(t) => setAgentSubTab(t)}
                  selectedAgent={selectedAgent}
                  onSelectAgent={setSelectedAgent}
                />
              </Suspense>
            </section>
          ) : view === "admin" && user.is_admin ? (
            <section className="conversation tool-view">
              <Suspense fallback={null}>
                {adminTab === "overview" && (
                  <WorkspaceBanner kind="admin" title="Workspace overview"
                    description="Review usage, manage accounts and follow up on support requests.">
                    <button type="button" onClick={() => setAdminTab("users")}>Manage users</button>
                    <button type="button" onClick={() => setAdminTab("feedback")}>Feedback &amp; support</button>
                  </WorkspaceBanner>
                )}
                <AdminPanel
                  apiBase={API}
                  onError={setError}
                  externalTab={adminTab}
                  onTabChange={setAdminTab}
                />
              </Suspense>
            </section>
          ) : (<>
          <section className="conversation" ref={scrollRef} onScroll={onScroll}>
            <AnimatePresence mode="wait" initial={false}>
              {messages.length === 0 ? (
                <motion.div
                  key="welcome"
                  exit={{ opacity: 0, y: -20, filter: "blur(8px)" }}
                  transition={{ duration: 0.25 }}
                >
                  <Welcome name={user.name}
                    onPick={(text) => { setInput(text); inputRef.current?.focus(); }} />
                </motion.div>
              ) : (
                <motion.div
                  key={`list-${activeId}`}
                  className="message-list"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <AnimatePresence initial={false}>
                    {messages.map((message) => {
                      const isAssistant = message.role === "assistant";
                      const isLive = message === lastAssistant && loading;
                      return (
                        <motion.article
                          key={message.id}
                          layout="position"
                          className={`message-row ${message.role}`}
                          initial={{ opacity: 0, y: 18, scale: 0.98, filter: "blur(6px)" }}
                          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={softSpring}
                        >
                          {isAssistant && (
                            <div className="avatar">
                              <Orb size={34} still={!isLive} state={isLive ? orbState : "idle"} />
                            </div>
                          )}
                          <div className="message-content">
                            {isAssistant && (
                              <div className="message-author">
                                Zenoxi
                                {message.channel && message.channel !== "web" && <span className={`via via-${message.channel}`}>via {message.channel === "whatsapp" ? "WhatsApp" : "Instagram"}</span>}
                              </div>
                            )}
                            {message.pending && !message.content ? (
                              <div className="thinking">
                                {message.stage === "searching" && <Globe size={15} className="thinking-globe" />}
                                <span className="shimmer">
                                  {message.stage === "searching" ? "Searching the web" : message.sources?.length ? `Reading ${message.sources.length} sources` : "Thinking"}
                                </span>
                                <span className="dots">
                                  {[0, 1, 2].map((i) => (
                                    <motion.i
                                      key={i}
                                      animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }}
                                      transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                                    />
                                  ))}
                                </span>
                              </div>
                            ) : isAssistant && message.compare ? (
                              <div className="compare-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
                                <div className="compare-card" style={{ border: "1px solid var(--border, rgba(113,113,122,0.22))", borderRadius: 12, padding: 12 }}>
                                  <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.65, marginBottom: 6 }}>Response A (Focused · T=0.3)</div>
                                  <Markdown streaming={false} sources={message.sources}>{message.compare.primary}</Markdown>
                                </div>
                                <div className="compare-card" style={{ border: "1px solid var(--border, rgba(113,113,122,0.22))", borderRadius: 12, padding: 12 }}>
                                  <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.65, marginBottom: 6 }}>Response B (Creative · T=0.7)</div>
                                  <Markdown streaming={false} sources={message.sources}>{message.compare.secondary}</Markdown>
                                </div>
                              </div>
                            ) : isAssistant ? (
                              <Markdown streaming={isLive} sources={message.sources}>{message.content}</Markdown>
                            ) : (
                              <div className="user-stack">
                                {message.attachments?.length > 0 && (
                                  <div className="bubble-files">
                                    {message.attachments.map((file) => (
                                      <AttachmentChip key={file.id} item={{ ...file, status: "ready" }} compact />
                                    ))}
                                  </div>
                                )}
                                <p className="user-bubble">{message.content}</p>
                                {message.channel && message.channel !== "web" && (
                                  <span className={`via via-${message.channel}`}>sent from {message.channel === "whatsapp" ? "WhatsApp" : "Instagram"}</span>
                                )}
                              </div>
                            )}
                            {isAssistant && message.notice && (
                              <p className="message-notice"><Info size={13} /> {message.notice}</p>
                            )}
                            {isAssistant && message.sources?.length > 0 && <Sources sources={message.sources} />}
                            {isAssistant && message.content && !isLive && (
                              <motion.div className="message-actions" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                <button className="copy-btn" type="button" onClick={() => copyMessage(message.content, message.id)}>
                                  <AnimatePresence mode="wait" initial={false}>
                                    <motion.span
                                      key={copied === message.id ? "y" : "n"}
                                      initial={{ scale: 0.4, opacity: 0 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      exit={{ scale: 0.4, opacity: 0 }}
                                      style={{ display: "grid" }}
                                    >
                                      {copied === message.id ? <Check size={14} /> : <Copy size={14} />}
                                    </motion.span>
                                  </AnimatePresence>
                                  {copied === message.id ? "Copied" : "Copy"}
                                </button>
                                <button className="copy-btn" type="button" onClick={() => toggleSpeak(message.content, message.id)} title="Read aloud">
                                  {speakingId === message.id ? <Square size={13} /> : <Volume2 size={14} />}
                                  {speakingId === message.id ? "Stop" : "Listen"}
                                </button>
                                <button className="copy-btn" type="button" onClick={() => setCanvasArtifact({ title: activeChat?.title || "Canvas Preview", content: message.content })} title="Open in Canvas">
                                  <Columns2 size={14} /> Canvas
                                </button>
                              </motion.div>
                            )}
                          </div>
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          <AnimatePresence>
            {!atBottom && messages.length > 0 && (
              <motion.button
                className="jump-btn"
                type="button"
                aria-label="Jump to latest message"
                initial={{ opacity: 0, y: 12, scale: 0.8 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.8 }}
                onClick={() => scrollToBottom()}
              >
                <ArrowDown size={16} />
              </motion.button>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {error && (
              <motion.div
                className="error-banner"
                role="alert"
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={spring}
              >
                <AlertCircle size={17} />
                <span>{error}</span>
                <button type="button" aria-label="Dismiss error" onClick={() => setError("")}><X size={15} /></button>
              </motion.div>
            )}
          </AnimatePresence>

          <form className="composer-wrap" onSubmit={send}>
            {(listening || notice) && <div className="dictation-status" role="status">
              {listening ? "Listening… Tap the microphone to stop." : notice}
            </div>}
            {input.startsWith("/") && !input.includes(" ") && (
              <div className="slash-popover" role="listbox" aria-label="Slash commands">
                {SLASH_PROMPTS.filter((s) => s.cmd.startsWith(input.toLowerCase())).map((s) => (
                  <button
                    key={s.cmd}
                    type="button"
                    className="slash-item"
                    onClick={() => {
                      setInput(s.template);
                      inputRef.current?.focus();
                    }}
                  >
                    <strong>{s.cmd}</strong>
                    <span>{s.desc}</span>
                  </button>
                ))}
              </div>
            )}
            <motion.div
              className={`composer ${loading ? "is-loading" : ""}`}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...softSpring, delay: 0.2 }}
            >
              <div className="composer-inner">
                <AnimatePresence initial={false}>
                  {attachments.length > 0 && (
                    <motion.div
                      className="composer-files"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                    >
                      <AnimatePresence initial={false}>
                        {attachments.map((item) => (
                          <AttachmentChip key={item.key} item={item} onRemove={() => removeAttachment(item)} />
                        ))}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </AnimatePresence>
                <ChatAttachments buttonRef={attachButton} disabled={loading} onFiles={uploadFiles} />
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => { cancelDictation(); setInput(e.target.value); }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  placeholder={readyFiles.length ? "Ask about your file…" : webSearch ? "Search the web…" : "Message Zenoxi…"}
                  aria-label="Message Zenoxi"
                  rows={1}
                  disabled={loading}
                />
                <motion.button
                  className={`web-toggle chat-mic${listening ? " is-on" : ""}`}
                  type="button"
                  onClick={toggleDictation}
                  disabled={loading}
                  aria-pressed={listening}
                  aria-label={listening ? "Stop voice input" : "Voice input"}
                  title={listening ? "Stop dictation" : "Dictate with microphone"}
                  whileTap={{ scale: 0.92 }}
                >
                  {listening ? <MicOff size={15} /> : <Mic size={15} />}
                </motion.button>
                <motion.button
                  className="send-btn"
                  type="submit"
                  aria-label="Send message"
                  title="Send message"
                  disabled={!canSend}
                  whileHover={canSend ? { scale: 1.06 } : undefined}
                  whileTap={canSend ? { scale: 0.9, rotate: -8 } : undefined}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={loading ? "load" : "send"}
                      initial={{ y: 12, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -12, opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      style={{ display: "grid" }}
                    >
                      {loading ? <LoaderCircle size={18} className="spin" /> : <ArrowUp size={19} strokeWidth={2.4} />}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
                <div className="chat-options">
                  <motion.button
                    type="button"
                    className={`web-toggle ${webSearch ? "on" : ""}`}
                    aria-pressed={webSearch}
                    aria-label="Search the web for answers"
                    title={webSearch ? "Web search on: answers use live results" : "Web search off"}
                    onClick={() => setWebSearch((v) => !v)}
                    whileTap={{ scale: 0.92 }}
                    layout
                  >
                    <motion.span
                      style={{ display: "grid" }}
                      animate={webSearch ? { rotate: 360 } : { rotate: 0 }}
                      transition={webSearch ? { duration: 8, repeat: Infinity, ease: "linear" } : { duration: 0.3 }}
                    >
                      <Globe size={16} />
                    </motion.span>
                    <span className="web-label">Web</span>
                  </motion.button>
                  <motion.button
                    className={`web-toggle${compareMode ? " is-on" : ""}`}
                    type="button"
                    onClick={() => setCompareMode((v) => !v)}
                    aria-pressed={compareMode}
                    aria-label="Compare two models"
                    title="Compare models side-by-side"
                    whileTap={{ scale: 0.92 }}
                  >
                    <Columns2 size={15} />
                    <span className="web-label">Compare</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
            <p className="disclaimer">
              <span><kbd>Enter</kbd> to send · <kbd>Shift</kbd>+<kbd>Enter</kbd> for a new line</span>
              <span className="disclaimer-sep">·</span>
              <span>Check important details before relying on them.</span>
            </p>
          </form>
          </>)}
        </main>

        <AnimatePresence>
          {deleteTarget && (
            <motion.div
              className="modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null); }}
            >
              <motion.div
                className="delete-dialog"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-dialog-title"
                aria-describedby="delete-dialog-description"
                initial={{ opacity: 0, y: 30, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 20, scale: 0.95 }}
                transition={spring}
              >
                <motion.div
                  className="delete-dialog-icon"
                  initial={{ rotate: -20, scale: 0.6 }}
                  animate={{ rotate: [0, -12, 10, -6, 0], scale: 1 }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                >
                  <Trash2 size={20} />
                </motion.div>
                <h2 id="delete-dialog-title">Delete this chat?</h2>
                <p id="delete-dialog-description">“{deleteTarget.title}” will be permanently deleted.</p>
                <div className="delete-dialog-actions">
                  <button className="dialog-cancel" type="button" autoFocus onClick={() => setDeleteTarget(null)}>Cancel</button>
                  <button className="dialog-delete" type="button" onClick={removeChat}>Delete chat</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {announcement && (
            <FeatureAnnouncement
              key={announcement}
              mode={announcement}
              onDismiss={() => finishAnnouncement()}
              onTry={(targetView) => finishAnnouncement(targetView)}
            />
          )}
        </AnimatePresence>

        <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
        <FooterUtilityModal
          modal={utilModal}
          user={user}
          onClose={() => setUtilModal(null)}
          onSignOut={onSignOut}
        />
        {activeIntroFeature && (
          <FeatureIntroModal
            featureKey={activeIntroFeature}
            onClose={() => dismissFeatureIntro(activeIntroFeature)}
          />
        )}
        <CommandPaletteModal
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          onNavigate={(id) => setView(id)}
          isAdmin={Boolean(user?.is_admin)}
        />
        {canvasArtifact && (
          <div className="modal-backdrop ld-drawer-bg" role="dialog" aria-modal="true" aria-label="Canvas preview" onClick={(e) => { if (e.target === e.currentTarget) setCanvasArtifact(null); }}>
            <aside className="ld-drawer canvas-drawer">
              <div className="ld-drawer-head">
                <div>
                  <span className="fi-eyebrow">Canvas Artifact</span>
                  <h3>{canvasArtifact.title}</h3>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="rt-ghost" onClick={() => copyMessage(canvasArtifact.content, "canvas")}>
                    <Copy size={14} /> {copied === "canvas" ? "Copied" : "Copy"}
                  </button>
                  <button type="button" className="icon-btn" aria-label="Close canvas" onClick={() => setCanvasArtifact(null)}>
                    <X size={16} />
                  </button>
                </div>
              </div>
              <div className="canvas-drawer-body">
                <Markdown>{canvasArtifact.content}</Markdown>
              </div>
            </aside>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}

export default App;
