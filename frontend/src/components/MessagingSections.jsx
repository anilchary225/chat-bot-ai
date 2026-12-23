import { useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  BatteryFull,
  ChevronLeft,
  Heart,
  Image as ImageIcon,
  Instagram,
  MessageCircle,
  Mic,
  MoreHorizontal,
  Paperclip,
  Phone,
  Plus,
  Signal,
  Video,
  Wifi,
} from "lucide-react";
import MaskedLinesReveal from "./MaskedLinesReveal";
import LuminousType from "./LuminousType";
import Orb3D from "./Orb3D";
import ZenoxiWordmark from "./ZenoxiWordmark";
import FAQFlexRail from "./FAQFlexRail";

export const MESSAGING_FAQS = [
  {
    question: "How does /web continue my Instagram chat in Zenoxi?",
    answer:
      "Send /web inside your Instagram DM conversation with Zenoxi. You’ll receive a private one-time link that opens the exact same thread in Zenoxi Web with full file upload, web search, and history.",
  },
  {
    question: "Do I lose context when moving from Instagram to the web app?",
    answer:
      "No. Your recent Instagram messages and topic carry straight into the Zenoxi workspace so you can pick up without repeating yourself.",
  },
  {
    question: "When will WhatsApp chat be available?",
    answer:
      "WhatsApp continuity is currently in preparation. Once live, you’ll be able to chat on WhatsApp and send /web to continue in Zenoxi just like Instagram.",
  },
  {
    question: "Is my /web handoff link private?",
    answer:
      "Yes. Each /web link is generated for your conversation so only you can open and continue it inside your Zenoxi account.",
  },
];

const HANDOFF_STEPS = [
  {
    num: "1",
    title: "Chat in DMs",
    desc: "Message Zenoxi on Instagram anytime — and soon on WhatsApp — just like any contact.",
    visual: "dm",
  },
  {
    num: "2",
    title: "Send /web",
    desc: "Need file uploads, resume tools, or deeper web research? Send /web in the chat.",
    visual: "command",
  },
  {
    num: "3",
    title: "Continue in Zenoxi",
    desc: "Open your private handoff link and keep the exact same thread moving in the full workspace.",
    visual: "workspace",
  },
];

function TimelineStepVisual({ kind }) {
  if (kind === "dm") {
    return (
      <div className="vt-visual-surface is-dm">
        <div className="vt-visual-chip">
          <Instagram size={13} aria-hidden="true" />
          <span>Instagram DM</span>
          <span className="vt-sep">·</span>
          <MessageCircle size={13} aria-hidden="true" />
          <span>WhatsApp</span>
        </div>
        <div className="vt-chat-stack">
          <div className="vt-bubble is-user">Can you help tailor my resume for a job?</div>
          <div className="vt-bubble is-ai">
            Yes! Send <code>/web</code> whenever you want to upload your PDF and edit it in Zenoxi.
          </div>
        </div>
      </div>
    );
  }
  if (kind === "command") {
    return (
      <div className="vt-visual-surface is-cmd">
        <div className="vt-cmd-pill">/web</div>
        <div className="vt-link-preview">
          <span>Private one-time handoff link</span>
          <strong>
            zenoxi.vercel.app/c/thread-sync <ArrowRight size={14} aria-hidden="true" />
          </strong>
        </div>
      </div>
    );
  }
  return (
    <div className="vt-visual-surface is-ws">
      <div className="vt-ws-top">
        <ZenoxiWordmark />
        <span className="vt-ws-badge">Context Synced</span>
      </div>
      <div className="vt-ws-tools">
        <span>
          <Paperclip size={13} aria-hidden="true" /> resume-2026.pdf
        </span>
        <span>Web Search Ready</span>
      </div>
    </div>
  );
}

