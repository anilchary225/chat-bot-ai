import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  Bot,
  Check,
  Code2,
  Copy,
  FileSpreadsheet,
  FileText,
  Globe,
  KeyRound,
  Languages,
  Mail,
  MessageCircle,
  MessageSquare,
  Palette,
  Play,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import MaskedLinesReveal from "./MaskedLinesReveal";
import LuminousType from "./LuminousType";

const BRAND_COLORS = [
  { id: "ember", label: "Ember", hex: "#ff6a2b" },
  { id: "indigo", label: "Indigo", hex: "#4f46e5" },
  { id: "teal", label: "Teal", hex: "#0f766e" },
  { id: "rose", label: "Rose", hex: "#db2777" },
  { id: "obsidian", label: "Obsidian", hex: "#18181b" },
];

const BRAND_MARKS = [
  { id: "logo", label: "Brand Logo", token: "Z" },
  { id: "spark", label: "✦ Symbol", token: "✦" },
  { id: "bolt", label: "⚡ Emoji", token: "⚡" },
  { id: "bot", label: "🤖 Emoji", token: "🤖" },
  { id: "wave", label: "👋 Emoji", token: "👋" },
];

const WIDGET_SIZES = [
  { id: "sm", label: "S", width: 256 },
  { id: "md", label: "M", width: 292 },
  { id: "lg", label: "L", width: 326 },
];

const LANGUAGES = {
  en: {
    code: "EN",
    name: "English",
    greeting: "Hi! Ask anything about our services, pricing, or docs.",
    q1: "What plans do you offer?",
    a1: "Starter ($29/mo) & Pro ($79/mo) include full website scratch indexing, custom docs, and 1-line embed.",
    q2: "Send an inquiry",
    inquirySent: "Inquiry saved to Leads! Our team received your email preview.",
  },
  hi: {
    code: "HI",
    name: "हिन्दी",
    greeting: "नमस्ते! हमारी सेवाओं, प्राइसिंग या डॉक्स के बारे में पूछें।",
    q1: "आपके प्लान क्या हैं?",
    a1: "Starter ($29/mo) और Pro ($79/mo) में वेबसाइट इंडेक्सिंग, डॉक्स और 1-लाइन एम्बेड शामिल है।",
    q2: "इंक्वायरी भेजें",
    inquirySent: "लीड सेव हो गई! हमारी टीम को आपका संदेश मिल गया है।",
  },
  es: {
    code: "ES",
    name: "Español",
    greeting: "¡Hola! Pregunta sobre precios, servicios o documentos.",
    q1: "¿Qué planes ofrecen?",
    a1: "Starter ($29/mes) y Pro ($79/mes) incluyen rastreo completo de tu web y widget en 1 línea.",
    q2: "Enviar consulta",
    inquirySent: "¡Consulta guardada en Leads! Te responderemos pronto.",
  },
  fr: {
    code: "FR",
    name: "Français",
    greeting: "Bonjour ! Posez vos questions sur nos offres ou documents.",
    q1: "Quels sont vos tarifs ?",
    a1: "Starter (29 $/mois) et Pro (79 $/mois) incluent l’indexation web et l’intégration en 1 ligne.",
    q2: "Envoyer une demande",
    inquirySent: "Demande enregistrée dans Leads !",
  },
};

const ADMIN_COMMANDS = [
  {
    cmd: "Crawl https://lumina.studio from scratch",
    reply: "Crawled 42 pages from scratch & indexed Pricing, Docs, and Services.",
    badge: "Website Scratch: 42 pages",
  },
  {
    cmd: "Train on Service-Catalog-2026.pdf",
    reply: "Parsed Service-Catalog-2026.pdf (18 chunks). Sample test accuracy: 98%.",
    badge: "Doc Trained",
  },
  {
    cmd: "Route unanswered questions to management@lumina.studio",
    reply: "Escalation rule active. Unanswered visitor queries now alert Management.",
    badge: "Management Escalation On",
  },
  {
    cmd: "Use custom OpenAI / Gemini API key",
    reply: "Switched to your custom LLM API key with fallback guardrails enabled.",
    badge: "Own LLM API Active",
  },
];

