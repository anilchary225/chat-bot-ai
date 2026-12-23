import WorkspaceBanner from "./WorkspaceBanner";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  Camera,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Inbox,
  KeyRound,
  Layers,
  LifeBuoy,
  MessageSquare,
  Send,
  Settings,
  Sparkles,
  Tag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { API } from "../config";
import ChromaWaves from "./ChromaWaves";
import GlassTiles from "./GlassTiles";
import { LEGAL_DOCS } from "./LegalPages";
import SignalWall from "./SignalWall";
import TechWall from "./TechWall";

const PROVIDERS = [
  { id: "zenoxi", label: "Zenoxi Managed", tag: "Included", defaultModel: "zenoxi-auto", placeholder: "Included — no key required" },
  { id: "openai", label: "OpenAI", tag: "Your own key", defaultModel: "gpt-4o", placeholder: "sk-..." },
  { id: "gemini", label: "Google Gemini", tag: "Your own key", defaultModel: "gemini-2.5-pro", placeholder: "AIza..." },
  { id: "anthropic", label: "Anthropic", tag: "Your own key", defaultModel: "claude-3.7-sonnet", placeholder: "sk-ant-..." },
  { id: "openrouter", label: "OpenRouter", tag: "Your own key", defaultModel: "openai/gpt-4o-mini", placeholder: "sk-or-..." },
];

const MODULE_SCOPES = [
  { scope: "chat", label: "AI Chatbot" },
  { scope: "agents", label: "Website AI Chatbot" },
  { scope: "resume", label: "Resume Builder" },
];

const managedModel = { provider: "zenoxi", model: "zenoxi-auto", apiKey: "" };