function TimelineStepRow({ step, idx, activeLimit, reduce }) {
  const rowRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: rowRef,
    offset: ["start 88%", "center 52%"],
  });

  const textBlur = useTransform(scrollYProgress, [0, 0.75, 1], ["blur(6px)", "blur(1px)", "blur(0px)"]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.65, 1], [0.25, 0.85, 1]);
  const curtainScaleY = useTransform(scrollYProgress, [0, 0.85, 1], [0.12, 0.94, 1]);
  const mediaOpacity = useTransform(scrollYProgress, [0, 0.55, 1], [0.25, 0.9, 1]);

  const isReached = reduce || activeLimit >= idx;
  const isEven = idx % 2 === 1;

  return (
    <div
      ref={rowRef}
      className={`vt-row${isEven ? " is-even" : " is-odd"}`}
    >
      <div
        className={`vt-marker${isReached ? " is-active" : ""}`}
        aria-hidden="true"
      >
        {step.num}
      </div>

      <motion.div
        className="vt-text-col"
        style={reduce ? undefined : { filter: textBlur, opacity: textOpacity }}
      >
        <h3>{step.title}</h3>
        <p>{step.desc}</p>
      </motion.div>

      <div className="vt-media-col">
        <motion.div
          className="vt-media-curtain"
          style={reduce ? undefined : { scaleY: curtainScaleY, opacity: mediaOpacity }}
        >
          <TimelineStepVisual kind={step.visual} />
        </motion.div>
      </div>
    </div>
  );
}

/**
 * Unified single-page showcase for Instagram DM & WhatsApp Continuity (/messaging).
 */