const SAMPLE_LEADS = [
  {
    name: "Aarav Mehta",
    email: "aarav@northstar.io",
    phone: "+91 98••• ••120",
    topic: "Enterprise plan & custom LLM API",
    lang: "EN",
    status: "New Lead",
  },
  {
    name: "Sofia Alvarez",
    email: "sofia@atelier-sol.es",
    phone: "+34 61••• ••310",
    topic: "Multi-language widget setup",
    lang: "ES",
    status: "Follow-up Ready",
  },
  {
    name: "Riya Kapoor",
    email: "riya@craftlane.in",
    phone: "+91 99••• ••819",
    topic: "Document training + WhatsApp",
    lang: "HI",
    status: "Exported",
  },
];

const MAIL_TEMPLATES = [
  {
    id: "welcome",
    name: "Inquiry Follow-Up",
    subject: "Thanks for reaching out to Lumina Studio, {{name}}",
    body: "Hi {{name}},\n\nThanks for asking about \"{{topic}}\". Our team reviewed your inquiry and attached our 2026 overview.\n\nReply here or book a 15-min call anytime.",
  },
  {
    id: "pricing",
    name: "Custom Quote & PDF",
    subject: "Your custom Lumina Studio quote",
    body: "Hi {{name}},\n\nHere is the tailored breakdown for \"{{topic}}\" based on your website size and custom LLM preferences.\n\nLet us know if you'd like a live walkthrough!",
  },
];

const WINDOW_TABS = [
  { id: "website", label: "Live Website", Icon: Globe },
  { id: "admin", label: "Admin Chat & Docs", Icon: Bot },
  { id: "leads", label: "Leads, Mail & WhatsApp", Icon: Mail },
  { id: "install", label: "Analytics & 1-Line Code", Icon: BarChart3 },
];

/**
 * Interactive macOS Showcase for /website-agent:
 * Demonstrates the live website chatbot with animated mouse cursor clicks,
 * brand customization (colors, logo/emojis/symbols, size), language switcher,
 * chat-only admin dashboard, document & website-scratch training,
 * leads Excel export, email/WhatsApp preview-before-send, BYOK LLM API,
 * unanswered management escalation, analytics, and 1-line embed code.
 */