export function ApiModelSettingsPanel({ scope = "chat", title, subtitle }) {
  const [savedCfg, setSavedCfg] = useState(managedModel);
  const [configs, setConfigs] = useState([]);
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const activeProvider = PROVIDERS.find((p) => p.id === savedCfg.provider) || PROVIDERS[0];
  const savedEntries = MODULE_SCOPES.map((item) => ({
    ...item, cfg: configs.find((cfg) => cfg.scope === item.scope),
  })).filter((entry) => entry.cfg);
  const existing = configs.find((cfg) => cfg.scope === scope && cfg.provider === savedCfg.provider);

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setSavedCfg(managedModel);
    setNotice("");
    setError("");
    fetch(`${API}/api/user/models`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const rows = await response.json();
        if (controller.signal.aborted || !Array.isArray(rows)) return;
        setConfigs(rows);
        const row = rows.find((item) => item.scope === scope);
        if (row) setSavedCfg({ provider: row.provider, model: row.model, apiKey: "" });
      })
      .catch(() => { if (!controller.signal.aborted) setError("Couldn’t load saved settings. Reload to retry."); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [scope]);

  async function update(target, config) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const response = await fetch(`${API}/api/user/models/${target}`, config ? {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...config, model: config.model.trim(), apiKey: config.apiKey.trim() }),
      } : { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Couldn’t update model settings.");
      setConfigs((old) => [...old.filter((row) => row.scope !== target), ...(config ? [data] : [])]);
      if (target === scope) setSavedCfg(config ? { provider: data.provider, model: data.model, apiKey: "" } : managedModel);
      setNotice(config ? "Encrypted key saved." : "Zenoxi Managed restored.");
    } catch (err) {
      setError(err.message || "Couldn’t update model settings.");
    } finally {
      setBusy(false);
    }
  }

  function handleSave(event) {
    event.preventDefault();
    if (!busy) update(scope, savedCfg.provider === "zenoxi" ? null : savedCfg);
  }

  return (
    <div className="indus-panel-wrap">
      <div className="indus-panel-card">
        <WorkspaceBanner kind="api" title={title || "API & Custom Model Settings"}
          description={subtitle || "Connect your own API key or use Zenoxi’s default model."} />

        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        <form className="indus-api-form" onSubmit={handleSave} onChange={() => setNotice("")}>
          <div className="indus-field-group">
            <label>Model Provider</label>
            <div className="indus-provider-grid">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  disabled={busy}
                  type="button"
                  className={`indus-provider-card${savedCfg.provider === p.id ? " is-active" : ""}`}
                  onClick={() => setSavedCfg((prev) => ({
                    ...prev,
                    apiKey: prev.provider === p.id ? prev.apiKey : "",
                    provider: p.id,
                    model: prev.provider === p.id ? prev.model : p.defaultModel,
                  }))}
                >
                  <strong>{p.label}</strong>
                  <span>{p.tag}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="indus-field-grid">
            <label className="indus-input-label">
              <span>Model Name / ID</span>
              <input
                type="text"
                disabled={busy || savedCfg.provider === "zenoxi"}
                value={savedCfg.model}
                onChange={(e) => setSavedCfg((prev) => ({ ...prev, model: e.target.value }))}
                placeholder="e.g. gpt-4o, gemini-2.5-pro, claude-3.7-sonnet"
              />
            </label>

            <label className="indus-input-label">
              <span>Custom API Key {savedCfg.provider === "zenoxi" ? "(Optional)" : ""}</span>
              <input
                type="password"
                value={savedCfg.apiKey}
                onChange={(e) => setSavedCfg((prev) => ({ ...prev, apiKey: e.target.value }))}
                autoComplete="new-password"
                required={!existing && savedCfg.provider !== "zenoxi"}
                placeholder={existing ? `••••${existing.last4} · Leave blank to keep` : activeProvider.placeholder}
                disabled={busy || savedCfg.provider === "zenoxi"}
              />
            </label>
          </div>

          <div className="indus-panel-actions">
            <span className="indus-panel-note">
              {savedCfg.provider === "zenoxi"
                ? "Saving restores managed routing and removes this module’s custom key."
                : "Your key is encrypted for this account. Re-enter any key previously saved in this browser."}
            </span>
            <button type="submit" className="indus-primary-btn" disabled={busy}>
              <KeyRound size={15} />
              <span>{busy ? "Please wait…" : "Save API Configuration"}</span>
            </button>
          </div>
        </form>

        <div className="indus-saved-keys">
          <div className="indus-saved-keys-head">
            <h3>Saved Keys &amp; Module Configs</h3>
            <span>{savedEntries.length} configured</span>
          </div>
          {savedEntries.length === 0 ? (
            <p className="indus-panel-note" style={{ margin: 0 }}>
              No saved custom keys yet. Save a configuration above to view and manage it here.
            </p>
          ) : (
            <div className="indus-saved-keys-list">
              {savedEntries.map(({ scope: itemScope, label, cfg }) => {
                const prov = PROVIDERS.find((p) => p.id === cfg.provider);
                return (
                  <div key={itemScope} className="indus-saved-key-row">
                    <div className="indus-saved-key-info">
                      <strong>{label}</strong>
                      <span>
                        {prov?.label || cfg.provider} · <code>{cfg.model || "default"}</code>
                      </span>
                    </div>
                    <div className="indus-saved-key-val">
                      <code>••••{cfg.last4}</code>
                      <button
                        type="button" disabled={busy}
                        className="indus-icon-btn"
                        aria-label={`Remove saved key for ${label}`}
                        title="Remove saved config"
                        onClick={() => update(itemScope, null)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function JobTrackerComingSoon({ onResume }) {
  const columns = [
    { stage: "Saved", count: 6, note: "Bookmarked roles & JD links" },
    { stage: "Applied", count: 4, note: "Tailored resume PDFs attached" },
    { stage: "Interview", count: 2, note: "Upcoming rounds & prep notes" },
    { stage: "Offer", count: 1, note: "Compensation & follow-ups" },
  ];

  return (
    <div className="indus-panel-wrap">
      <div className="indus-panel-card">
        <WorkspaceBanner kind="jobs" title="Job Tracker is coming soon"
          description="You’ll be able to follow each application from saved role to offer. In the meantime, prepare a resume for the job you want.">
          <button type="button" onClick={onResume}>Open Resume Builder</button>
        </WorkspaceBanner>

        <div className="indus-jobs-grid" aria-label="Planned Job Tracker pipeline">
          {columns.map((col) => (
            <div key={col.stage} className="indus-jobs-col">
              <div className="indus-jobs-col-head">
                <strong>{col.stage}</strong>
                <span>{col.count}</span>
              </div>
              <p>{col.note}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CommandPaletteModal({ open, onClose, onNavigate, isAdmin }) {
  const [q, setQ] = useState("");
  if (!open || typeof document === "undefined") return null;

  const items = [
    { id: "chat", label: "AI Chatbot", hint: "Conversations, PDFs & Web Search", Icon: MessageSquare },
    { id: "agents", label: "Website AI Chatbot", hint: "Create, train & embed website bots", Icon: Bot },
    { id: "resume", label: "Resume Builder & ATS", hint: "ATS Match, Guided Builder & Cover Letter", Icon: FileText },
    { id: "jobs", label: "Job Tracker", hint: "Kanban pipeline & interview prep", Icon: Briefcase },
    ...(isAdmin ? [{ id: "admin", label: "Platform Admin", hint: "Users, Agents, Flags, Quotas & Audit", Icon: KeyRound }] : []),
    { id: "profile", label: "Profile & Activity", hint: "Photo, Custom Instructions & Streak", Icon: User },
    { id: "settings", label: "Workspace Settings", hint: "Theme, Team & Privacy Controls", Icon: Settings },
    { id: "whatsnew", label: "What’s New", hint: "Latest product releases", Icon: Sparkles },
  ].filter((item) => `${item.label} ${item.hint}`.toLowerCase().includes(q.trim().toLowerCase()));

  return createPortal(
    <div className="ag-create-backdrop" role="dialog" aria-modal="true" aria-label="Command palette" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cmd-palette">
        <div className="cmd-search">
          <Sparkles size={15} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to module, tool, or settings…"
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "Enter" && items[0]) {
                onNavigate(items[0].id);
                onClose();
              }
            }}
          />
          <kbd>ESC</kbd>
        </div>
        <div className="cmd-list">
          {items.length === 0 ? <p className="ag-empty" style={{ padding: 16 }}>No matching commands.</p> : items.map(({ id, label, hint, Icon }) => (
            <button
              key={id}
              type="button"
              className="cmd-item"
              onClick={() => {
                onNavigate(id);
                onClose();
              }}
            >
              <span className="cmd-icon"><Icon size={15} /></span>
              <div>
                <strong>{label}</strong>
                <span>{hint}</span>
              </div>
              <ArrowRight size={14} />
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}

const FEATURE_INTRO_CONFIG = {
  chat: {
    badge: "AI Chatbot",
    eyebrow: "Workspace Guide",
    heading: "Fast, grounded conversations",
    title: "Your Private AI Workspace",
    tagline: "Multi-model chat, PDF grounding, and organized threads in one monochrome studio.",
    cta: "Start Chatting",
    Icon: MessageSquare,
    features: [
      { Icon: Tag, title: "Tagged & Searchable Threads", desc: "Group chats by project, pin key threads, and search history instantly." },
      { Icon: FileText, title: "Document & PDF Grounding", desc: "Attach PDFs or notes to get grounded answers with inline citations." },
      { Icon: Sparkles, title: "Prompt Templates & Export", desc: "Reuse saved prompts and export clean Markdown or text transcripts." },
      { Icon: KeyRound, title: "BYOK & Custom Endpoints", desc: "Switch seamlessly between Zenoxi Managed, OpenAI, Gemini, or Anthropic." },
    ],
  },
  agents: {
    badge: "Website AI Chatbot",
    eyebrow: "Workspace Guide",
    heading: "Train, embed & capture leads",
    title: "Your 24/7 Website Assistant",
    tagline: "Index your site knowledge, customize the widget, and capture qualified leads automatically.",
    cta: "Open Bot Studio",
    Icon: Bot,
    features: [
      { Icon: Code2, title: "One-Line Script Embed", desc: "Deploy to WordPress, Wix, Shopify, or React with a single <script> tag." },
      { Icon: BookOpen, title: "URL & Knowledge Sync", desc: "Train your assistant on website pages, FAQs, and internal docs." },
      { Icon: Inbox, title: "Lead Capture & Inbox", desc: "Collect visitor inquiries, export to Excel, and resolve unanswered questions." },
      { Icon: BarChart3, title: "Brand Styling & Analytics", desc: "Match your brand palette and monitor daily replies and conversion rates." },
    ],
  },
  resume: {
    badge: "Resume Builder",
    eyebrow: "Workspace Guide",
    heading: "Tailor & export for every role",
    title: "ATS-Ready Resumes in Minutes",
    tagline: "Benchmark your resume against job descriptions or craft a clean draft step by step.",
    cta: "Open Resume Studio",
    Icon: FileText,
    features: [
      { Icon: Sparkles, title: "ATS Match & Keyword Gap", desc: "Score your resume against any job description and surface missing skills." },
      { Icon: Layers, title: "Guided Step-by-Step Builder", desc: "Structure Fresher or Experienced profiles with AI-refined bullet points." },
      { Icon: Eye, title: "Print-Ready A4 PDF Preview", desc: "Inspect exact A4 pagination and export clean PDF or JSON anytime." },
      { Icon: Tag, title: "Versioned Drafts & Roles", desc: "Compare saved drafts side by side and tailor versions per target role." },
    ],
  },
  jobs: {
    badge: "Job Tracker",
    eyebrow: "Preview Roadmap",
    heading: "Every application in one pipeline",
    title: "Application Pipeline",
    tagline: "Keep roles, tailored resumes, recruiter contacts, and interview rounds organized.",
    cta: "Preview Workspace",
    Icon: Briefcase,
    features: [
      { Icon: Layers, title: "Stage-by-Stage Pipeline", desc: "Move opportunities cleanly across Saved, Applied, Interviewing, and Offer." },
      { Icon: FileText, title: "Linked Resume Versions", desc: "Pair each application with the exact tailored resume you submitted." },
      { Icon: Bell, title: "Interview & Follow-Up Log", desc: "Track recruiter contacts, prep notes, and upcoming round reminders." },
      { Icon: Briefcase, title: "Early Access Preview", desc: "Explore the CRM layout while full calendar and email sync roll out." },
    ],
  },
};

export function FeatureIntroModal({ featureKey, onClose }) {
  const cfg = FEATURE_INTRO_CONFIG[featureKey];
  if (!cfg || typeof document === "undefined") return null;
  const FeatureIcon = cfg.Icon;

  return createPortal(
    <div
      className="ag-create-backdrop fi-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${cfg.badge} overview`}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="fi-modal">
        <div className="fi-left">
          <div className="fi-bg-layer" aria-hidden="true">
            {featureKey === "chat" ? (
              <ChromaWaves />
            ) : featureKey === "agents" ? (
              <GlassTiles />
            ) : featureKey === "resume" ? (
              <SignalWall />
            ) : (
              <TechWall />
            )}
          </div>
          <div className="fi-left-scrim" aria-hidden="true" />
          <div className="fi-left-content">
            <span className="fi-badge">
              <Sparkles size={12} /> {cfg.badge}
            </span>
            <div className="fi-left-bottom">
              <div className="fi-hero-icon">
                <FeatureIcon size={22} />
              </div>
              <h2>{cfg.title}</h2>
              <p>{cfg.tagline}</p>
            </div>
          </div>
        </div>

        <div className="fi-right">
          <div className="fi-right-top">
            <div className="fi-right-head">
              <div>
                <span className="fi-eyebrow">{cfg.eyebrow}</span>
                <h3>{cfg.heading}</h3>
              </div>
              <button type="button" className="fb-close-btn" onClick={onClose} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <ul className="fi-feature-list">
              {cfg.features.map((item) => {
                const ItemIcon = item.Icon;
                return (
                  <li key={item.title} className="fi-feature-item">
                    <span className="fi-feature-icon"><ItemIcon size={15} /></span>
                    <div className="fi-feature-copy">
                      <strong>{item.title}</strong>
                      <p>{item.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="fi-right-foot">
            <button type="button" className="fi-btn-ghost" onClick={onClose}>
              Skip
            </button>
            <button type="button" className="fi-btn-primary" onClick={onClose}>
              <span>{cfg.cta}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function FeedbackModal({ open, onClose }) {
  const [category, setCategory] = useState("Feature Idea");
  const [moduleName, setModuleName] = useState("General");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [sendError, setSendError] = useState("");
  const [sent, setSent] = useState(false);

  if (!open || typeof document === "undefined") return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      setSendError("");
      const response = await fetch(`${API}/api/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, module: moduleName, rating, message: message.trim() }),
      });
      if (!response.ok) throw new Error();
    } catch {
      setSendError("Could not send your message. Please try again.");
      return;
    }
    setSent(true);
    window.setTimeout(() => {
      setSent(false);
      setMessage("");
      onClose();
    }, 1400);
  };

  return createPortal(
    <div className="ag-create-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ag-create-modal fb-modal" role="dialog" aria-modal="true" aria-label="Send Feedback">
        <div className="ag-create-head">
          <div className="ag-create-title">
            <span className="ag-create-badge" aria-hidden="true"><MessageSquare size={17} /></span>
            <div>
              <h2>Send Feedback</h2>
              <p>Share an idea, report a bug, or tell us how Zenoxi feels.</p>
            </div>
          </div>
          <button type="button" className="ag-create-close" aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {sendError && <p role="alert">{sendError}</p>}
        {sent ? (
          <div className="fb-done">
            <span className="fb-done-icon"><Check size={20} /></span>
            <strong>Thanks for your feedback!</strong>
            <p>Your {category.toLowerCase()} note was recorded.</p>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="ag-create-body">
              <div className="ag-create-field">
                <span>Category</span>
                <div className="fb-chips" role="group" aria-label="Feedback category">
                  {["Feature Idea", "Bug Report", "UI / UX", "Performance"].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`fb-chip${category === cat ? " is-active" : ""}`}
                      onClick={() => setCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="fb-row-two">
                <label className="ag-create-field">
                  <span>Module</span>
                  <select className="fb-select" value={moduleName} onChange={(e) => setModuleName(e.target.value)}>
                    <option value="General">General Workspace</option>
                    <option value="AI Chatbot">AI Chatbot</option>
                    <option value="Website AI Chatbot">Website AI Chatbot</option>
                    <option value="Resume Builder">Resume Builder</option>
                  </select>
                </label>

                <div className="ag-create-field">
                  <span>Experience</span>
                  <div className="fb-rating" role="group" aria-label="Experience rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`fb-rate-btn${rating === n ? " is-active" : ""}`}
                        onClick={() => setRating(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="ag-create-field">
                <span>Details</span>
                <textarea
                  rows={4}
                  className="fb-textarea"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe what worked well or what we should improve…"
                  autoFocus
                  required
                />
              </label>
            </div>

            <div className="ag-create-foot">
              <button type="button" className="ag-create-cancel" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="ag-create-submit" disabled={!message.trim()}>
                <Send size={14} />
                <span>Submit Feedback</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}

export function FooterUtilityModal({ modal, user, onClose, onSignOut }) {
  const [supportTopic, setSupportTopic] = useState("Website Bot Embed");
  const [supportMsg, setSupportMsg] = useState("");
  const [supportSent, setSupportSent] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  if (!modal || typeof document === "undefined") return null;

  const meta = {
    support: { title: "Support & Help", subtitle: "Get help with AI Chatbot, Website Bot, or Resume Builder.", Icon: LifeBuoy },
    docs: { title: "Documentation", subtitle: "Quick links to Zenoxi guides and policies.", Icon: BookOpen },
    settings: { title: "Workspace Settings", subtitle: "Manage your account and module preferences.", Icon: Settings },
    profile: { title: "Profile & Account", subtitle: "Your active Zenoxi session.", Icon: User },
    whatsnew: { title: "What’s New", subtitle: "Recent Zenoxi updates.", Icon: Sparkles },
  }[modal] || { title: "Workspace", subtitle: "", Icon: Settings };

  const Icon = meta.Icon;

  const sendSupport = (e) => {
    e.preventDefault();
    if (!supportMsg.trim()) return;
    setSupportSent(true);
    window.setTimeout(() => {
      setSupportSent(false);
      setSupportMsg("");
      onClose();
    }, 1500);
  };

  return createPortal(
    <div className="ag-create-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ag-create-modal fb-modal" role="dialog" aria-modal="true" aria-label={meta.title}>
        <div className="ag-create-head">
          <div className="ag-create-title">
            <span className="ag-create-badge" aria-hidden="true"><Icon size={17} /></span>
            <div>
              <h2>{meta.title}</h2>
              {meta.subtitle && <p>{meta.subtitle}</p>}
            </div>
          </div>
          <button type="button" className="ag-create-close" aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {modal === "support" ? (
          supportSent ? (
            <div className="fb-done">
              <span className="fb-done-icon"><Check size={20} /></span>
              <strong>Support request sent!</strong>
              <p>We’ll reply to {user?.email || "your email"} shortly.</p>
            </div>
          ) : (
            <form onSubmit={sendSupport}>
              <div className="ag-create-body">
                <div className="ag-create-field">
                  <span>Topic</span>
                  <div className="fb-chips" role="group" aria-label="Support topic">
                    {["Website Bot Embed", "Resume & ATS", "API Keys", "Account & Billing"].map((t) => (
                      <button
                        key={t}
                        type="button"
                        className={`fb-chip${supportTopic === t ? " is-active" : ""}`}
                        onClick={() => setSupportTopic(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="ag-create-field">
                  <span>How can we help?</span>
                  <textarea
                    rows={4}
                    className="fb-textarea"
                    value={supportMsg}
                    onChange={(e) => setSupportMsg(e.target.value)}
                    placeholder="Describe your issue or question…"
                    autoFocus
                    required
                  />
                </label>

                <div className="indus-saved-key-row" style={{ padding: "9px 12px" }}>
                  <div className="indus-saved-key-info">
                    <strong>Direct Email Support</strong>
                    <span>vadlaanilchary225@gmail.com</span>
                  </div>
                  <div className="indus-saved-key-val">
                    <button
                      type="button"
                      className="indus-icon-btn"
                      title={copiedEmail ? "Copied" : "Copy email"}
                      onClick={() => {
                        navigator.clipboard?.writeText("vadlaanilchary225@gmail.com").catch(() => {});
                        setCopiedEmail(true);
                        window.setTimeout(() => setCopiedEmail(false), 1800);
                      }}
                    >
                      {copiedEmail ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                    <a
                      className="indus-icon-btn"
                      href="mailto:vadlaanilchary225@gmail.com"
                      title="Open mail app"
                    >
                      <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              </div>

              <div className="ag-create-foot">
                <button type="button" className="ag-create-cancel" onClick={onClose}>
                  Close
                </button>
                <button type="submit" className="ag-create-submit" disabled={!supportMsg.trim()}>
                  <Send size={14} />
                  <span>Send Request</span>
                </button>
              </div>
            </form>
          )
        ) : (
          <div className="ag-create-body">
            {modal === "docs" && (
              <div className="indus-modal-links">
                <a href="/faq" target="_blank" rel="noopener noreferrer">FAQ &amp; Guides <ExternalLink size={13} /></a>
                <a href="/website-agent" target="_blank" rel="noopener noreferrer">Website AI Chatbot Embed <ExternalLink size={13} /></a>
                <a href="/resume-tools" target="_blank" rel="noopener noreferrer">Resume Studio Guide <ExternalLink size={13} /></a>
                <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy <ExternalLink size={13} /></a>
              </div>
            )}

            {modal === "whatsnew" && (
              <ul className="indus-whatsnew-list">
                <li><strong>CRM Dual-Sidebar Workspace:</strong> Unified AI Chatbot, Website AI Chatbot CRM, Resume Builder, and Job Tracker preview.</li>
                <li><strong>Custom Model API (Your own key):</strong> Plug in OpenAI, Gemini, Anthropic, or OpenRouter keys per module.</li>
                <li><strong>Instagram &amp; WhatsApp /web:</strong> Seamless DM-to-Web thread continuity.</li>
              </ul>
            )}

            {modal === "settings" && (
              <p>
                Signed in as <strong>{user?.email || "Zenoxi Member"}</strong>. Use each module’s{" "}
                <strong>API &amp; Custom Model</strong> tab in the sidebar to configure model keys.
              </p>
            )}

            {modal === "profile" && (
              <div className="indus-profile-box">
                <div>
                  <strong>{user?.name || user?.email || "Zenoxi User"}</strong>
                  <span>{user?.email}</span>
                </div>
                <button type="button" className="indus-primary-btn" onClick={onSignOut}>
                  Sign out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

const WHATS_NEW_RELEASES = [
  {
    id: "v2-4",
    version: "v2.4",
    date: "Dec 16, 2026",
    category: "Resume Builder",
    title: "Step-by-Step ATS Pipeline, Inline Questions & A4 Screen Preview",
    summary:
      "Full visibility into every stage of ATS resume analysis and tailoring—from document parsing and semantic chunking to inline skill verification, MagicTransform animation, and exact A4 preview.",
    highlights: [
      "6-step row-wise analysis pipeline: PDF/Document Parsing → Embedding & Chunking → Extracting Information → Analyzing Projects & Summary → Skills Matching & Missing → Calculating ATS Score",
      "Inline processing prompts pause at skill matching when missing job-description keywords need user confirmation before scoring",
      "Quick clarifying questions gate final generation so Zenoxi only includes verified experience and preferred summary focus",
      "Centered single-resume MagicTransform animation during generation, exact generated file size readout (KB · A4 210 × 297 mm), JSON/PDF/DOCX export, draft delete, and blank-tab A4 PDF preview",
      "Guided Resume Builder with step-by-step contact, summary, skills, projects, experience, live A4 preview, and profile-based section ordering",
    ],
    tags: ["ATS Pipeline", "Inline Prompts", "A4 PDF Preview", "JSON Export"],
    targetView: "resume",
    cta: "Open Resume Builder",
  },
  {
    id: "v2-3",
    version: "v2.3",
    date: "Dec 15, 2026",
    category: "Website AI Chatbot",
    title: "2-Column Customize Studio, Calendar Analytics & 1-Line Embed",
    summary:
      "Design, train, and monitor your website AI chatbot from a unified CRM workspace with live floating widget preview, calendar activity heatmaps, and lead/email/WhatsApp workflows.",
    highlights: [
      "All Website AI Chatbots overview + portaled Create Chatbot dialog covering both sidebars cleanly",
      "2-column Customize Studio with live floating widget preview, brand color swatches, Compact/Medium/Large widget size, emoji/symbol picker, auto-detect visitor language, and inquiry form builder",
      "Row-wise Knowledge cards for scraping up to 8 website pages, uploading PDF/DOCX/CSV files (up to 10 MB), and adding custom business notes",
      "Calendar-based Analytics with 7D/14D/30D presets, custom From/To date filters, 14-day message/lead bar chart, lead capture area trend, resolution donut, channel breakdown, and calendar activity heatmap",
      "3-step 1-Line <script> install card with domain allowlist, Live/Draft toggle, and platform guides for WordPress, Wix, Shopify, and HTML/React",
    ],
    tags: ["Live Preview", "Calendar Analytics", "1-Line Script", "CRM Leads"],
    targetView: "agents",
    cta: "Open Website AI Chatbot",
  },
  {
    id: "v2-2",
    version: "v2.2",
    date: "Dec 12, 2026",
    category: "AI Chatbot",
    title: "Saved Keys Manager, Custom Instructions & Daily Activity Tracker",
    summary:
      "Take full control of your workspace identity, model routing, and daily productivity with ChatGPT-style personalization, per-module API key management, and a GitHub-style activity calendar.",
    highlights: [
      "Saved Keys & Module Configs manager with Show/Hide toggle, one-click Copy icon, and per-module removal across AI Chatbot, Website AI Chatbot, and Resume Builder",
      "Support for Zenoxi Managed routing or bringing your own OpenAI, Google Gemini, Anthropic, or OpenRouter API key",
      "ChatGPT-style Profile page with Display Name, @handle, Bio, Custom Instructions ('What should Zenoxi know?' & 'How should Zenoxi respond?'), and Memory toggles",
      "GitHub-style Daily Activity Tracker calendar at the bottom of Profile with 6 Months / 1 Year toggle, ember-orange intensity levels, streak counter, and daily hover tooltips",
      "Full-width Workspace Settings covering Time Zone, Preferred Language, Default Phone/Location, Theme, Default Startup Module, Notifications, JSON Data Export, and Delete Account confirmation",
    ],
    tags: ["Saved Keys", "Custom Instructions", "Activity Calendar", "Settings"],
    targetView: "profile",
    cta: "Open Profile & Tracker",
  },
  {
    id: "v2-1",
    version: "v2.1",
    date: "Dec 05, 2026",
    category: "Messaging",
    title: "Instagram & WhatsApp /web Continuity Handoff",
    summary:
      "Start a conversation on Instagram DMs (and upcoming WhatsApp channels), then send /web to open the exact thread inside Zenoxi Web with full file, search, and resume tools.",
    highlights: [
      "Instant private /web handoff link carrying recent DM conversation context directly into Zenoxi Web",
      "Seamless continuation for uploading PDFs/DOCX files, running live web search, and tailoring resumes",
      "Configurable in Workspace Settings under Notifications & Messaging Continuity",
    ],
    tags: ["Instagram DM", "WhatsApp", "/web Handoff"],
    targetView: "chat",
    cta: "Open AI Chatbot",
  },
  {
    id: "v2-0",
    version: "v2.0",
    date: "Nov 28, 2026",
    category: "AI Chatbot",
    title: "Zenoxi Monochrome + Ember Orange Workspace Architecture",
    summary:
      "Redesigned the entire dashboard around a high-contrast Black, White, and Ember Orange CRM shell with hover-expand primary rail, contextual secondary sidebars, and 3-column Documentation.",
    highlights: [
      "Fixed 66px primary module rail that expands on hover as an overlay above the secondary sidebar without shifting page layout",
      "Tagged Chats filtering, date-grouped conversation history, and ⌘K quick new chat shortcut",
      "3-column in-dashboard Documentation with search, category tabs, copyable Markdown/code blocks, and sticky 'On this page' table of contents",
    ],
    tags: ["CRM Shell", "3-Col Docs", "Keyboard Shortcuts"],
    targetView: "docs",
    cta: "Open Documentation",
  },
];

export function DashboardWhatsNewPage({ filter: controlledFilter, onFilterChange, onOpenModule }) {
  const [internalFilter, setInternalFilter] = useState("All");
  const [query, setQuery] = useState("");
  const activeFilter = controlledFilter || internalFilter;
  const setFilter = (val) => {
    setInternalFilter(val);
    onFilterChange?.(val);
  };

  const categories = ["All", "AI Chatbot", "Website AI Chatbot", "Resume Builder", "Messaging"];
  const q = query.trim().toLowerCase();
  const items = WHATS_NEW_RELEASES.filter((r) => {
    const matchCat = activeFilter === "All" || r.category === activeFilter;
    const matchQ =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.summary.toLowerCase().includes(q) ||
      r.highlights.some((h) => h.toLowerCase().includes(q)) ||
      (r.tags || []).some((t) => t.toLowerCase().includes(q));
    return matchCat && matchQ;
  });

  return (
    <div className="indus-wn-page">
      <WorkspaceBanner kind="updates" title="What’s new in Zenoxi"
        description="Browse release notes and find out what changed in the tools you use." />
      <div className="indus-set-top">
        <div className="wn-controls">
          <input
            type="text"
            className="wn-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search updates (e.g. ATS, Calendar, Keys)…"
            aria-label="Search release notes"
          />
          <div className="an-range-pills" role="tablist" aria-label="Filter updates">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeFilter === cat}
                className={activeFilter === cat ? "is-active" : ""}
                onClick={() => setFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="wn-timeline">
        {items.length === 0 ? (
          <div className="wn-card">
            <p>No releases match “{query}”. Clear the search or switch categories.</p>
          </div>
        ) : (
          items.map((rel) => (
            <article key={rel.id} className="wn-card">
              <div className="wn-card-top">
                <div className="wn-badges">
                  <span className="wn-version">{rel.version}</span>
                  <span className="wn-category">{rel.category}</span>
                  <span className="wn-date">{rel.date}</span>
                </div>
                <button
                  type="button"
                  className="rt-ghost wn-cta"
                  onClick={() => onOpenModule?.(rel.targetView)}
                >
                  <span>{rel.cta}</span>
                  <ExternalLink size={13} />
                </button>
              </div>
              <h3>{rel.title}</h3>
              <p>{rel.summary}</p>
              <ul>
                {rel.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              {rel.tags?.length > 0 && (
                <div className="wn-tags">
                  {rel.tags.map((tag) => (
                    <span key={tag} className="wn-tag">{tag}</span>
                  ))}
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
}

export function DashboardProfilePage({ user, customPhoto, onPhotoChange, onSignOut, onOpenModule }) {
  const [profile, setProfile] = useState({ name: user?.name || "Zenoxi User", handle: "", role: "" });
  const [localPhoto, setLocalPhoto] = useState(() => {
    try {
      return localStorage.getItem(`zenoxi_user_photo:${user?.id || user?.email || "guest"}`) || "";
    } catch {
      return "";
    }
  });
  const fileInputRef = useRef(null);
  const activePhoto = (customPhoto !== undefined ? customPhoto : localPhoto) || user?.picture || "";
  const hasCustomPhoto = Boolean(customPhoto !== undefined ? customPhoto : localPhoto);

  const handlePhotoSelect = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setSavedMsg("Please choose an image file");
      window.setTimeout(() => setSavedMsg(""), 2400);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 256;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
        try {
          localStorage.setItem(`zenoxi_user_photo:${user?.id || user?.email || "guest"}`, dataUrl);
        } catch { /* ignore */ }
        setLocalPhoto(dataUrl);
        onPhotoChange?.(dataUrl);
        setSavedMsg("Photo updated");
        window.setTimeout(() => setSavedMsg(""), 2000);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  const removeCustomPhoto = () => {
    try {
      localStorage.removeItem(`zenoxi_user_photo:${user?.id || user?.email || "guest"}`);
    } catch { /* ignore */ }
    setLocalPhoto("");
    onPhotoChange?.("");
    setSavedMsg("Photo removed");
    window.setTimeout(() => setSavedMsg(""), 2000);
  };
  const [instructions, setInstructions] = useState({
    aboutYou: "",
    responseStyle: "",
    memoryEnabled: true,
    resumeContext: true,
    botContext: true,
  });
  const [calRange, setCalRange] = useState("6m"); // 6m | 1y
  const [savedMsg, setSavedMsg] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    let active = true;
    setProfileLoading(true);
    setProfileError("");
    fetch(`${API}/api/user/profile`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        if (data?.profile && typeof data.profile === "object") {
          setProfile((prev) => ({ ...prev, ...data.profile }));
        }
        if (data?.instructions && typeof data.instructions === "object") {
          setInstructions((prev) => ({ ...prev, ...data.instructions }));
        }
      })
      .catch((err) => {
        if (!active) return;
        setProfileError(err?.message || "Could not load saved profile");
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });
    return () => { active = false; };
  }, []);

  const saveProfileAndInstructions = async (label = "Profile updated") => {
    setProfileSaving(true);
    setProfileError("");
    try {
      const res = await fetch(`${API}/api/user/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, instructions }),
      });
      if (!res.ok) throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
      setSavedMsg(label);
      window.setTimeout(() => setSavedMsg(""), 2000);
    } catch (err) {
      setProfileError(err?.message || "Failed to save profile to server");
    } finally {
      setProfileSaving(false);
    }
  };

  const [usage, setUsage] = useState(null);
  const [activityError, setActivityError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/api/user/activity`, { cache: "no-store", signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(setUsage)
      .catch(() => { if (!controller.signal.aborted) setActivityError(true); });
    return () => controller.abort();
  }, []);

  // Build GitHub-style daily contribution calendar (weeks × 7 days)
  const weeksCount = calRange === "1y" ? 52 : 26;
  const { weeks, totalActions, activeDays, streak, monthLabels } = (() => {
    const end = new Date();
    const today = end.toISOString().slice(0, 10);
    end.setUTCDate(end.getUTCDate() + 6 - end.getUTCDay());
    const totalDays = weeksCount * 7;
    const start = new Date(end.getTime() - (totalDays - 1) * 86400000);
    const cols = [];
    const months = [];
    let lastMonth = -1;
    let sum = 0;
    let active = 0;
    let curStreak = 0;
    let maxStreak = 0;

    for (let w = 0; w < weeksCount; w += 1) {
      const col = [];
      for (let d = 0; d < 7; d += 1) {
        const idx = w * 7 + d;
        const dt = new Date(start.getTime() + idx * 86400000);
        const iso = dt.toISOString().slice(0, 10);
        if (d === 0 && dt.getUTCMonth() !== lastMonth) {
          lastMonth = dt.getUTCMonth();
          months.push({
            col: w,
            label: dt.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
          });
        }
        if (iso > today) continue;
        const count = usage?.daily?.[iso] ?? 0;
        const lvl = count === 0 ? 0 : count <= 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
        sum += count;
        if (count > 0) {
          active += 1;
          curStreak += 1;
          if (curStreak > maxStreak) maxStreak = curStreak;
        } else {
          curStreak = 0;
        }
        col.push({ iso, count, lvl });
      }
      cols.push(col);
    }
    return { weeks: cols, totalActions: sum, activeDays: active, streak: maxStreak, monthLabels: months };
  })();

  const initials = (profile.name || user?.email || "Z").trim().slice(0, 2).toUpperCase();

  return (
    <div className="indus-profile-page">
      <WorkspaceBanner kind="profile" title="Your profile and activity"
        description="Update your details, personalize Zenoxi’s replies and check your recent activity.">
        <button type="button" onClick={() => onOpenModule?.("settings")}><Settings size={16} />Account settings</button>
      </WorkspaceBanner>
      <section className="prof-hero-card">
        <div className="prof-hero-left">
          <div className="prof-avatar-wrap">
            <button
              type="button"
              className="prof-avatar prof-avatar-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Update profile photo"
              aria-label="Update profile photo"
            >
              {activePhoto ? <img src={activePhoto} alt="" referrerPolicy="no-referrer" /> : initials}
            </button>
            <button
              type="button"
              className="prof-avatar-edit"
              onClick={() => fileInputRef.current?.click()}
              title="Upload photo"
              aria-label="Upload profile photo"
            >
              <Camera size={12} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handlePhotoSelect}
            />
          </div>
          <div className="prof-identity">
            <div className="prof-name-row">
              <h2>{profile.name || "Zenoxi User"}</h2>
              {user?.plan && <span className="prof-plan-pill">{user.plan}</span>}
              {savedMsg && <span className="indus-set-saved"><Check size={13} /> {savedMsg}</span>}
              {profileLoading && <span className="indus-set-saved" style={{ opacity: 0.75 }}>Syncing…</span>}
              {profileError && <span className="indus-set-saved" style={{ color: "#ef4444" }}>{profileError}</span>}
            </div>
            <p>{user?.email}{profile.handle && ` · ${profile.handle}`}</p>
            <span>{profile.role}</span>
          </div>
        </div>
        <div className="prof-hero-actions">
          <button type="button" className="rt-ghost" onClick={() => fileInputRef.current?.click()}>
            <Camera size={14} /> Update Photo
          </button>
          {hasCustomPhoto && (
            <button type="button" className="rt-ghost" onClick={removeCustomPhoto} title="Remove custom photo">
              <Trash2 size={14} /> Remove
            </button>
          )}
          <button type="button" className="rt-ghost" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </section>

      {/* 2. Workspace Usage Stats */}
      <div className="indus-kpi-row">
        <div className="indus-kpi-card">
          <span>AI Conversations</span>
          <strong>{usage?.chats ?? "—"}</strong>
        </div>
        <div className="indus-kpi-card">
          <span>Saved Resumes</span>
          <strong>{usage?.saved_resumes ?? "—"}</strong>
        </div>
        <div className="indus-kpi-card">
          <span>Website Bot Replies</span>
          <strong>{usage?.replies ?? "—"}</strong>
        </div>
        <div className="indus-kpi-card">
          <span>Longest Streak</span>
          <strong className="is-orange">{usage ? `${streak} days` : "—"}</strong>
        </div>
      </div>

      {/* 3. Edit Profile Details */}
      <section className="indus-set-card">
        <div className="indus-set-head">
          <h3>Profile Details</h3>
          <span>Displayed in your workspace and saved resume templates</span>
        </div>
        <div className="indus-field-grid">
          <label className="indus-input-label">
            <span>Display Name</span>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
            />
          </label>
          <label className="indus-input-label">
            <span>Username / Handle</span>
            <input
              type="text"
              value={profile.handle || ""}
              onChange={(e) => setProfile((p) => ({ ...p, handle: e.target.value }))}
            />
          </label>
          <label className="indus-input-label" style={{ gridColumn: "1 / -1" }}>
            <span>Bio / Headline</span>
            <input
              type="text"
              value={profile.role || ""}
              onChange={(e) => setProfile((p) => ({ ...p, role: e.target.value }))}
            />
          </label>
        </div>
        <div className="indus-set-foot">
          <button type="button" className="indus-primary-btn" disabled={profileSaving} onClick={() => saveProfileAndInstructions("Profile saved")}>
            <Check size={14} /> <span>{profileSaving ? "Saving…" : "Save Profile"}</span>
          </button>
        </div>
      </section>

      {/* 4. ChatGPT-style Custom Instructions & Memory */}
      <section className="indus-set-card">
        <div className="indus-set-head">
          <h3>Custom Instructions &amp; Memory</h3>
          <span>Tailor how Zenoxi understands your background and formats every response</span>
        </div>
        <div className="prof-instructions-grid">
          <label className="indus-input-label">
            <span>What would you like Zenoxi to know about you?</span>
            <textarea
              rows={3}
              className="prof-textarea"
              value={instructions.aboutYou}
              onChange={(e) => setInstructions((prev) => ({ ...prev, aboutYou: e.target.value }))}
              placeholder="Role, tech stack, goals, or preferences…"
            />
          </label>
          <label className="indus-input-label">
            <span>How would you like Zenoxi to respond?</span>
            <textarea
              rows={3}
              className="prof-textarea"
              value={instructions.responseStyle}
              onChange={(e) => setInstructions((prev) => ({ ...prev, responseStyle: e.target.value }))}
              placeholder="Tone, formatting, length, code style…"
            />
          </label>
        </div>
        <div className="indus-set-rows">
          {[
            ["memoryEnabled", "Memory", "Remember key facts and preferences across AI Chatbot sessions"],
            ["resumeContext", "Resume & Career Context", "Use your latest saved resume details when tailoring or answering career queries"],
            ["botContext", "Website AI Chatbot Insights", "Surface top visitor questions and lead trends in assistant summaries"],
          ].map(([key, title, desc]) => (
            <label key={key} className="indus-set-row is-toggle">
              <div>
                <strong>{title}</strong>
                <span>{desc}</span>
              </div>
              <span className="cz-switch">
                <input
                  type="checkbox"
                  checked={Boolean(instructions[key])}
                  onChange={(e) => {
                    const next = { ...instructions, [key]: e.target.checked };
                    setInstructions(next);
                  }}
                />
                <span />
              </span>
            </label>
          ))}
        </div>
        <div className="indus-set-foot">
          <button type="button" className="indus-primary-btn" disabled={profileSaving} onClick={() => saveProfileAndInstructions("Instructions saved")}>
            <Check size={14} /> <span>{profileSaving ? "Saving…" : "Save Instructions"}</span>
          </button>
        </div>
      </section>

      {/* 5. GitHub-style Daily Activity Tracker Calendar at Bottom */}
      <section className="indus-set-card prof-gh-card">
        <div className="indus-set-head">
          <div>
            <h3>Daily Activity Tracker</h3>
            <span role="status">{usage
              ? `${totalActions} actions across ${activeDays} active days · Sent messages, saved resumes and bot replies (UTC)`
              : activityError ? "Activity unavailable. Reload to try again." : "Loading activity…"}</span>
          </div>
          <div className="an-range-pills" role="group" aria-label="Calendar range">
            <button type="button" className={calRange === "6m" ? "is-active" : ""} onClick={() => setCalRange("6m")}>
              6 Months
            </button>
            <button type="button" className={calRange === "1y" ? "is-active" : ""} onClick={() => setCalRange("1y")}>
              1 Year
            </button>
          </div>
        </div>

        <div className="prof-gh-scroll" hidden={!usage}>
          <div className="prof-gh-months" style={{ gridTemplateColumns: `32px repeat(${weeksCount}, 14px)` }}>
            <span />
            {Array.from({ length: weeksCount }, (_, w) => {
              const m = monthLabels.find((x) => x.col === w);
              return <span key={w} className="prof-gh-month">{m ? m.label : ""}</span>;
            })}
          </div>
          <div className="prof-gh-body">
            <div className="prof-gh-days">
              <span>Mon</span>
              <span>Wed</span>
              <span>Fri</span>
            </div>
            <div className="prof-gh-grid" style={{ gridTemplateColumns: `repeat(${weeksCount}, 14px)` }}>
              {weeks.map((col, wi) => (
                <div key={wi} className="prof-gh-col">
                  {col.map((cell) => (
                    <div
                      key={cell.iso}
                      className={`prof-gh-cell lvl-${cell.lvl}`}
                      title={`${cell.iso}: ${cell.count} ${cell.count === 1 ? "action" : "actions"}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="prof-gh-legend" hidden={!usage}>
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <i key={lvl} className={`prof-gh-cell lvl-${lvl}`} />
          ))}
          <span>More</span>
        </div>
      </section>
    </div>
  );
}

export function DashboardSettingsPage({ user, theme, onToggleTheme, onSignOut, onOpenModule, activeSection = "profile" }) {
  const [profile, setProfile] = useState({
    name: user?.name || "Zenoxi User",
    role: "",
    company: "",
    timezone: "Asia/Kolkata",
    language: "en",
    phone: "",
    location: "",
  });
  const [prefs, setPrefs] = useState({
    defaultModule: "chat",
    compactSidebar: false,
    reduceMotion: false,
    showShortcuts: true,
    responseStyle: "balanced",
    defaultWebSearch: true,
    showCitations: true,
    leadEmailAlerts: true,
    unansweredAlerts: true,
    messagingContinuity: true,
    confirmBeforeSend: true,
    weeklyDigest: false,
    soundAlerts: false,
    saveHistory: true,
    maskPhoneLogs: true,
  });
  const [savedBanner, setSavedBanner] = useState("");
  const [settingsError, setSettingsError] = useState("");
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [deleteText, setDeleteText] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [teamMembers, setTeamMembers] = useState(() => [
    { id: "owner", email: user?.email || "preview@zenoxi.ai", role: "Owner", status: "Active" },
  ]);
  const [teamLoading, setTeamLoading] = useState(true);
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("Editor");

  useEffect(() => {
    let active = true;
    setSettingsLoading(true);
    setTeamLoading(true);
    setSettingsError("");
    Promise.all([
      fetch(`${API}/api/user/profile`, { cache: "no-store" }).then(async (r) => {
        if (!r.ok) throw new Error((await r.text().catch(() => "")) || `HTTP ${r.status}`);
        return r.json();
      }),
      fetch(`${API}/api/team/invites`).then(async (r) => {
        if (!r.ok) throw new Error((await r.text().catch(() => "")) || `HTTP ${r.status}`);
        return r.json();
      }),
    ])
      .then(([profData, invites]) => {
        if (!active) return;
        if (profData?.profile && typeof profData.profile === "object") {
          setProfile((prev) => ({ ...prev, ...profData.profile }));
        }
        if (profData?.prefs && typeof profData.prefs === "object") {
          setPrefs((prev) => ({ ...prev, ...profData.prefs }));
        }
        const ownerRow = { id: "owner", email: user?.email || "preview@zenoxi.ai", role: "Owner", status: "Active" };
        const inviteRows = Array.isArray(invites)
          ? invites.filter((i) => i.email !== ownerRow.email)
          : [];
        setTeamMembers([ownerRow, ...inviteRows]);
      })
      .catch((err) => {
        if (!active) return;
        setSettingsError(err?.message || "Failed to load workspace settings");
      })
      .finally(() => {
        if (active) {
          setSettingsLoading(false);
          setTeamLoading(false);
        }
      });
    return () => { active = false; };
  }, [user?.email]);

  const saveAll = async (nextProfile = profile, nextPrefs = prefs, label = "Settings saved") => {
    setSettingsError("");
    try {
      const res = await fetch(`${API}/api/user/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: nextProfile, prefs: nextPrefs }),
      });
      if (!res.ok) throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
      setSavedBanner(label);
      window.setTimeout(() => setSavedBanner(""), 2200);
    } catch (err) {
      setSettingsError(err?.message || "Failed to save settings");
    }
  };

  const updatePref = (key, val) => {
    const next = { ...prefs, [key]: val };
    setPrefs(next);
    saveAll(profile, next, "Preference updated");
  };

  const exportWorkspaceJson = () => {
    const dump = {
      exported_at: new Date().toISOString(),
      profile: { ...profile, email: user?.email || "" },
      preferences: prefs,
    };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zenoxi-workspace-export.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearLocalCache = () => {
    try {
      localStorage.removeItem(`zenoxi_tagged_chats:${user?.id || user?.email || "guest"}`);
      localStorage.removeItem("zenoxi_recent_resumes");
    } catch { /* ignore */ }
    setSavedBanner("Local cache cleared");
    window.setTimeout(() => setSavedBanner(""), 2200);
  };

  return (
    <div className="indus-settings-page">
      <WorkspaceBanner kind="settings" title="Workspace settings"
        description="Manage your profile, appearance, AI models, notifications and account preferences." />
      <div className="indus-set-top">
        {savedBanner && <span className="indus-set-saved"><Check size={14} /> {savedBanner}</span>}
        {settingsLoading && <span className="indus-set-saved" style={{ opacity: 0.75 }}>Syncing…</span>}
        {settingsError && <span className="indus-set-saved" style={{ color: "#ef4444" }}>{settingsError}</span>}
      </div>

      {/* 1. Profile & Name */}
      {activeSection === "profile" && <section id="settings-profile" className="indus-set-card">
        <div className="indus-set-head">
          <h3>Profile &amp; Account</h3>
          <span>Identity shown across your workspace</span>
        </div>
        <div className="indus-field-grid">
          <label className="indus-input-label">
            <span>Full Name</span>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              placeholder="Your full name"
            />
          </label>
          <label className="indus-input-label">
            <span>Email Address</span>
            <input type="email" value={user?.email || "preview@zenoxi.ai"} disabled />
          </label>
          <label className="indus-input-label">
            <span>Role / Title</span>
            <input
              type="text"
              value={profile.role}
              onChange={(e) => setProfile((p) => ({ ...p, role: e.target.value }))}
              placeholder="e.g. Product Engineer"
            />
          </label>
          <label className="indus-input-label">
            <span>Workspace / Organization</span>
            <input
              type="text"
              value={profile.company}
              onChange={(e) => setProfile((p) => ({ ...p, company: e.target.value }))}
              placeholder="e.g. Acme Studio"
            />
          </label>
          <label className="indus-input-label">
            <span>Time Zone</span>
            <select
              className="indus-set-select"
              value={profile.timezone || "Asia/Kolkata"}
              onChange={(e) => setProfile((p) => ({ ...p, timezone: e.target.value }))}
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="America/New_York">America/New_York (EST)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
              <option value="Europe/London">Europe/London (GMT)</option>
              <option value="UTC">UTC</option>
            </select>
          </label>
          <label className="indus-input-label">
            <span>Preferred Language</span>
            <select
              className="indus-set-select"
              value={profile.language || "en"}
              onChange={(e) => setProfile((p) => ({ ...p, language: e.target.value }))}
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="te">Telugu</option>
              <option value="ta">Tamil</option>
            </select>
          </label>
          <label className="indus-input-label">
            <span>Default Phone / WhatsApp</span>
            <input
              type="text"
              value={profile.phone || ""}
              onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              placeholder="+91 98765 43210"
            />
          </label>
          <label className="indus-input-label">
            <span>Default City / Location</span>
            <input
              type="text"
              value={profile.location || ""}
              onChange={(e) => setProfile((p) => ({ ...p, location: e.target.value }))}
              placeholder="e.g. Bengaluru, India"
            />
          </label>
        </div>
        <div className="indus-set-foot">
          <button type="button" className="indus-primary-btn" onClick={() => saveAll(profile, prefs, "Profile saved")}>
            <Check size={14} /> <span>Save Profile</span>
          </button>
        </div>
      </section>}

      {activeSection === "general" && <section className="indus-set-card">
        <div className="indus-set-head">
          <h3>Team Workspaces</h3>
          <span>Invite teammates to share Website AI Chatbots, Leads CRM, and Unanswered Inbox</span>
        </div>
        <form
          className="adm-banner-form"
          style={{ marginBottom: 12 }}
          onSubmit={async (e) => {
            e.preventDefault();
            const em = inviteEmail.trim().toLowerCase();
            if (!em || teamMembers.some((m) => m.email === em)) return;
            setInviteSubmitting(true);
            setSettingsError("");
            try {
              const res = await fetch(`${API}/api/team/invites`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: em, role: inviteRole }),
              });
              if (!res.ok) throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
              const created = await res.json();
              setTeamMembers((prev) => [...prev, created]);
              setInviteEmail("");
              setSavedBanner(`Invite sent to ${em}`);
              window.setTimeout(() => setSavedBanner(""), 2200);
            } catch (err) {
              setSettingsError(err?.message || "Failed to invite member");
            } finally {
              setInviteSubmitting(false);
            }
          }}
        >
          <input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="teammate@company.com" required />
          <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} style={{ height: 38, borderRadius: 9, border: "1px solid rgba(113,113,122,0.28)", padding: "0 10px", background: "transparent", color: "inherit" }}>
            <option value="Admin">Admin</option>
            <option value="Editor">Editor</option>
            <option value="Viewer">Viewer</option>
          </select>
          <button type="submit" className="indus-primary-btn" disabled={inviteSubmitting}>
            {inviteSubmitting ? "Inviting…" : "Invite Member"}
          </button>
        </form>
        <div className="indus-set-rows">
          {teamLoading ? (
            <div className="indus-set-row"><span>Loading workspace members…</span></div>
          ) : (
            teamMembers.map((m) => (
              <div key={m.id || m.email} className="indus-set-row">
                <div>
                  <strong>{m.email}</strong>
                  <span>{m.role} · {m.status}</span>
                </div>
                {m.role !== "Owner" && (
                  <button
                    type="button"
                    className="rt-ghost"
                    onClick={async () => {
                      setSettingsError("");
                      try {
                        const targetId = m.id || encodeURIComponent(m.email);
                        const res = await fetch(`${API}/api/team/invites/${targetId}`, { method: "DELETE" });
                        if (!res.ok) throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
                        setTeamMembers((prev) => prev.filter((x) => x.email !== m.email));
                      } catch (err) {
                        setSettingsError(err?.message || "Failed to remove invite");
                      }
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))
          )}
          {!teamLoading && teamMembers.length <= 1 && (
            <div className="indus-set-row">
              <span style={{ opacity: 0.72 }}>No teammates invited yet. Add an email above to invite collaborators.</span>
            </div>
          )}
        </div>
      </section>}

      {/* 2. Appearance & Workspace */}
      {activeSection === "appearance" && <section id="settings-appearance" className="indus-set-card">
        <div className="indus-set-head">
          <h3>Appearance &amp; Workspace</h3>
          <span>Customize theme and default startup module</span>
        </div>
        <div className="indus-set-rows">
          <div className="indus-set-row">
            <div>
              <strong>Theme Mode</strong>
              <span>Switch between crisp Light (#ffffff) and Dark (#000000) modes</span>
            </div>
            <div className="an-range-pills">
              <button type="button" className={theme === "light" ? "is-active" : ""} onClick={() => theme !== "light" && onToggleTheme?.()}>
                Light
              </button>
              <button type="button" className={theme === "dark" ? "is-active" : ""} onClick={() => theme !== "dark" && onToggleTheme?.()}>
                Dark
              </button>
            </div>
          </div>
          <div className="indus-set-row">
            <div>
              <strong>Default Startup Module</strong>
              <span>Choose which workspace opens first when you sign in</span>
            </div>
            <select
              className="indus-set-select"
              value={prefs.defaultModule}
              onChange={(e) => updatePref("defaultModule", e.target.value)}
            >
              <option value="chat">AI Chatbot</option>
              <option value="agents">Website AI Chatbot</option>
              <option value="resume">Resume Builder</option>
            </select>
          </div>
          {[
            ["compactSidebar", "Compact Secondary Sidebar", "Use tighter row spacing in module navigation sidebars"],
            ["reduceMotion", "Reduce Motion & Transitions", "Minimize UI spring and fade animations across pages"],
            ["showShortcuts", "Keyboard Shortcut Hints (⌘K)", "Display shortcut key badges in buttons and search bars"],
          ].map(([key, title, desc]) => (
            <label key={key} className="indus-set-row is-toggle">
              <div>
                <strong>{title}</strong>
                <span>{desc}</span>
              </div>
              <span className="cz-switch">
                <input
                  type="checkbox"
                  checked={Boolean(prefs[key])}
                  onChange={(e) => updatePref(key, e.target.checked)}
                />
                <span />
              </span>
            </label>
          ))}
        </div>
      </section>}

      {/* 3. AI & Custom Models */}
      {activeSection === "models" && <section id="settings-models" className="indus-set-card">
        <div className="indus-set-head">
          <h3>AI &amp; Custom Models</h3>
          <span>Manage Zenoxi Managed routing, response style, and your own API keys</span>
        </div>
        <div className="indus-set-rows">
          <div className="indus-set-row">
            <div>
              <strong>Default Response Style</strong>
              <span>Set how detailed AI Chatbot answers should be by default</span>
            </div>
            <select
              className="indus-set-select"
              value={prefs.responseStyle || "balanced"}
              onChange={(e) => updatePref("responseStyle", e.target.value)}
            >
              <option value="balanced">Balanced</option>
              <option value="concise">Concise &amp; Direct</option>
              <option value="detailed">Detailed &amp; Analytical</option>
            </select>
          </div>
          {[
            ["defaultWebSearch", "Live Web Search by Default", "Automatically ground AI Chatbot answers with current web sources"],
            ["showCitations", "Inline Source Citations", "Display clickable source links below web-grounded answers"],
          ].map(([key, title, desc]) => (
            <label key={key} className="indus-set-row is-toggle">
              <div>
                <strong>{title}</strong>
                <span>{desc}</span>
              </div>
              <span className="cz-switch">
                <input
                  type="checkbox"
                  checked={Boolean(prefs[key])}
                  onChange={(e) => updatePref(key, e.target.checked)}
                />
                <span />
              </span>
            </label>
          ))}
          <div className="indus-set-row">
            <div>
              <strong>Module API &amp; Model Overrides</strong>
              <span>Configure OpenAI, Google Gemini, Anthropic, or OpenRouter keys per module</span>
            </div>
            <div className="indus-set-links">
              <button type="button" className="rt-ghost" onClick={() => onOpenModule?.("chat")}>AI Chatbot API</button>
              <button type="button" className="rt-ghost" onClick={() => onOpenModule?.("agents")}>Website Bot API</button>
              <button type="button" className="rt-ghost" onClick={() => onOpenModule?.("resume")}>Resume API</button>
            </div>
          </div>
        </div>
      </section>}

      {/* 4. Notifications & Messaging Continuity */}
      {activeSection === "notifications" && <section id="settings-notifications" className="indus-set-card">
        <div className="indus-set-head">
          <h3>Notifications &amp; Messaging Continuity</h3>
          <span>Control lead alerts, Instagram/WhatsApp /web handoff, and send previews</span>
        </div>
        <div className="indus-set-rows">
          {[
            ["leadEmailAlerts", "Lead Capture Email Alerts", "Notify immediately when a website visitor submits an inquiry"],
            ["unansweredAlerts", "Unanswered Question Alerts", "Route questions the chatbot could not answer into your Inbox"],
            ["messagingContinuity", "Instagram & WhatsApp /web Handoff", "Carry DM conversation context directly into Zenoxi Web via /web links"],
            ["confirmBeforeSend", "Preview Emails & WhatsApp Before Sending", "Always show a confirmation preview before dispatching outbound messages"],
            ["weeklyDigest", "Weekly Lead & ATS Summary Digest", "Receive a weekly digest of website chatbot leads and resume optimizations"],
            ["soundAlerts", "Desktop Sound Alerts", "Play a subtle chime when a live visitor submits a new lead"],
          ].map(([key, title, desc]) => (
            <label key={key} className="indus-set-row is-toggle">
              <div>
                <strong>{title}</strong>
                <span>{desc}</span>
              </div>
              <span className="cz-switch">
                <input
                  type="checkbox"
                  checked={Boolean(prefs[key])}
                  onChange={(e) => updatePref(key, e.target.checked)}
                />
                <span />
              </span>
            </label>
          ))}
        </div>
      </section>}

      {/* 5. Privacy, Data & Danger Zone (Delete Account) */}
      {activeSection === "danger" && <section id="settings-danger" className="indus-set-card is-danger">
        <div className="indus-set-head">
          <h3>Privacy, Data &amp; Account</h3>
          <span>Export your workspace data, clear local cache, or permanently delete your account</span>
        </div>
        <div className="indus-set-rows">
          {[
            ["saveHistory", "Save Chat History", "Keep multi-turn conversations and tagged chats in your workspace"],
            ["maskPhoneLogs", "Mask Phone Numbers in Logs", "Hide full visitor phone numbers in WhatsApp & CRM activity previews"],
          ].map(([key, title, desc]) => (
            <label key={key} className="indus-set-row is-toggle">
              <div>
                <strong>{title}</strong>
                <span>{desc}</span>
              </div>
              <span className="cz-switch">
                <input
                  type="checkbox"
                  checked={Boolean(prefs[key])}
                  onChange={(e) => updatePref(key, e.target.checked)}
                />
                <span />
              </span>
            </label>
          ))}
          <div className="indus-set-row">
            <div>
              <strong>Export Workspace Data</strong>
              <span>Download your profile, preferences, and saved API configurations as JSON</span>
            </div>
            <button type="button" className="rt-ghost" onClick={exportWorkspaceJson}>Export JSON</button>
          </div>
          <div className="indus-set-row">
            <div>
              <strong>Clear Local Cache</strong>
              <span>Reset locally cached tagged chats and recent resume drafts</span>
            </div>
            <button type="button" className="rt-ghost" onClick={clearLocalCache}>Clear Cache</button>
          </div>
          <div className="indus-set-row">
            <div>
              <strong>Sign Out of Session</strong>
              <span>End your active session on this browser</span>
            </div>
            <button type="button" className="rt-ghost" onClick={onSignOut}>Sign out</button>
          </div>
          <div className="indus-set-row is-delete-row">
            <div>
              <strong style={{ color: "#ff6a2b" }}>Delete Account</strong>
              <span>Permanently delete your Zenoxi account, chats, website chatbots, and saved resumes. This cannot be undone.</span>
            </div>
            {!confirmDelete ? (
              <button type="button" className="indus-danger-btn" onClick={() => setConfirmDelete(true)}>
                Delete account
              </button>
            ) : (
              <div className="indus-delete-confirm">
                <input
                  type="text"
                  value={deleteText}
                  onChange={(e) => setDeleteText(e.target.value)}
                  placeholder='Type "DELETE" to confirm'
                />
                <button
                  type="button"
                  className="indus-danger-btn"
                  disabled={deleteText.trim() !== "DELETE" || deletingAccount}
                  onClick={async () => {
                    setDeletingAccount(true);
                    setSettingsError("");
                    try {
                      const res = await fetch(`${API}/api/user`, { method: "DELETE" });
                      if (!res.ok) throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
                      try { localStorage.clear(); } catch { /* ignore */ }
                      onSignOut?.();
                    } catch (err) {
                      setSettingsError(err?.message || "Failed to delete account");
                    } finally {
                      setDeletingAccount(false);
                    }
                  }}
                >
                  {deletingAccount ? "Deleting…" : "Confirm Delete"}
                </button>
                <button type="button" className="rt-ghost" onClick={() => { setConfirmDelete(false); setDeleteText(""); }}>
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </section>}
    </div>
  );
}

const DOC_PAGES = [
  {
    id: "quickstart",
    tab: "Getting Started",
    label: "Quickstart",
    eyebrow: "GETTING STARTED",
    title: "Quickstart",
    intro:
      "Get started with Zenoxi in minutes across AI Chatbot, Website AI Chatbot, Resume Builder, and Instagram/WhatsApp /web continuity.",
    callout:
      "All workspace modules support both Zenoxi Managed models and your own custom LLM API key (OpenAI, Gemini, Anthropic, OpenRouter).",
    sections: [
      {
        heading: "Choose your workspace module",
        body: "Use the left primary rail to switch between AI Chatbot, Website AI Chatbot CRM, Resume Builder, and Job Tracker.",
      },
      {
        heading: "Configure API & Custom Model",
        body: "Open API & Custom Model inside any module’s secondary sidebar to save your preferred provider key and model ID.",
      },
      {
        heading: "Keyboard shortcuts",
        body: "Press ⌘K inside AI Chatbot to start a new thread, or use the topbar toggle to collapse the secondary sidebar for focus mode.",
      },
    ],
    targetView: "chat",
    actionLabel: "Open AI Chatbot",
  },
  {
    id: "quickstart-api",
    tab: "Getting Started",
    label: "API & Custom Models",
    eyebrow: "GETTING STARTED",
    title: "API Keys & Custom Model Routing",
    intro:
      "Bring your own OpenAI, Gemini, Anthropic, or OpenRouter key—or use Zenoxi Managed routing—across any workspace module.",
    callout:
      "Custom API keys are encrypted per account and module and can be switched anytime without losing conversation or lead history.",
    sections: [
      {
        heading: "Supported providers",
        body: "Configure OpenAI, Google Gemini, Anthropic Claude, or OpenRouter endpoints with custom model IDs and temperature presets.",
      },
      {
        heading: "Module-level overrides",
        body: "Use different models for AI Chatbot research, Website AI Chatbot visitor replies, and ATS Resume optimization.",
      },
    ],
    targetView: "chat",
    actionLabel: "Open AI Chatbot",
  },
  {
    id: "ai-chatbot",
    tab: "AI Chatbot",
    label: "Conversations & Files",
    eyebrow: "AI CHATBOT",
    title: "Conversations, Web Search & PDFs",
    intro:
      "Run multi-turn conversations with live web search citations, attach PDF/DOCX/TXT/code files, and tag important threads.",
    callout:
      "Tagged chats can be filtered anytime from the secondary sidebar under Tagged Chats.",
    sections: [
      {
        heading: "Attach documents",
        body: "Drag and drop PDF, Word, Markdown, CSV, or JSON files directly into the chat composer (up to 10 MB).",
      },
      {
        heading: "Live Web Search",
        body: "Toggle Web in the composer bar to ground answers with current web sources.",
      },
      {
        heading: "Tag & organize threads",
        body: "Click the tag icon on any conversation in the sidebar to pin it under Tagged Chats.",
      },
    ],
    targetView: "chat",
    actionLabel: "Open AI Chatbot",
  },
  {
    id: "ai-chatbot-history",
    tab: "AI Chatbot",
    label: "Tagged Chats & Search",
    eyebrow: "AI CHATBOT",
    title: "Tagged Chats & Thread Management",
    intro:
      "Keep high-priority threads organized with tags, quick search filtering, and one-click private sessions.",
    callout:
      "Private chats stay out of your saved history while still giving you full file and web search capabilities.",
    sections: [
      {
        heading: "Filter by tag",
        body: "Switch between Conversations and Tagged Chats in the AI Chatbot secondary sidebar to focus on pinned threads.",
      },
      {
        heading: "Export & copy answers",
        body: "Copy formatted Markdown responses or code blocks directly into your docs and PRs.",
      },
    ],
    targetView: "chat",
    actionLabel: "Open AI Chatbot",
  },
  {
    id: "website-chatbot",
    tab: "Website AI Chatbot",
    label: "1-Line Embed & CRM",
    eyebrow: "WEBSITE AI CHATBOT",
    title: "Train, Customize & Embed on Any Site",
    intro:
      "Index your website from scratch, upload business PDFs, customize widget branding, and embed with one <script> tag.",
    callout:
      "Captured visitor inquiries appear in Leads Management (with Excel export) and unanswered questions route to your Inbox.",
    code: `<script src="https://zenoxi.ai/widget.js"\n  data-agent="your-site-id"\n  data-color="#ff6a2b"\n  async></script>`,
    sections: [
      {
        heading: "Knowledge & Website Scratch",
        body: "Add your website URL, FAQs, and uploaded PDF/DOCX guides in Knowledge so the chatbot answers strictly from your content.",
      },
      {
        heading: "Customize Widget",
        body: "Match your brand colors, choose a custom logo or emoji avatar, set widget size, and enable visitor language switching.",
      },
      {
        heading: "Leads, Mail & WhatsApp",
        body: "Review leads in CRM, preview custom email templates or WhatsApp replies before sending, and export sheets anytime.",
      },
    ],
    targetView: "agents",
    actionLabel: "Open Website AI Chatbot",
  },
  {
    id: "website-chatbot-crm",
    tab: "Website AI Chatbot",
    label: "Leads, Inbox & Mail",
    eyebrow: "WEBSITE AI CHATBOT",
    title: "Leads Management, Inbox & Follow-ups",
    intro:
      "Manage captured visitor leads, review unanswered questions in Inbox, and preview emails or WhatsApp messages before sending.",
    callout:
      "Every outbound email and WhatsApp follow-up displays a full message preview before dispatch so nothing goes out unreviewed.",
    sections: [
      {
        heading: "Export leads to Excel",
        body: "Download structured lead sheets with visitor contact info, inquiry summary, and conversation timestamps.",
      },
      {
        heading: "Custom email templates",
        body: "Configure reusable reply templates and brand sign-offs under Emails Setup.",
      },
    ],
    targetView: "agents",
    actionLabel: "Open Website AI Chatbot",
  },
  {
    id: "resume-builder",
    tab: "Resume Builder",
    label: "ATS Resume Optimizer",
    eyebrow: "RESUME BUILDER",
    title: "ATS Resume Optimizer",
    intro:
      "Compare your resume against a job description (or run a general review without one), tailor bullets, and boost your ATS match score.",
    callout:
      "Recent resumes can be tagged and managed directly from the Resume Builder secondary sidebar.",
    sections: [
      {
        heading: "With or without Job Description",
        body: "Paste a target JD for keyword-gap analysis and before/after ATS score comparison, or run a standalone quality audit.",
      },
      {
        heading: "Compare & apply edits",
        body: "Inspect side-by-side bullet improvements and export your updated resume in one click.",
      },
    ],
    targetView: "resume",
    actionLabel: "Open Resume Builder",
  },
  {
    id: "resume-builder-guided",
    tab: "Resume Builder",
    label: "Guided Resume Builder",
    eyebrow: "RESUME BUILDER",
    title: "Guided Builder, Templates & JSON Export",
    intro:
      "Build structured resume sections step by step, switch recruiter-ready templates, preview exact A4 pagination, and export PDF, DOCX, or JSON.",
    callout:
      "JSON export lets you version-control your resume data and re-import it into any template later.",
    sections: [
      {
        heading: "Structured step-by-step editor",
        body: "Edit summary, experience, projects, skills, and education with live A4 page-break preview.",
      },
      {
        heading: "Templates & export formats",
        body: "Switch between clean monochrome templates and export to A4 PDF, Word (.docx), or portable JSON.",
      },
    ],
    targetView: "resume",
    actionLabel: "Open Resume Builder",
  },
  {
    id: "messaging",
    tab: "Messaging",
    label: "Instagram & WhatsApp /web",
    eyebrow: "MESSAGING CONTINUITY",
    title: "Instagram & WhatsApp /web Handoff",
    intro:
      "Start a conversation on Instagram DMs (and soon WhatsApp), then send /web to open the exact thread inside Zenoxi Web.",
    callout:
      "Each /web link is private and carries your recent DM context straight into the full workspace.",
    sections: [
      {
        heading: "Start in DMs",
        body: "Message Zenoxi on Instagram anytime for quick answers on the go.",
      },
      {
        heading: "Send /web",
        body: "Reply with /web when you want to upload resumes, attach PDFs, or search the web in Zenoxi.",
      },
    ],
    targetView: "chat",
    actionLabel: "Open AI Chatbot",
  },
];

const DOC_TABS = ["Getting Started", "AI Chatbot", "Website AI Chatbot", "Resume Builder", "Messaging"];

export function DashboardDocsPage({ activeDocId: controlledDocId, onSelectDoc, onOpenModule }) {
  const [internalDocId, setInternalDocId] = useState("quickstart");
  const [search, setSearch] = useState("");
  const [copiedPage, setCopiedPage] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const activeDocId = controlledDocId || internalDocId;
  const setActiveDocId = (id) => {
    setInternalDocId(id);
    onSelectDoc?.(id);
  };

  const filteredDocs = DOC_PAGES.filter(
    (d) =>
      !search.trim() ||
      d.title.toLowerCase().includes(search.toLowerCase()) ||
      d.intro.toLowerCase().includes(search.toLowerCase()) ||
      d.label.toLowerCase().includes(search.toLowerCase())
  );

  const activeDoc =
    DOC_PAGES.find((d) => d.id === activeDocId) || filteredDocs[0] || DOC_PAGES[0];

  const navItems = search.trim()
    ? filteredDocs
    : DOC_PAGES.filter((d) => d.tab === activeDoc.tab);

  const handleCopyPage = () => {
    const md = `# ${activeDoc.title}\n\n${activeDoc.intro}\n\n` +
      activeDoc.sections.map((s) => `## ${s.heading}\n${s.body}`).join("\n\n");
    navigator.clipboard?.writeText(md).catch(() => {});
    setCopiedPage(true);
    window.setTimeout(() => setCopiedPage(false), 1800);
  };

  const handleCopyCode = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="sdocs-shell">
      {/* Top Docs Sub-Header (Search + Category Tabs) */}
      <div className="sdocs-subbar">
        <div className="sdocs-search-row">
          <label className="sdocs-search">
            <span>Search docs…</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guides…"
              aria-label="Search documentation"
            />
            <kbd>/</kbd>
          </label>
          <button
            type="button"
            className="sdocs-ask-btn"
            onClick={() => onOpenModule?.("chat")}
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>Ask AI</span>
          </button>
        </div>

        <div className="sdocs-tabs" role="tablist" aria-label="Documentation categories">
          {DOC_TABS.map((tabName) => {
            const target = DOC_PAGES.find((d) => d.tab === tabName);
            const isActive = activeDoc.tab === tabName;
            return (
              <button
                key={tabName}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`sdocs-tab${isActive ? " is-active" : ""}`}
                onClick={() => target && setActiveDocId(target.id)}
              >
                {tabName}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Column Docs Body */}
      <div className="sdocs-body">
        {/* Left Navigation Tree (pages in active category, no duplicate headings) */}
        <aside className="sdocs-nav" aria-label="Documentation sections">
          <div className="sdocs-nav-group">
            <span className="sdocs-nav-heading">
              {search.trim() ? "Search results" : activeDoc.tab}
            </span>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`sdocs-nav-item${activeDoc.id === item.id ? " is-active" : ""}`}
                onClick={() => setActiveDocId(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </aside>

        {/* Center Article */}
        <article className="sdocs-article">
          <span className="sdocs-eyebrow">{activeDoc.eyebrow}</span>
          <h1>{activeDoc.title}</h1>

          <div className="sdocs-actions-bar">
            <button type="button" className="sdocs-action-link" onClick={() => onOpenModule?.("chat")}>
              <Sparkles size={13} aria-hidden="true" />
              <span>Ask a question</span>
            </button>
            <button type="button" className="sdocs-action-link" onClick={handleCopyPage}>
              <Check size={13} aria-hidden="true" />
              <span>{copiedPage ? "Copied Markdown ✓" : "Copy page"}</span>
            </button>
            <button
              type="button"
              className="sdocs-action-link is-orange"
              onClick={() => onOpenModule?.(activeDoc.targetView)}
            >
              <span>{activeDoc.actionLabel} →</span>
            </button>
          </div>

          <p className="sdocs-intro">{activeDoc.intro}</p>

          {activeDoc.callout && (
            <div className="sdocs-callout">
              <Sparkles size={15} aria-hidden="true" />
              <p>{activeDoc.callout}</p>
            </div>
          )}

          {activeDoc.code && (
            <div className="sdocs-code-block">
              <div className="sdocs-code-head">
                <span>HTML Embed Snippet</span>
                <button type="button" onClick={() => handleCopyCode(activeDoc.code)}>
                  {copiedCode ? "Copied ✓" : "Copy"}
                </button>
              </div>
              <pre>
                <code>{activeDoc.code}</code>
              </pre>
            </div>
          )}

          <div className="sdocs-sections">
            {activeDoc.sections.map((sec, idx) => (
              <section key={sec.heading} id={`sdocs-sec-${idx}`} className="sdocs-sec">
                <h2>{sec.heading}</h2>
                <p>{sec.body}</p>
              </section>
            ))}
          </div>
        </article>

        {/* Right Sticky "On this page" TOC */}
        <aside className="sdocs-toc" aria-label="On this page">
          <span className="sdocs-toc-title">On this page</span>
          <div className="sdocs-toc-links">
            {activeDoc.sections.map((sec, idx) => (
              <a
                key={sec.heading}
                href={`#sdocs-sec-${idx}`}
                className={idx === 0 ? "is-active" : ""}
              >
                {sec.heading}
              </a>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function DashboardLegalPage({ kind = "privacy", onSelectKind }) {
  const doc = LEGAL_DOCS[kind] || LEGAL_DOCS.privacy;

  return (
    <div className="indus-settings-page indus-legal-page">
      <WorkspaceBanner kind="docs" title={doc.title} description={doc.intro} />
      <div className="indus-legal-head">
        <span className="indus-legal-updated">{doc.updated}</span>
        <div className="indus-legal-switch" role="tablist" aria-label="Legal documents">
          <button
            type="button"
            role="tab"
            aria-selected={kind === "privacy"}
            className={`indus-legal-tab${kind === "privacy" ? " is-active" : ""}`}
            onClick={() => onSelectKind?.("privacy")}
          >
            Privacy Policy
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={kind === "terms"}
            className={`indus-legal-tab${kind === "terms" ? " is-active" : ""}`}
            onClick={() => onSelectKind?.("terms")}
          >
            Terms &amp; Conditions
          </button>
        </div>
      </div>

      <div className="indus-legal-sections">
        {doc.sections.map((section, idx) => (
          <section key={section.title} className="indus-set-card indus-legal-card">
            <div className="indus-set-head">
              <h3>{idx + 1}. {section.title}</h3>
            </div>
            {section.body && <p className="indus-legal-body">{section.body}</p>}
            {Array.isArray(section.paragraphs) && section.paragraphs.map((p, pi) => (
              <p key={pi} className="indus-legal-body">{p}</p>
            ))}
            {Array.isArray(section.bullets) && section.bullets.length > 0 && (
              <ul className="indus-legal-list">
                {section.bullets.map((b, bi) => (
                  <li key={bi}>
                    {b.label && <strong>{b.label} </strong>}
                    <span>{b.text}</span>
                  </li>
                ))}
              </ul>
            )}
            {section.note && <p className="indus-legal-note">{section.note}</p>}
            {section.link && (
              <button
                type="button"
                className="indus-legal-link"
                onClick={() => {
                  if (section.link.href === "/privacy") onSelectKind?.("privacy");
                  else if (section.link.href === "/terms") onSelectKind?.("terms");
                  else window.open(section.link.href, "_blank", "noopener,noreferrer");
                }}
              >
                <span>{section.link.label}</span>
                <ArrowRight size={14} />
              </button>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

export function DashboardSupportPage() {
  const [topic, setTopic] = useState("Website Bot Embed");
  const [message, setMessage] = useState("");
  const [sendError, setSendError] = useState("");
  const [sent, setSent] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const submitSupport = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      setSendError("");
      const response = await fetch(`${API}/api/support`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: topic, module: topic, message: message.trim() }),
      });
      if (!response.ok) throw new Error();
    } catch {
      setSendError("Could not send your message. Please try again.");
      return;
    }
    setSent(true);
    setTimeout(() => {
      setSent(false);
      setMessage("");
    }, 1800);
  };

  const copyEmail = () => {
    navigator.clipboard?.writeText("vadlaanilchary225@gmail.com");
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1500);
  };

  return (
    <div className="indus-settings-page indus-legal-page">
      <WorkspaceBanner kind="support" title="How can we help?"
        description="Tell us what happened with your account, workspace or website chatbot. We’ll reply by email." />

      <section className="indus-set-card">
        {sendError && <p role="alert">{sendError}</p>}
        {sent ? (
          <div className="fb-done">
            <span className="fb-done-icon"><Check size={20} /></span>
            <strong>Support request received</strong>
            <p>We’ll reply to your workspace email shortly.</p>
          </div>
        ) : (
          <form className="fb-form" onSubmit={submitSupport}>
            <div className="fb-field">
              <label>Topic</label>
              <div className="fb-pills">
                {["Website Bot Embed", "Resume & ATS", "API Keys", "Account & Billing"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`fb-pill${topic === t ? " is-active" : ""}`}
                    onClick={() => setTopic(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="fb-field">
              <label htmlFor="support-page-msg">Describe your issue or question</label>
              <textarea
                id="support-page-msg"
                rows={4}
                placeholder="Share steps, workspace URL, or screenshots context..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <div className="fb-foot">
              <div className="sup-email-chip">
                <span>Direct email: <strong>vadlaanilchary225@gmail.com</strong></span>
                <button type="button" className="sup-copy-btn" onClick={copyEmail} title="Copy email">
                  {copiedEmail ? <Check size={13} /> : <Copy size={13} />}
                </button>
                <a className="sup-copy-btn" href="mailto:vadlaanilchary225@gmail.com" title="Open email client">
                  <ExternalLink size={13} />
                </a>
              </div>
              <button type="submit" className="indus-primary-btn">
                <Send size={14} /> Send Request
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
