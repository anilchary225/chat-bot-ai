import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Globe,
  Menu,
  MessageSquare,
  Mic,
  Paperclip,
  PanelLeft,
  Plus,
  Sparkles,
  User,
  X,
} from "lucide-react";
import AuraOrb from "./AuraOrb";

const SAMPLE_THREADS = [
  {
    id: "react",
    title: "React Server Components",
    tag: "Web Search",
    messages: [
      {
        role: "user",
        text: "Can you explain how React Server Components work with streaming?",
      },
      {
        role: "assistant",
        text: "Server Components render on the server with zero client JS bundle cost, while Suspense boundaries stream chunks progressively to the browser as they resolve.",
        badge: "Web Search · 3 sources",
      },
      {
        role: "user",
        text: "Can I continue this thread on Instagram later?",
      },
      {
        role: "assistant",
        text: "Yes — type /web in Instagram anytime to open this exact thread in Zenoxi Web.",
        badge: "/web Continuity",
      },
    ],
  },
  {
    id: "resume",
    title: "Resume ATS Audit",
    tag: "PDF · 10 MB",
    messages: [
      {
        role: "user",
        text: "Compare my attached backend_resume.pdf against this Senior Node.js JD.",
      },
      {
        role: "assistant",
        text: "Your ATS alignment is 86%. Add measurable latency metrics to your Redis caching bullet and include PostgreSQL indexing to reach 95%+.",
        badge: "PDF Parsed · 2 pages",
      },
    ],
  },
  {
    id: "ig",
    title: "/web Instagram Thread",
    tag: "/web Sync",
    messages: [
      {
        role: "user",
        text: "Summarize the project roadmap we discussed in Instagram DMs.",
      },
      {
        role: "assistant",
        text: "Synced from your Instagram thread: 1) Ship /ai-chat streaming UI, 2) Enable PDF lead capture on website AI chatbots, 3) Export A4 resume PDFs.",
        badge: "Synced via /web",
      },
    ],
  },
  {
    id: "pdf",
    title: "PDF Contract Summary",
    tag: "Docs",
    messages: [
      {
        role: "user",
        text: "Highlight key renewal and termination clauses from vendor_agreement.pdf.",
      },
      {
        role: "assistant",
        text: "Section 4.2 specifies a 30-day written notice before annual auto-renewal. No early-exit fee applies within the first 14 days.",
        badge: "Grounded Answer",
      },
    ],
  },
];

const QUICK_PROMPTS = [
  {
    label: "Summarize a PDF",
    prompt: "Summarize the key findings from my uploaded Q4_report.pdf.",
    reply: "Extracted 3 executive takeaways, 4 revenue tables, and action items from Q4_report.pdf — ready for follow-up questions.",
    badge: "PDF Parsed · 10 MB",
  },
  {
    label: "Live Web Search",
    prompt: "What changed in React 19 compiler and server actions?",
    reply: "React 19 stabilizes Server Actions, `useActionState`, and automatic memoization via the React Compiler across SSR and client bundles.",
    badge: "Web Search · 4 sources",
  },
  {
    label: "Sync /web thread",
    prompt: "Open my Instagram /web thread here so I can attach code.",
    reply: "Synced your Instagram conversation. Drop your `.jsx` or `.py` file below and we'll continue right where you left off.",
    badge: "/web Continuity",
  },
];

/**
 * Hero workspace preview for `/ai-chat`:
 * - Desktop: 16:10 MacBook ChatGPT-style window with macOS topbar, sidebar, AuraOrb stream, and composer.
 * - Mobile: iPhone 18 Pro Max mockup with 3-line expandable sidebar drawer and 3 bottom tabs (AI Chat, Resume, Website Agent).
 */