export default function WebsiteAgentLiveDemo({ embedded = false }) {
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, { once: true, amount: 0.12 });
  const reduce = useReducedMotion();

  const [activeTab, setActiveTab] = useState("website");

  // Brand customization state
  const [brandColor, setBrandColor] = useState(BRAND_COLORS[0].hex);
  const [brandMark, setBrandMark] = useState(BRAND_MARKS[0]);
  const [widgetSize, setWidgetSize] = useState(WIDGET_SIZES[1]);
  const [lang, setLang] = useState("en");

  // Live website chatbot & simulated mouse state
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [showInquiry, setShowInquiry] = useState(false);
  const [chatThread, setChatThread] = useState([]);
  const [autoPlaying, setAutoPlaying] = useState(true);
  const [cursorStep, setCursorStep] = useState(0); // 0=idle, 1=hover launcher, 2=click launcher, 3=click q1, 4=click inquiry
  const [clickPulse, setClickPulse] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  // Admin Chat & Docs state
  const [adminMessages, setAdminMessages] = useState([
    {
      role: "admin",
      text: "Crawl https://lumina.studio from scratch",
    },
    {
      role: "ai",
      text: "Crawled 42 pages from scratch & indexed Pricing, Docs, and Services.",
    },
  ]);
  const [adminInput, setAdminInput] = useState("");
  const [customLlm, setCustomLlm] = useState("Zenoxi Managed");
  const [sampleTestResult, setSampleTestResult] = useState("Passed (98% grounded)");

  // Leads, Email & WhatsApp preview-before-send state
  const [selectedLeadIdx, setSelectedLeadIdx] = useState(0);
  const [outreachChannel, setOutreachChannel] = useState("email"); // "email" | "whatsapp"
  const [templateId, setTemplateId] = useState("welcome");
  const [showSendPreview, setShowSendPreview] = useState(true);
  const [sentNotice, setSentNotice] = useState("");
  const [excelNotice, setExcelNotice] = useState(false);

  // 1-line embed copy state
  const [copiedCode, setCopiedCode] = useState(false);

  const locale = LANGUAGES[lang] || LANGUAGES.en;

  // Simulated mouse choreography when on "website" tab & autoPlaying
  useEffect(() => {
    if (reduce || activeTab !== "website" || !autoPlaying) return undefined;

    let cancelled = false;
    const timers = [];

    const runSequence = () => {
      if (cancelled) return;
      setWidgetOpen(false);
      setShowInquiry(false);
      setInquirySubmitted(false);
      setChatThread([]);
      setCursorStep(0);

      // Step 1: Move mouse to launcher
      timers.push(
        window.setTimeout(() => {
          if (!cancelled) setCursorStep(1);
        }, 550)
      );

      // Step 2: Click launcher & open widget
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setCursorStep(2);
          setClickPulse(true);
          setWidgetOpen(true);
          window.setTimeout(() => setClickPulse(false), 320);
        }, 1450)
      );

      // Step 3: Move to custom question & click it
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setCursorStep(3);
          setClickPulse(true);
          window.setTimeout(() => setClickPulse(false), 320);
          setChatThread([
            { role: "user", text: locale.q1 },
          ]);
        }, 2700)
      );

      // AI answers
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setChatThread([
            { role: "user", text: locale.q1 },
            { role: "ai", text: locale.a1 },
          ]);
        }, 3350)
      );

      // Step 4: Move to Inquiry button & click
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setCursorStep(4);
          setClickPulse(true);
          window.setTimeout(() => setClickPulse(false), 320);
          setShowInquiry(true);
        }, 4900)
      );

      // Submit inquiry & show confirmation
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setInquirySubmitted(true);
        }, 6100)
      );

      // Loop sequence
      timers.push(
        window.setTimeout(() => {
          if (!cancelled) runSequence();
        }, 9000)
      );
    };

    runSequence();
    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [activeTab, autoPlaying, lang, reduce, locale.q1, locale.a1]);

  const handleManualQuestion = (qText, aText) => {
    setAutoPlaying(false);
    setShowInquiry(false);
    setWidgetOpen(true);
    setChatThread((prev) => [...prev.slice(-2), { role: "user", text: qText }, { role: "ai", text: aText }]);
  };

  const handleManualInquiryToggle = () => {
    setAutoPlaying(false);
    setWidgetOpen(true);
    setShowInquiry((v) => !v);
    setInquirySubmitted(false);
  };

  const handleAdminCommand = (cmdObj) => {
    setAdminMessages((prev) => [
      ...prev.slice(-4),
      { role: "admin", text: cmdObj.cmd },
      { role: "ai", text: cmdObj.reply },
    ]);
    if (cmdObj.cmd.includes("LLM")) setCustomLlm("Own API Key (GPT-4o / Gemini)");
    if (cmdObj.cmd.includes("Train")) setSampleTestResult("Passed (98% grounded)");
  };

  const handleAdminSubmit = (e) => {
    e.preventDefault();
    const trimmed = adminInput.trim();
    if (!trimmed) return;
    setAdminMessages((prev) => [
      ...prev.slice(-4),
      { role: "admin", text: trimmed },
      {
        role: "ai",
        text: `Applied "${trimmed}" to your live website AI chatbot configuration.`,
      },
    ]);
    setAdminInput("");
  };

  const selectedLead = SAMPLE_LEADS[selectedLeadIdx] || SAMPLE_LEADS[0];
  const selectedTemplate = MAIL_TEMPLATES.find((t) => t.id === templateId) || MAIL_TEMPLATES[0];

  const renderedEmailBody = selectedTemplate.body
    .replaceAll("{{name}}", selectedLead.name.split(" ")[0])
    .replaceAll("{{topic}}", selectedLead.topic);

  const renderedWhatsappBody = `Hi ${selectedLead.name.split(" ")[0]} 👋 Thanks for chatting on Lumina Studio about "${selectedLead.topic}". Here is our quick overview — reply anytime!`;

  const handleConfirmSend = () => {
    setSentNotice(
      outreachChannel === "email"
        ? `Email sent to ${selectedLead.email}`
        : `WhatsApp message sent to ${selectedLead.phone}`
    );
    window.setTimeout(() => setSentNotice(""), 3200);
  };

  const handleExcelExport = () => {
    setExcelNotice(true);
    window.setTimeout(() => setExcelNotice(false), 2600);
  };

  const handleCopyCode = () => {
    const snippet = `<script src="https://zenoxi.ai/widget.js" data-agent="lumina-studio" data-color="${brandColor}" async></script>`;
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  // Cursor target coordinates inside .wa-demo-browser-body
  const cursorPositions = {
    0: { right: 180, bottom: 160, opacity: 0.75 },
    1: { right: 34, bottom: 30, opacity: 1 },
    2: { right: 34, bottom: 30, opacity: 1 },
    3: { right: Math.round(widgetSize.width * 0.56), bottom: 142, opacity: 1 },
    4: { right: 64, bottom: 142, opacity: 1 },
  };
  const cursorPos = cursorPositions[cursorStep] || cursorPositions[0];

  const macWindow = (
        <motion.div
          className="wa-mac-window"
          initial={reduce ? false : { opacity: 0, y: 44 }}
          animate={embedded || reduce || inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 44 }}
          transition={{ duration: 0.85, delay: embedded ? 0.56 : 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* macOS Titlebar */}
          <div className="wa-mac-titlebar">
            <div className="wa-mac-lights" aria-hidden="true">
              <span className="wa-mac-dot is-red" />
              <span className="wa-mac-dot is-yellow" />
              <span className="wa-mac-dot is-green" />
            </div>

            <div className="wa-mac-url">
              <Globe size={13} aria-hidden="true" />
              <span>
                {activeTab === "website"
                  ? "https://lumina.studio — Visitor View"
                  : `https://zenoxi.ai/studio/${activeTab}`}
              </span>
            </div>

            <div className="wa-mac-tabs" role="tablist" aria-label="Website AI Chatbot Studio views">
              {WINDOW_TABS.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  className={`wa-mac-tab${activeTab === id ? " is-active" : ""}`}
                  onClick={() => setActiveTab(id)}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tab 1: Live Website + Animated Mouse + Customizer Dock */}
          {activeTab === "website" && (
            <div className="wa-demo-split">
              {/* Left: Simulated Client Website with Floating Widget & Animated Mouse */}
              <div className="wa-demo-browser-body">
                <header className="wa-mock-nav" aria-hidden="true">
                  <span className="wa-mock-brand">
                    <span className="wa-mock-brand-dot" style={{ background: brandColor }} />
                    lumina.studio
                  </span>
                  <nav className="wa-mock-links">
                    <span>Services</span>
                    <span>Pricing</span>
                    <span>Docs</span>
                    <span>Contact</span>
                  </nav>
                </header>

                <div className="wa-mock-hero" aria-hidden="true">
                  <span className="wa-mock-pill">Website Scratch Indexed · 42 Pages</span>
                  <h3>Design &amp; engineering for modern product teams.</h3>
                  <p>
                    Ask our AI assistant in the corner about pricing, turnaround times, or upload your brief.
                  </p>
                  <div className="wa-mock-cards">
                    <div className="wa-mock-card">
                      <strong>Starter</strong>
                      <span>$29 / mo</span>
                    </div>
                    <div className="wa-mock-card">
                      <strong>Pro Studio</strong>
                      <span>$79 / mo</span>
                    </div>
                    <div className="wa-mock-card">
                      <strong>Enterprise</strong>
                      <span>Custom LLM</span>
                    </div>
                  </div>
                </div>

                {/* Floating Chatbot Widget (bottom-right) */}
                <div className="wa-widget-anchor">
                  <AnimatePresence>
                    {widgetOpen && (
                      <motion.div
                        className="wa-widget-panel"
                        style={{ width: `${widgetSize.width}px` }}
                        initial={reduce ? false : { opacity: 0, y: 14, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduce ? undefined : { opacity: 0, y: 10, scale: 0.96 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <div className="wa-widget-head" style={{ background: brandColor }}>
                          <div className="wa-widget-head-id">
                            <span className="wa-widget-avatar">{brandMark.token}</span>
                            <div className="wa-widget-head-text">
                              <strong>Lumina AI</strong>
                              <span>Powered by your site &amp; docs</span>
                            </div>
                          </div>
                          <div className="wa-widget-head-actions">
                            <span className="wa-widget-lang-pill">
                              <Languages size={11} aria-hidden="true" />
                              {locale.code}
                            </span>
                            <button
                              type="button"
                              className="wa-widget-close"
                              aria-label="Close preview widget"
                              onClick={() => {
                                setAutoPlaying(false);
                                setWidgetOpen(false);
                              }}
                            >
                              ×
                            </button>
                          </div>
                        </div>

                        <div className="wa-widget-body">
                          <div className="wa-widget-msg is-ai">{locale.greeting}</div>

                          {chatThread.map((m, idx) => (
                            <div
                              key={idx}
                              className={`wa-widget-msg ${m.role === "user" ? "is-user" : "is-ai"}`}
                              style={m.role === "user" ? { background: brandColor } : undefined}
                            >
                              {m.text}
                            </div>
                          ))}

                          {showInquiry && (
                            <div className="wa-widget-inquiry-card">
                              {inquirySubmitted ? (
                                <div className="wa-widget-inquiry-done">
                                  <Check size={14} aria-hidden="true" />
                                  <span>{locale.inquirySent}</span>
                                </div>
                              ) : (
                                <>
                                  <strong>Visitor Inquiry Form</strong>
                                  <div className="wa-widget-field">Aarav Mehta</div>
                                  <div className="wa-widget-field">aarav@northstar.io</div>
                                  <button
                                    type="button"
                                    className="wa-widget-submit"
                                    style={{ background: brandColor }}
                                    onClick={() => {
                                      setAutoPlaying(false);
                                      setInquirySubmitted(true);
                                    }}
                                  >
                                    Submit Inquiry
                                  </button>
                                </>
                              )}
                            </div>
                          )}

                          {/* Custom Starter Questions */}
                          <div className="wa-widget-quick-row">
                            <button
                              type="button"
                              className="wa-widget-quick-btn"
                              onClick={() => handleManualQuestion(locale.q1, locale.a1)}
                            >
                              {locale.q1}
                            </button>
                            <button
                              type="button"
                              className="wa-widget-quick-btn"
                              onClick={handleManualInquiryToggle}
                            >
                              {locale.q2}
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Chatbot Launcher Button */}
                  <button
                    type="button"
                    className="wa-widget-launcher"
                    style={{ background: brandColor }}
                    aria-label="Toggle AI chatbot preview"
                    onClick={() => {
                      setAutoPlaying(false);
                      setWidgetOpen((v) => !v);
                    }}
                  >
                    <span className="wa-widget-launcher-mark">{brandMark.token}</span>
                  </button>
                </div>

                {/* Animated Simulated Mouse Pointer */}
                {!reduce && autoPlaying && (
                  <motion.div
                    className={`wa-sim-cursor${clickPulse ? " is-clicking" : ""}`}
                    aria-hidden="true"
                    animate={{
                      right: cursorPos.right,
                      bottom: cursorPos.bottom,
                      opacity: cursorPos.opacity,
                    }}
                    transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M4.5 3.5L19.5 11.2L12.6 13.5L9.8 20.2L4.5 3.5Z"
                        fill="#09090b"
                        stroke="#ffffff"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {clickPulse && <span className="wa-sim-ripple" />}
                  </motion.div>
                )}

                {!autoPlaying && (
                  <button
                    type="button"
                    className="wa-replay-btn"
                    onClick={() => setAutoPlaying(true)}
                  >
                    <Play size={12} aria-hidden="true" />
                    <span>Replay cursor demo</span>
                  </button>
                )}
              </div>

              {/* Right: Live Brand Customization & Language Controls */}
              <aside className="wa-customizer-dock" aria-label="Live widget customization">
                <div className="wa-dock-group">
                  <span className="wa-dock-label">
                    <Palette size={13} aria-hidden="true" /> Brand Colors
                  </span>
                  <div className="wa-swatch-row">
                    {BRAND_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-label={`Use ${c.label} color`}
                        className={`wa-swatch${brandColor === c.hex ? " is-active" : ""}`}
                        style={{ background: c.hex }}
                        onClick={() => setBrandColor(c.hex)}
                      />
                    ))}
                  </div>
                </div>

                <div className="wa-dock-group">
                  <span className="wa-dock-label">
                    <Sparkles size={13} aria-hidden="true" /> Logo, Emoji &amp; Symbol
                  </span>
                  <div className="wa-chip-row">
                    {BRAND_MARKS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`wa-dock-chip${brandMark.id === m.id ? " is-active" : ""}`}
                        onClick={() => setBrandMark(m)}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="wa-dock-group">
                  <span className="wa-dock-label">Widget Size</span>
                  <div className="wa-chip-row">
                    {WIDGET_SIZES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`wa-dock-chip${widgetSize.id === s.id ? " is-active" : ""}`}
                        onClick={() => {
                          setWidgetSize(s);
                          setWidgetOpen(true);
                        }}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="wa-dock-group">
                  <span className="wa-dock-label">
                    <Languages size={13} aria-hidden="true" /> Visitor Language
                  </span>
                  <div className="wa-chip-row">
                    {Object.entries(LANGUAGES).map(([code, item]) => (
                      <button
                        key={code}
                        type="button"
                        className={`wa-dock-chip${lang === code ? " is-active" : ""}`}
                        onClick={() => {
                          setLang(code);
                          setWidgetOpen(true);
                        }}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          )}

          {/* Tab 2: Admin Dashboard Controlled via Chat + Docs + Own LLM + Escalation */}
          {activeTab === "admin" && (
            <div className="wa-studio-grid">
              <div className="wa-studio-pane">
                <div className="wa-pane-head">
                  <strong>
                    <MessageSquare size={15} aria-hidden="true" /> Chat-Only Admin Dashboard
                  </strong>
                  <span>Control everything by chatting</span>
                </div>

                <div className="wa-admin-thread">
                  {adminMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`wa-admin-bubble ${msg.role === "admin" ? "is-admin" : "is-ai"}`}
                    >
                      <span className="wa-admin-role">
                        {msg.role === "admin" ? "You (Admin)" : "Zenoxi Agent"}
                      </span>
                      <p>{msg.text}</p>
                    </div>
                  ))}
                </div>

                <div className="wa-admin-quick-cmds">
                  {ADMIN_COMMANDS.map((c) => (
                    <button
                      key={c.cmd}
                      type="button"
                      className="wa-cmd-pill"
                      onClick={() => handleAdminCommand(c)}
                    >
                      {c.badge}
                    </button>
                  ))}
                </div>

                <form className="wa-admin-input-row" onSubmit={handleAdminSubmit}>
                  <input
                    type="text"
                    value={adminInput}
                    onChange={(e) => setAdminInput(e.target.value)}
                    placeholder="Type a command: e.g. Train pricing.pdf or change greeting..."
                    aria-label="Admin chat command"
                  />
                  <button type="submit">
                    <Send size={14} aria-hidden="true" />
                    <span>Run</span>
                  </button>
                </form>
              </div>

              <div className="wa-studio-pane is-side">
                <div className="wa-status-card">
                  <div className="wa-status-title">
                    <Globe size={15} aria-hidden="true" /> Website Scratch &amp; Docs
                  </div>
                  <p>Crawls your full site from scratch and trains on uploaded PDF / DOCX files.</p>
                  <div className="wa-status-tags">
                    <span>
                      <Upload size={12} aria-hidden="true" /> Service-Catalog-2026.pdf
                    </span>
                    <span>
                      <FileText size={12} aria-hidden="true" /> 42 Website Pages
                    </span>
                  </div>
                </div>

                <div className="wa-status-card">
                  <div className="wa-status-title">
                    <KeyRound size={15} aria-hidden="true" /> Custom LLM API (BYOK)
                  </div>
                  <p>
                    Active model: <strong>{customLlm}</strong>
                  </p>
                  <div className="wa-chip-row">
                    <button
                      type="button"
                      className={`wa-dock-chip${customLlm.startsWith("Zenoxi") ? " is-active" : ""}`}
                      onClick={() => setCustomLlm("Zenoxi Managed")}
                    >
                      Zenoxi Managed
                    </button>
                    <button
                      type="button"
                      className={`wa-dock-chip${customLlm.startsWith("Own") ? " is-active" : ""}`}
                      onClick={() => setCustomLlm("Own API Key (GPT-4o / Gemini)")}
                    >
                      Your Own LLM API
                    </button>
                  </div>
                </div>

                <div className="wa-status-card">
                  <div className="wa-status-title">
                    <ShieldAlert size={15} aria-hidden="true" /> Sample Testing &amp; Escalation
                  </div>
                  <p>
                    Sample Test: <strong>{sampleTestResult}</strong>
                  </p>
                  <p className="wa-muted-note">
                    Unanswered questions automatically forward to <code>management@lumina.studio</code>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Leads Management, Excel Export, Custom Email & WhatsApp Preview Before Send */}
          {activeTab === "leads" && (
            <div className="wa-studio-grid">
              <div className="wa-studio-pane">
                <div className="wa-pane-head">
                  <strong>
                    <Users size={15} aria-hidden="true" /> Captured Leads &amp; Inquiries
                  </strong>
                  <button type="button" className="wa-excel-btn" onClick={handleExcelExport}>
                    <FileSpreadsheet size={14} aria-hidden="true" />
                    <span>{excelNotice ? "Exported leads-2026.xlsx ✓" : "Prepare Excel Sheet"}</span>
                  </button>
                </div>

                <div className="wa-leads-list">
                  {SAMPLE_LEADS.map((lead, idx) => (
                    <button
                      key={lead.email}
                      type="button"
                      className={`wa-lead-row${selectedLeadIdx === idx ? " is-selected" : ""}`}
                      onClick={() => {
                        setSelectedLeadIdx(idx);
                        setShowSendPreview(true);
                      }}
                    >
                      <div>
                        <strong>{lead.name}</strong>
                        <span>
                          {lead.email} · {lead.phone}
                        </span>
                        <em>{lead.topic}</em>
                      </div>
                      <span className="wa-lead-badge">{lead.lang} · {lead.status}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="wa-studio-pane is-side">
                <div className="wa-pane-head">
                  <strong>Preview Before Sending</strong>
                  <div className="wa-chip-row">
                    <button
                      type="button"
                      className={`wa-dock-chip${outreachChannel === "email" ? " is-active" : ""}`}
                      onClick={() => setOutreachChannel("email")}
                    >
                      <Mail size={12} aria-hidden="true" /> Email
                    </button>
                    <button
                      type="button"
                      className={`wa-dock-chip${outreachChannel === "whatsapp" ? " is-active" : ""}`}
                      onClick={() => setOutreachChannel("whatsapp")}
                    >
                      <MessageCircle size={12} aria-hidden="true" /> WhatsApp
                    </button>
                  </div>
                </div>

                {outreachChannel === "email" && (
                  <div className="wa-chip-row">
                    {MAIL_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        className={`wa-dock-chip${templateId === tpl.id ? " is-active" : ""}`}
                        onClick={() => setTemplateId(tpl.id)}
                      >
                        {tpl.name}
                      </button>
                    ))}
                  </div>
                )}

                {showSendPreview && (
                  <div className="wa-preview-box">
                    <div className="wa-preview-meta">
                      <span>
                        To:{" "}
                        <strong>
                          {outreachChannel === "email" ? selectedLead.email : selectedLead.phone}
                        </strong>
                      </span>
                      {outreachChannel === "email" && (
                        <span>
                          Subject:{" "}
                          <strong>
                            {selectedTemplate.subject.replaceAll(
                              "{{name}}",
                              selectedLead.name.split(" ")[0]
                            )}
                          </strong>
                        </span>
                      )}
                    </div>
                    <pre className="wa-preview-body">
                      {outreachChannel === "email" ? renderedEmailBody : renderedWhatsappBody}
                    </pre>
                    <div className="wa-preview-actions">
                      <button
                        type="button"
                        className="wa-confirm-send-btn"
                        onClick={handleConfirmSend}
                      >
                        <Send size={13} aria-hidden="true" />
                        <span>
                          {sentNotice ||
                            `Confirm & Send ${outreachChannel === "email" ? "Email" : "WhatsApp"}`}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 4: Analytics & 1-Line Script Install */}
          {activeTab === "install" && (
            <div className="wa-studio-grid">
              <div className="wa-studio-pane">
                <div className="wa-pane-head">
                  <strong>
                    <BarChart3 size={15} aria-hidden="true" /> Agent Analytics
                  </strong>
                  <span>Last 30 days</span>
                </div>
                <div className="wa-analytics-grid">
                  <div className="wa-stat-box">
                    <span>Questions Resolved</span>
                    <strong>94.2%</strong>
                  </div>
                  <div className="wa-stat-box">
                    <span>Leads Captured</span>
                    <strong>148</strong>
                  </div>
                  <div className="wa-stat-box">
                    <span>Avg Response</span>
                    <strong>1.2s</strong>
                  </div>
                  <div className="wa-stat-box">
                    <span>Sent to Management</span>
                    <strong>6</strong>
                  </div>
                </div>
              </div>

              <div className="wa-studio-pane is-side">
                <div className="wa-pane-head">
                  <strong>
                    <Code2 size={15} aria-hidden="true" /> 1-Line Website Install
                  </strong>
                  <span>Paste before &lt;/body&gt;</span>
                </div>
                <pre className="wa-code-snippet">
                  {`<script src="https://zenoxi.ai/widget.js"\n  data-agent="lumina-studio"\n  data-color="${brandColor}"\n  async></script>`}
                </pre>
                <button type="button" className="wa-confirm-send-btn" onClick={handleCopyCode}>
                  {copiedCode ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  <span>{copiedCode ? "Copied 1-line snippet ✓" : "Copy 1-line embed code"}</span>
                </button>
              </div>
            </div>
          )}
        </motion.div>
  );

  if (embedded) {
    return (
      <div className="wa-mac-motion">
        {macWindow}
      </div>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="website-agent-preview"
      className="wa-demo-section"
      aria-labelledby="wa-demo-title"
    >
      <div className="wa-demo-inner">
        <div className="wa-demo-heading">
          <MaskedLinesReveal
            as="span"
            className="new-hero-eyebrow"
            delay={0.04}
            lines={["LIVE WEBSITE PREVIEW & STUDIO"]}
          />
          <LuminousType
            as="h2"
            id="wa-demo-title"
            trigger="scroll"
            delay={0.06}
            stagger={0.09}
            className="wa-demo-title"
            lines={["See your AI chatbot live", "on any website."]}
          />
          <motion.p
            className="wa-demo-sub"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={reduce || inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            Watch a visitor click and chat in their language, customize colors, emojis, logos, and size,
            control your dashboard by chat, preview emails &amp; WhatsApp before sending, and install with 1 line.
          </motion.p>
        </div>
        {macWindow}
      </div>
    </section>
  );
}