export default function MessagingPage({ onSignIn }) {
  const [channel, setChannel] = useState("instagram"); // "instagram" | "whatsapp"
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const heroRef = useRef(null);
  const railRef = useRef(null);
  const reduce = useReducedMotion();

  const { scrollYProgress: railProgress } = useScroll({
    target: railRef,
    offset: ["start 62%", "end 62%"],
  });

  useMotionValueEvent(railProgress, "change", (latest) => {
    if (latest >= 0.72) setActiveStepIdx(2);
    else if (latest >= 0.34) setActiveStepIdx(1);
    else setActiveStepIdx(0);
  });

  return (
    <div className="msg-page">
      {/* Hero */}
      <section ref={heroRef} className="msg-hero" aria-labelledby="msg-hero-title">
        <div className="msg-hero-inner">
          <MaskedLinesReveal
            as="span"
            className="new-hero-eyebrow"
            delay={0.04}
            lines={["INSTAGRAM & WHATSAPP CONTINUITY"]}
          />
          <LuminousType
            as="h1"
            id="msg-hero-title"
            delay={0.08}
            stagger={0.09}
            className="msg-hero-title"
            lines={["Start in DMs.", "Continue in Zenoxi."]}
          />
          <motion.p
            className="msg-hero-sub"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            Chat with Zenoxi on Instagram today — and on WhatsApp soon. Send <code>/web</code>{" "}
            anytime to open the exact same conversation in the full workspace with files, web
            search, and resume tools.
          </motion.p>

          <motion.div
            className="msg-channel-switch"
            role="tablist"
            aria-label="Messaging channels"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
          >
            {[
              { id: "instagram", Icon: Instagram, label: "Instagram", badge: "Live", kind: "is-live" },
              { id: "whatsapp", Icon: MessageCircle, label: "WhatsApp", badge: "Soon", kind: "is-soon" },
            ].map(({ id, Icon, label, badge, kind }) => {
              const isActive = channel === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`msg-switch-btn${isActive ? " is-active" : ""}`}
                  onClick={() => setChannel(id)}
                >
                  {isActive && (
                    <motion.span
                      layoutId="msg-switch-pill"
                      className="msg-switch-active-bg"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="msg-switch-content">
                    <Icon size={14} aria-hidden="true" />
                    <span>{label}</span>
                    <em className={`msg-status-pill ${kind}`}>{badge}</em>
                  </span>
                </button>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Interactive Channel Preview + Web Handoff */}
      <section className="msg-showcase-section" aria-label="Instagram and WhatsApp handoff preview">
        <div className="msg-showcase-grid">
          {/* Left: Active Phone Channel Preview */}
          <div className="msg-channel-card">
            {channel === "instagram" ? (
              <div className="msg-phone-wrap">
                <div className="phone-mockup" aria-label="iPhone Instagram DM preview">
                  <div className="phone-screen">
                    <div className="iphone-top">
                      <div className="iphone-status">
                        <span>9:41</span>
                        <span className="iphone-status-icons">
                          <Signal size={12} />
                          <Wifi size={13} />
                          <BatteryFull size={16} />
                        </span>
                      </div>
                      <div className="phone-dynamic-island">
                        <span />
                        <i />
                      </div>
                    </div>
                    <div className="ig-header">
                      <ChevronLeft size={23} />
                      <span className="ig-header-avatar">
                        <Orb3D size={32} state="idle" />
                      </span>
                      <span className="ig-header-name">
                        <strong>zenoxi.ai</strong>
                        <small>
                          <ZenoxiWordmark />
                        </small>
                      </span>
                      <Phone size={19} />
                      <Video size={20} />
                      <MoreHorizontal size={20} />
                    </div>
                    <div className="ig-chat">
                      <div className="ig-chat-date">Today 9:41 AM</div>
                      <div className="ig-msg user">
                        <div className="ig-bubble">Can you help tailor my resume for a job?</div>
                      </div>
                      <div className="ig-msg bot">
                        <div className="ig-avatar">
                          <Orb3D size={23} state="idle" />
                        </div>
                        <div className="ig-bubble">
                          Yes. Send /web to open this chat in Zenoxi, where you can upload your resume.
                        </div>
                      </div>
                      <div className="ig-msg user">
                        <div className="ig-bubble ig-command">/web</div>
                      </div>
                      <div className="ig-msg bot special">
                        <div className="ig-avatar">
                          <Orb3D size={23} state="idle" />
                        </div>
                        <div className="ig-bubble ig-link-card">
                          <span>zenoxi.vercel.app</span>
                          <strong>
                            Continue in Zenoxi <ArrowRight size={13} />
                          </strong>
                        </div>
                      </div>
                    </div>
                    <div className="ig-composer">
                      <Plus size={19} />
                      <div className="ig-compose-field">
                        <span>Message...</span>
                        <Mic size={17} />
                        <ImageIcon size={17} />
                        <Heart size={17} />
                      </div>
                    </div>
                    <div className="iphone-home-indicator" aria-hidden="true">
                      <span />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="msg-phone-wrap">
                <div className="phone-mockup" aria-label="iPhone WhatsApp chat preview">
                  <div className="phone-screen wa-phone-screen">
                    <div className="iphone-top wa-phone-status">
                      <div className="iphone-status">
                        <span>9:41</span>
                        <span className="iphone-status-icons">
                          <Signal size={12} />
                          <Wifi size={13} />
                          <BatteryFull size={16} />
                        </span>
                      </div>
                      <div className="phone-dynamic-island">
                        <span />
                        <i />
                      </div>
                    </div>
                    <div className="wa-phone-header">
                      <ChevronLeft size={22} />
                      <span className="ig-header-avatar">
                        <Orb3D size={32} state="idle" />
                      </span>
                      <span className="wa-phone-header-name">
                        <strong>zenoxi.ai</strong>
                        <small>WhatsApp · Coming soon</small>
                      </span>
                      <Video size={19} />
                      <Phone size={18} />
                    </div>
                    <div className="wa-phone-chat">
                      <div className="wa-phone-date">Today</div>
                      <div className="wa-phone-msg is-user">
                        <div className="wa-phone-bubble">
                          Can we keep this conversation going on web?
                          <span className="wa-phone-meta">9:40 AM ✓✓</span>
                        </div>
                      </div>
                      <div className="wa-phone-msg is-bot">
                        <div className="wa-phone-bubble">
                          WhatsApp chat is coming soon to Zenoxi. Send /web to continue in the full workspace.
                          <span className="wa-phone-meta">9:41 AM</span>
                        </div>
                      </div>
                      <div className="wa-phone-msg is-user">
                        <div className="wa-phone-bubble is-cmd">
                          /web
                          <span className="wa-phone-meta">9:41 AM ✓✓</span>
                        </div>
                      </div>
                      <div className="wa-phone-msg is-bot">
                        <div className="wa-phone-bubble wa-phone-link-card">
                          <span>zenoxi.vercel.app</span>
                          <strong>
                            Continue in Zenoxi <ArrowRight size={13} />
                          </strong>
                        </div>
                      </div>
                    </div>
                    <div className="wa-phone-composer">
                      <Plus size={19} />
                      <div className="wa-phone-compose-field">
                        <span>Message</span>
                        <ImageIcon size={16} />
                        <Mic size={16} />
                      </div>
                    </div>
                    <div className="iphone-home-indicator wa-phone-home" aria-hidden="true">
                      <span />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Zenoxi Web Workspace Continuity + CTA */}
          <div className="msg-handoff-col">
            <div className="msg-handoff-badge">
              {channel === "instagram" ? (
                <>
                  <Instagram size={14} aria-hidden="true" />
                  <span>Instagram DM → Zenoxi Web</span>
                </>
              ) : (
                <>
                  <MessageCircle size={14} aria-hidden="true" />
                  <span>WhatsApp → Zenoxi Web (Coming soon)</span>
                </>
              )}
            </div>

            <h2>Your conversation keeps its full context</h2>
            <p>
              {channel === "instagram"
                ? "Start quickly inside Instagram DMs. Whenever you need PDF uploads, web search with sources, or resume tailoring, send /web and continue seamlessly."
                : "WhatsApp chat is on the way. You’ll be able to message Zenoxi on WhatsApp and jump straight into the web workspace whenever you need heavier tools."}
            </p>

            <div className="msg-mac-window">
              <div className="msg-mac-topbar">
                <div className="msg-mac-lights" aria-hidden="true">
                  <span className="msg-mac-dot is-red" />
                  <span className="msg-mac-dot is-yellow" />
                  <span className="msg-mac-dot is-green" />
                </div>
                <div className="msg-mac-url">
                  <span>
                    {channel === "instagram"
                      ? "zenoxi.ai/chat?from=instagram"
                      : "zenoxi.ai/chat?from=whatsapp"}
                  </span>
                </div>
                <span className="msg-mac-source">
                  {channel === "instagram" ? (
                    <>
                      <Instagram size={12} aria-hidden="true" />
                      <span>Via Instagram</span>
                    </>
                  ) : (
                    <>
                      <MessageCircle size={12} aria-hidden="true" />
                      <span>Via WhatsApp</span>
                    </>
                  )}
                </span>
              </div>

              <div className="msg-mac-body">
                <div className="msg-mac-sync-bar">
                  <ZenoxiWordmark />
                  <span className="msg-mac-sync-pill">
                    <span className="msg-mac-sync-dot" aria-hidden="true" />
                    {channel === "instagram" ? "Thread synced via /web" : "Preview handoff"}
                  </span>
                </div>

                <div className="msg-mac-messages">
                  <div className="msg-mac-msg is-user">
                    <div className="msg-mac-bubble">
                      {channel === "instagram"
                        ? "Can you help tailor my resume for a job?"
                        : "Can we keep this conversation going on web?"}
                    </div>
                  </div>
                  <div className="msg-mac-msg is-ai">
                    <span className="msg-mac-avatar" aria-hidden="true">
                      <Orb3D size={24} state="idle" />
                    </span>
                    <div className="msg-mac-bubble">
                      {channel === "instagram"
                        ? "Upload your resume here and we’ll pick up from where we left off."
                        : "Your thread is synced — attach files, run web search, or export documents here."}
                    </div>
                  </div>
                </div>

                <div className="msg-mac-composer">
                  <span className="msg-mac-attach" aria-hidden="true">
                    <Paperclip size={14} />
                  </span>
                  <span className="msg-mac-placeholder">Message Zenoxi...</span>
                  <span className="msg-mac-send" aria-hidden="true">
                    <ArrowRight size={13} />
                  </span>
                </div>
              </div>
            </div>

            <div className="msg-handoff-actions">
              <button type="button" className="rh51-pill-btn" onClick={onSignIn}>
                Open Zenoxi Workspace
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Visuals Timeline: HOW /WEB HANDOFF WORKS */}
      <section className="vt-section" aria-labelledby="msg-steps-title">
        <div className="vt-inner">
          <div className="vt-head">
            <MaskedLinesReveal
              as="span"
              className="new-hero-eyebrow"
              trigger="scroll"
              delay={0.04}
              lines={["HOW /WEB HANDOFF WORKS"]}
            />
            <LuminousType
              as="h2"
              id="msg-steps-title"
              trigger="scroll"
              delay={0.08}
              stagger={0.08}
              className="vt-title"
              lines={["Three steps from DM", "to full workspace."]}
            />
          </div>

          <div ref={railRef} className="vt-timeline">
            <div className="vt-rail" aria-hidden="true">
              <div className="vt-rail-track" />
              <motion.div
                className="vt-rail-fill"
                style={reduce ? { scaleY: 1 } : { scaleY: railProgress }}
              />
            </div>

            <div className="vt-rows">
              {HANDOFF_STEPS.map((step, idx) => (
                <TimelineStepRow
                  key={step.num}
                  step={step}
                  idx={idx}
                  activeLimit={activeStepIdx}
                  reduce={Boolean(reduce)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <FAQFlexRail items={MESSAGING_FAQS} />
    </div>
  );
}