export default function ChatMacWindow({ onSignIn }) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false
  );
  const [mobileTab, setMobileTab] = useState("chat");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [threads, setThreads] = useState(SAMPLE_THREADS);
  const [activeId, setActiveId] = useState(SAMPLE_THREADS[0].id);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [webSearch, setWebSearch] = useState(true);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const onMq = (e) => setIsMobile(e.matches);
    mq.addEventListener("change", onMq);
    return () => mq.removeEventListener("change", onMq);
  }, []);

  useEffect(() => {
    if (isMobile) {
      setScale(1);
      return undefined;
    }
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(Math.min(1, w / 1120));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile]);

  const activeThread = threads.find((t) => t.id === activeId) || threads[0];

  const handleNewChat = () => {
    const newId = `new-${Date.now()}`;
    const fresh = {
      id: newId,
      title: "New Conversation",
      tag: "Live",
      messages: [
        {
          role: "assistant",
          text: "Ask anything, toggle Web Search, or attach a PDF up to 10 MB to get started.",
          badge: "Zenoxi 2.0",
        },
      ],
    };
    setThreads((prev) => [fresh, ...prev]);
    setActiveId(newId);
  };

  const handleQuickPrompt = (item) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              messages: [
                ...t.messages,
                { role: "user", text: item.prompt },
                { role: "assistant", text: item.reply, badge: item.badge },
              ],
            }
          : t
      )
    );
    setMobileTab("chat");
  };

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              title: t.title === "New Conversation" ? trimmed.slice(0, 28) : t.title,
              messages: [
                ...t.messages,
                { role: "user", text: trimmed },
                {
                  role: "assistant",
                  text: "Ready to run live in the full Zenoxi workspace with streaming answers, web search, and file uploads.",
                  badge: webSearch ? "Web Search Ready" : "Workspace Preview",
                },
              ],
            }
          : t
      )
    );
    setDraft("");
  };

  if (isMobile) {
    return (
      <div className="ai-phone-wrap">
        <div className="ai-phone-shell" role="region" aria-label="iPhone 18 Pro Max Zenoxi workspace preview">
          <img
            src="/iphone-mockup.png"
            alt=""
            className="ai-phone-device-img"
            aria-hidden="true"
          />

          <div className="ai-phone-frame">
            <div className="ai-phone-status" aria-hidden="true">
              <span className="ai-phone-time">9:41</span>
              <span className="ai-phone-icons">
                {/* iOS Cellular Signal Bars */}
                <svg width="15" height="10" viewBox="0 0 17 11" fill="currentColor">
                  <rect x="0.5" y="7" width="2.8" height="4" rx="0.9" />
                  <rect x="4.8" y="5" width="2.8" height="6" rx="0.9" />
                  <rect x="9.1" y="2.8" width="2.8" height="8.2" rx="0.9" />
                  <rect x="13.4" y="0.5" width="2.8" height="10.5" rx="0.9" />
                </svg>
                {/* iOS Wi-Fi */}
                <svg width="14" height="10" viewBox="0 0 16 12" fill="currentColor">
                  <path d="M8 9.6a1.35 1.35 0 1 1 0 2.7 1.35 1.35 0 0 1 0-2.7Zm-3.15-2.1a4.75 4.75 0 0 1 6.3 0 .75.75 0 0 1-1.02 1.1 3.25 3.25 0 0 0-4.26 0 .75.75 0 0 1-1.02-1.1Zm-2.5-2.6a8.3 8.3 0 0 1 11.3 0 .75.75 0 1 1-1.03 1.09 6.8 6.8 0 0 0-9.24 0 .75.75 0 0 1-1.03-1.09ZM.25 2.35a11.8 11.8 0 0 1 15.5 0 .75.75 0 1 1-1.01 1.11 10.3 10.3 0 0 0-13.48 0A.75.75 0 1 1 .25 2.35Z" />
                </svg>
                {/* iOS Battery */}
                <svg width="21" height="11" viewBox="0 0 25 12" fill="none">
                  <rect x="0.75" y="0.75" width="20.5" height="10.5" rx="3" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" />
                  <rect x="2.2" y="2.2" width="17.6" height="7.6" rx="1.6" fill="currentColor" />
                  <path d="M22.8 4.1v3.8a1.4 1.4 0 0 0 0-3.8Z" fill="currentColor" fillOpacity="0.45" />
                </svg>
              </span>
            </div>

            <div className="ai-phone-header">
              <div className="ai-phone-brand">
                <button
                  type="button"
                  className="ai-phone-menu-btn"
                  onClick={() => setMobileSidebarOpen((v) => !v)}
                  aria-label="Toggle chat sidebar"
                  aria-expanded={mobileSidebarOpen}
                >
                  {mobileSidebarOpen ? <X size={15} /> : <Menu size={15} />}
                </button>
                <AuraOrb size={18} />
                <span>Zenoxi</span>
              </div>
              <button type="button" className="ai-phone-open-btn" onClick={onSignIn}>
                Open App
              </button>
            </div>

            <div className="ai-phone-body">
              {mobileSidebarOpen && (
                <aside className="ai-phone-drawer" aria-label="Mobile chat history">
                  <button
                    type="button"
                    className="ai-mac-new-btn"
                    onClick={() => {
                      handleNewChat();
                      setMobileTab("chat");
                      setMobileSidebarOpen(false);
                    }}
                  >
                    <Plus size={14} />
                    <span>New chat</span>
                  </button>
                  <div className="ai-mac-side-label">Recent</div>
                  <ul className="ai-mac-thread-list">
                    {threads.map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          className={`ai-mac-thread-btn${t.id === activeThread.id ? " is-active" : ""}`}
                          onClick={() => {
                            setActiveId(t.id);
                            setMobileTab("chat");
                            setMobileSidebarOpen(false);
                          }}
                        >
                          <MessageSquare size={13} />
                          <span className="ai-mac-thread-title">{t.title}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="ai-mac-side-foot">
                    <div className="ai-mac-profile">
                      <span className="ai-mac-profile-avatar" aria-hidden="true">
                        <User size={13} />
                      </span>
                      <span className="ai-mac-profile-name">Guest User</span>
                    </div>
                    <span className="ai-mac-side-plan">Free</span>
                  </div>
                </aside>
              )}

              {mobileTab === "chat" && (
                <>
                  <div className="ai-phone-messages">
                    {activeThread.messages.slice(0, 3).map((m, idx) => (
                      <div key={idx} className={`ai-mac-msg is-${m.role}`}>
                        {m.role === "assistant" && (
                          <div className="ai-mac-avatar">
                            <AuraOrb size={18} thinking />
                            <span className="ai-mac-sender">Zenoxi</span>
                          </div>
                        )}
                        <div className="ai-mac-bubble">
                          <p>{m.text}</p>
                          {m.badge && (
                            <span className="ai-mac-badge">
                              <Sparkles size={10} />
                              {m.badge}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  <form className="ai-phone-composer" onSubmit={handleSend}>
                    <button
                      type="button"
                      className="ai-phone-voice-btn"
                      onClick={onSignIn}
                      aria-label="Files"
                    >
                      <Paperclip size={14} />
                    </button>
                    <input
                      type="text"
                      className="ai-mac-input"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Message Zenoxi..."
                      aria-label="Message Zenoxi"
                    />
                    <button
                      type="button"
                      className="ai-phone-voice-btn"
                      onClick={onSignIn}
                      aria-label="Voice input"
                    >
                      <Mic size={14} />
                    </button>
                    <button type="submit" className="ai-mac-send-btn" aria-label="Send message">
                      <ArrowUp size={14} />
                    </button>
                  </form>
                </>
              )}

              {mobileTab === "resume" && (
                <div className="ai-phone-tab-card">
                  <span className="ai-phone-tab-badge">Free ATS Tools</span>
                  <h3>Resume Match &amp; Tailoring</h3>
                  <p>Check ATS alignment, tailor bullet points to any JD, and export clean A4 PDFs without paywalls.</p>
                  <a href="/resume-tools" className="ai-phone-tab-cta">
                    Open Resume Tools
                  </a>
                </div>
              )}

              {mobileTab === "agent" && (
                <div className="ai-phone-tab-card">
                  <span className="ai-phone-tab-badge">24/7 Live</span>
                  <h3>Website AI Chatbot</h3>
                  <p>Embed a PDF-trained AI assistant on your site with lead capture and customizable orb behavior.</p>
                  <a href="/website-agent" className="ai-phone-tab-cta">
                    Open Website AI Chatbot
                  </a>
                </div>
              )}
            </div>

            <nav className="ai-phone-tabs" aria-label="Mobile workspace tabs">
              <button
                type="button"
                className={`ai-phone-tab${mobileTab === "chat" ? " is-active" : ""}`}
                onClick={() => setMobileTab("chat")}
              >
                <svg width="20" height="19" viewBox="0 0 24 22" fill="none" aria-hidden="true">
                  {mobileTab === "chat" ? (
                    <path
                      d="M12 1.5C5.9 1.5 1.2 5.4 1.2 10.3c0 2.5 1.2 4.8 3.3 6.4-.3 1.4-1.1 2.9-2.2 3.8-.3.2-.1.7.3.7 2-.1 4.1-.9 5.6-2 1.2.3 2.5.5 3.8.5 6.1 0 10.8-3.9 10.8-8.9S18.1 1.5 12 1.5Z"
                      fill="currentColor"
                    />
                  ) : (
                    <path
                      d="M12 2.2C6.4 2.2 2 5.8 2 10.3c0 2.3 1.1 4.4 3 5.9l.4.3-.1.5c-.2 1-.7 2-1.3 2.8 1.3-.3 2.6-.9 3.6-1.6l.4-.3.5.1c1.1.3 2.3.4 3.5.4 5.6 0 10-3.6 10-8.1S17.6 2.2 12 2.2Z"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>
                <span>AI Chat</span>
              </button>
              <button
                type="button"
                className={`ai-phone-tab${mobileTab === "resume" ? " is-active" : ""}`}
                onClick={() => setMobileTab("resume")}
              >
                <svg width="18" height="20" viewBox="0 0 20 24" fill="none" aria-hidden="true">
                  {mobileTab === "resume" ? (
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M4.5 1.5h7.6c.6 0 1.2.25 1.6.68l4.1 4.1c.43.42.68 1 .68 1.62V19.5A3 3 0 0 1 15.5 22.5h-11a3 3 0 0 1-3-3v-15a3 3 0 0 1 3-3Zm8 1.9V7c0 .55.45 1 1 1h3.6L12.5 3.4ZM5.5 11.2a.8.8 0 0 0 0 1.6h9a.8.8 0 0 0 0-1.6h-9Zm0 4a.8.8 0 0 0 0 1.6h6.5a.8.8 0 0 0 0-1.6H5.5Z"
                      fill="currentColor"
                    />
                  ) : (
                    <>
                      <path
                        d="M5 2.2h6.8l5 5v12.3a2.3 2.3 0 0 1-2.3 2.3H5a2.3 2.3 0 0 1-2.3-2.3V4.5A2.3 2.3 0 0 1 5 2.2Z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <path d="M11.6 2.4V7.4h5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                      <path d="M6.2 12h7.6M6.2 15.8h5.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    </>
                  )}
                </svg>
                <span>Resume</span>
              </button>
              <button
                type="button"
                className={`ai-phone-tab${mobileTab === "agent" ? " is-active" : ""}`}
                onClick={() => setMobileTab("agent")}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  {mobileTab === "agent" ? (
                    <path
                      d="M12 2a9.8 9.8 0 1 0 0 19.6A9.8 9.8 0 0 0 12 2Zm3.9 7.8c.7 0 1.2.6 1.2 1.3s-.5 1.3-1.2 1.3-1.2-.6-1.2-1.3.5-1.3 1.2-1.3Zm-7.8 0c.7 0 1.2.6 1.2 1.3s-.5 1.3-1.2 1.3-1.2-.6-1.2-1.3.5-1.3 1.2-1.3Zm8.1 5.4c-.9 1.6-2.5 2.5-4.2 2.5s-3.3-.9-4.2-2.5a.8.8 0 0 1 1.4-.8c.6 1.1 1.6 1.7 2.8 1.7s2.2-.6 2.8-1.7a.8.8 0 0 1 1.4.8Z"
                      fill="currentColor"
                    />
                  ) : (
                    <>
                      <circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.75" />
                      <circle cx="8.8" cy="10.8" r="1.15" fill="currentColor" />
                      <circle cx="15.2" cy="10.8" r="1.15" fill="currentColor" />
                      <path d="M8.6 15c.9 1.2 2.1 1.8 3.4 1.8s2.5-.6 3.4-1.8" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
                    </>
                  )}
                </svg>
                <span>Website AI Chatbot</span>
              </button>
            </nav>

            <div className="ai-phone-home-bar" aria-hidden="true" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      className="ai-mac-wrap"
      style={{ height: `${Math.round(700 * scale)}px` }}
    >
      <div
        className="ai-mac-window"
        role="region"
        aria-label="Zenoxi AI Chat workspace preview"
        style={
          scale < 1
            ? { transform: `scale(${scale})`, transformOrigin: "top left" }
            : undefined
        }
      >
        <div className="ai-mac-topbar">
          <div className="ai-mac-top-left">
            <div className="ai-mac-lights" aria-hidden="true">
              <span className="ai-mac-dot is-red" />
              <span className="ai-mac-dot is-yellow" />
              <span className="ai-mac-dot is-green" />
            </div>
            <button
              type="button"
              className="ai-mac-icon-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
            >
              <PanelLeft size={15} />
            </button>
            <div className="ai-mac-model-pill">
              <AuraOrb size={16} />
              <span>Zenoxi 2.0</span>
              <span className="ai-mac-model-tag">Web + Files</span>
            </div>
          </div>

          <div className="ai-mac-top-right">
            <span className="ai-mac-status">
              <span className="ai-mac-live-dot" aria-hidden="true" />
              Live
            </span>
            <button type="button" className="ai-mac-open-btn" onClick={onSignIn}>
              Open App
            </button>
          </div>
        </div>

        <div className={`ai-mac-body${sidebarOpen ? "" : " is-collapsed"}`}>
          {sidebarOpen && (
            <aside className="ai-mac-sidebar" aria-label="Chat history">
              <button type="button" className="ai-mac-new-btn" onClick={handleNewChat}>
                <Plus size={14} />
                <span>New chat</span>
              </button>

              <div className="ai-mac-side-label">Recent</div>
              <ul className="ai-mac-thread-list">
                {threads.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      className={`ai-mac-thread-btn${t.id === activeThread.id ? " is-active" : ""}`}
                      onClick={() => setActiveId(t.id)}
                    >
                      <MessageSquare size={13} />
                      <span className="ai-mac-thread-title">{t.title}</span>
                    </button>
                  </li>
                ))}
              </ul>

              <div className="ai-mac-side-foot">
                <div className="ai-mac-profile">
                  <span className="ai-mac-profile-avatar" aria-hidden="true">
                    <User size={14} />
                  </span>
                  <span className="ai-mac-profile-name">Guest User</span>
                </div>
                <span className="ai-mac-side-plan">Free</span>
              </div>
            </aside>
          )}

          <div className="ai-mac-main">
            <div className="ai-mac-messages">
              {activeThread.messages.map((m, idx) => (
                <div key={idx} className={`ai-mac-msg is-${m.role}`}>
                  {m.role === "assistant" && (
                    <div className="ai-mac-avatar">
                      <AuraOrb size={20} thinking />
                      <span className="ai-mac-sender">Zenoxi</span>
                    </div>
                  )}
                  <div className="ai-mac-bubble">
                    <p>{m.text}</p>
                    {m.badge && (
                      <span className="ai-mac-badge">
                        <Sparkles size={11} />
                        {m.badge}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="ai-mac-prompts" aria-label="Quick chatbot prompts">
              {QUICK_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="ai-mac-prompt-chip"
                  onClick={() => handleQuickPrompt(item)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form className="ai-mac-composer" onSubmit={handleSend}>
              <div className="ai-mac-input-row">
                <input
                  type="text"
                  className="ai-mac-input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Message Zenoxi — ask anything, search the web, or /web..."
                  aria-label="Message Zenoxi"
                />
              </div>
              <div className="ai-mac-comp-foot">
                <div className="ai-mac-comp-tools">
                  <button
                    type="button"
                    className="ai-mac-tool-btn"
                    onClick={onSignIn}
                    aria-label="Attach files"
                  >
                    <Paperclip size={14} />
                    <span>Files</span>
                  </button>
                  <button
                    type="button"
                    className={`ai-mac-tool-btn${webSearch ? " is-on" : ""}`}
                    onClick={() => setWebSearch((v) => !v)}
                    aria-pressed={webSearch}
                  >
                    <Globe size={14} />
                    <span>Web Search</span>
                  </button>
                </div>
                <div className="ai-mac-comp-actions">
                  <button
                    type="button"
                    className="ai-mac-voice-btn"
                    onClick={onSignIn}
                    aria-label="Voice input"
                  >
                    <Mic size={15} />
                  </button>
                  <button
                    type="submit"
                    className="ai-mac-send-btn"
                    aria-label="Send message"
                  >
                    <ArrowUp size={15} />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
