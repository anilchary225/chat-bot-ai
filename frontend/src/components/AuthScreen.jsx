import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  FileText,
  Instagram,
  LoaderCircle,
  Mail,
  MessageSquare,
  User,
} from "lucide-react";
import Orb from "./Orb";
import ZenoxiWordmark from "./ZenoxiWordmark";
import ThemeToggle from "./ThemeToggle";
import MaskedLinesReveal from "./MaskedLinesReveal";
import LuminousType from "./LuminousType";
import GoogleButton, { googleEnabled } from "./GoogleButton";
import { setToken } from "../auth";
import "./NewLanding.css";

const AUTH_PILLARS = [
  {
    id: "chat",
    Icon: MessageSquare,
    label: "AI Chat",
    badge: "Web + Docs",
    headline: "Ask, search the web, and analyze files in one thread.",
    preview: "Summarizing Q4-launch-brief.pdf with 4 cited web sources…",
  },
  {
    id: "chatbot",
    Icon: Bot,
    label: "Website AI Chatbot",
    badge: "1-Line Embed",
    headline: "Answer visitors 24/7 from your pages and uploaded docs.",
    preview: "42 pages indexed · Lead captured → Email & WhatsApp preview ready",
  },
  {
    id: "resume",
    Icon: FileText,
    label: "Resume Studio",
    badge: "A4 PDF",
    headline: "Check ATS job match, tailor bullets, and export clean PDFs.",
    preview: "ATS Match 92% · Exported 1-page A4 PDF",
  },
  {
    id: "messaging",
    Icon: Instagram,
    label: "/web Continuity",
    badge: "DM → Web",
    headline: "Start on Instagram DMs and send /web to pick up right here.",
    preview: "Synced thread from @zenoxi.ai DM into full workspace",
  },
];

const spring = { type: "spring", stiffness: 300, damping: 28 };

function CodeInput({ value, onChange, onComplete, disabled, error }) {
  const refs = useRef([]);
  const digits = value.padEnd(6, " ").split("").slice(0, 6);

  const setAt = (index, char) => {
    const next = digits.map((d, i) => (i === index ? char : d)).join("").replace(/\s+$/, "");
    onChange(next);
    if (next.replace(/\s/g, "").length === 6 && !next.includes(" ")) onComplete(next);
  };

  const handleChange = (index, event) => {
    const raw = event.target.value.replace(/\D/g, "");
    if (!raw) return;
    if (raw.length > 1) {  // pasted or autofilled the whole code
      const code = raw.slice(0, 6);
      onChange(code);
      refs.current[Math.min(code.length, 5)]?.focus();
      if (code.length === 6) onComplete(code);
      return;
    }
    setAt(index, raw);
    if (index < 5) refs.current[index + 1]?.focus();
  };

  const handleKey = (index, event) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (digits[index].trim()) setAt(index, " ");
      else if (index > 0) { setAt(index - 1, " "); refs.current[index - 1]?.focus(); }
    } else if (event.key === "ArrowLeft" && index > 0) refs.current[index - 1]?.focus();
    else if (event.key === "ArrowRight" && index < 5) refs.current[index + 1]?.focus();
  };

  useEffect(() => { refs.current[0]?.focus(); }, []);

  return (
    <motion.div
      className={`otp ${error ? "has-error" : ""}`}
      animate={error ? { x: [0, -10, 10, -7, 7, 0] } : { x: 0 }}
      transition={{ duration: 0.4 }}
    >
      {digits.map((digit, i) => (
        <motion.input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          className={digit.trim() ? "filled" : ""}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={i === 0 ? 6 : 1}
          value={digit.trim()}
          disabled={disabled}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKey(i, e)}
          onFocus={(e) => e.target.select()}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0, scale: digit.trim() ? [1, 1.08, 1] : 1 }}
          transition={{ delay: i * 0.04 }}
        />
      ))}
    </motion.div>
  );
}

export default function AuthScreen({ api, onSignedIn }) {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState("signin");
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [activePillar, setActivePillar] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [mobileView, setMobileView] = useState("intro"); // "intro" | "form"
  const termsAcceptedRef = useRef(false);
  const termsId = useId();

  useEffect(() => {
    if (reduce) return undefined;
    const id = window.setInterval(() => {
      setActivePillar((prev) => (prev + 1) % AUTH_PILLARS.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, [reduce]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const fail = (message) => { setError(message); setShake((n) => n + 1); };

  function updateTerms(accepted) {
    termsAcceptedRef.current = accepted;
    setTermsAccepted(accepted);
  }

  const requestCode = async (event) => {
    event?.preventDefault();
    if (busy) return;
    if (!termsAcceptedRef.current) return fail("Accept the Terms of Service to continue.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${api}/api/auth/request-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), mode, name: mode === "signup" ? name.trim() : undefined })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = typeof data.detail === "string" ? data.detail : "Enter a valid email address.";
        const nextMode = res.status === 404 ? "signup" : res.status === 409 ? "signin" : mode;
        if (nextMode !== mode) {
          setMode(nextMode);
          updateTerms(false);
          setStep("email");
        }
        throw new Error(detail);
      }
      setCode("");
      setStep("code");
      setCooldown(data.resend_after || 60);
    } catch (err) {
      fail(err.message || "Couldn't send the code. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async (value = code) => {
    if (busy || !/^\d{6}$/.test(value)) return;
    if (!termsAcceptedRef.current) return fail("Accept the Terms of Service to continue.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${api}/api/auth/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: value })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "That code isn't right.");
      setToken(data.token);
      onSignedIn(data.user);
    } catch (err) {
      setCode("");
      fail(err.message);
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next) => {
    if (busy || next === mode) return;
    setMode(next);
    updateTerms(false);
    setError("");
  };

  const googleSignIn = async (credential) => {
    if (busy || !termsAcceptedRef.current) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${api}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Google sign-in failed.");
      setToken(data.token);
      onSignedIn(data.user);
    } catch (err) {
      fail(err.message);
    } finally {
      setBusy(false);
    }
  };

  const currentPillar = AUTH_PILLARS[activePillar] || AUTH_PILLARS[0];
  const CurrentPillarIcon = currentPillar.Icon;

  const openMobileForm = (nextMode) => {
    setMode(nextMode);
    setStep("email");
    updateTerms(false);
    setError("");
    setMobileView("form");
  };

  return (
    <div className="auth-shell zen-auth-shell" data-mobile-view={mobileView}>
      <header className="new-top-nav">
        <a href="/" className="new-nav-brand footer-logo" aria-label="Zenoxi home">
          <ZenoxiWordmark />
        </a>
        <div className="new-nav-actions">
          <ThemeToggle className="new-theme-toggle" />
          <a href="/" className="new-nav-cta">
            <ArrowLeft size={15} aria-hidden="true" /> Home
          </a>
        </div>
      </header>

      <div className="auth-grid">
        <motion.section
          className="auth-hero"
          initial={reduce ? false : { opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="auth-orb-stage">
            <Orb
              size={84}
              track
              state={busy || isTyping ? "thinking" : "idle"}
            />
          </div>

          <MaskedLinesReveal
            as="span"
            className="new-hero-eyebrow"
            delay={0.04}
            lines={["ZENOXI WORKSPACE"]}
          />

          <LuminousType
            as="h1"
            delay={0.08}
            stagger={0.09}
            className="auth-luminous-title"
            lines={["Sign in to think,", "build, and ship."]}
          />
          <p>One workspace for AI chat, resume tailoring, and AI chatbots for your website.</p>

          {/* Interactive Pillar Switcher */}
          <div className="auth-pillars" role="tablist" aria-label="Zenoxi workspace highlights">
            {AUTH_PILLARS.map((pillar, idx) => {
              const Icon = pillar.Icon;
              const isSelected = idx === activePillar;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`auth-pillar-pill${isSelected ? " is-active" : ""}`}
                  onClick={() => setActivePillar(idx)}
                  onMouseEnter={() => setActivePillar(idx)}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{pillar.label}</span>
                </button>
              );
            })}
          </div>

          {/* Live Animated Preview Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPillar.id}
              className="auth-live-card"
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="auth-live-head">
                <span className="auth-live-title">
                  <CurrentPillarIcon size={14} aria-hidden="true" />
                  <strong>{currentPillar.label}</strong>
                </span>
                <span className="auth-live-badge">{currentPillar.badge}</span>
              </div>
              <p className="auth-live-copy">{currentPillar.headline}</p>
              <div className="auth-live-stream">
                <span className="auth-live-dot" aria-hidden="true" />
                <span>{currentPillar.preview}</span>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Mobile-only entry actions -> opens focused login box view */}
          <div className="auth-mobile-actions">
            <button
              type="button"
              className="auth-mobile-primary"
              onClick={() => openMobileForm("signin")}
            >
              <span>Sign in</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="auth-mobile-secondary"
              onClick={() => openMobileForm("signup")}
            >
              Sign up
            </button>
          </div>
        </motion.section>

        <motion.section
          className="auth-card"
          initial={reduce ? false : { opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...spring, delay: 0.1 }}
        >
          {step === "email" && (
            <button
              type="button"
              className="auth-back auth-mobile-back"
              onClick={() => setMobileView("intro")}
            >
              <ArrowLeft size={15} aria-hidden="true" /> Back
            </button>
          )}
          {/* Step Progress Bar */}
          <div className="auth-step-bar" aria-hidden="true">
            <span className={step === "email" ? "is-current" : "is-done"}>01 Email</span>
            <span className="auth-step-track">
              <motion.span
                className="auth-step-fill"
                animate={{ width: step === "code" ? "100%" : "50%" }}
                transition={{ type: "spring", stiffness: 260, damping: 26 }}
              />
            </span>
            <span className={step === "code" ? "is-current" : ""}>02 Verify</span>
          </div>
          {/* Keyed swap with an enter animation only: a "wait" exit can stall while the
              outgoing form re-renders (busy/cooldown state), leaving the card blank. */}
          {step === "email" ? (
              <motion.form
                key="email"
                onSubmit={requestCode}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="auth-tabs" role="tablist" aria-label="Account access" data-mode={mode}>
                  <span className="auth-tab-bg" aria-hidden="true" />
                  {[["signin", "Sign in"], ["signup", "Sign up"]].map(([key, label]) => (
                    <button key={key} type="button" role="tab" aria-selected={mode === key} className={mode === key ? "on" : ""} onClick={() => switchMode(key)}>
                      {label}
                    </button>
                  ))}
                </div>
                <h2>{mode === "signin" ? "Welcome back" : "Create your account"}</h2>
                <p className="auth-sub">{googleEnabled ? "Continue with Google, or get a 6-digit code by email." : "We'll email you a 6-digit code. No password needed."}</p>

                <div className="auth-consent">
                  <input
                    id={termsId}
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(event) => updateTerms(event.target.checked)}
                    disabled={busy}
                    required
                  />
                  <div>
                    <label htmlFor={termsId}>I agree to the Terms of Service.</label>{" "}
                    <a href="/terms" target="_blank" rel="noopener noreferrer">Read the terms</a>
                  </div>
                </div>

                {googleEnabled && (
                  <>
                    {termsAccepted && !busy ? (
                      <GoogleButton onCredential={googleSignIn} text={mode === "signup" ? "signup_with" : "continue_with"} />
                    ) : (
                      <button type="button" className="auth-google-disabled" disabled>
                        {mode === "signup" ? "Sign up with Google" : "Continue with Google"}
                      </button>
                    )}
                    <div className="auth-divider"><span>or use email</span></div>
                  </>
                )}

                <AnimatePresence initial={false}>
                  {mode === "signup" && (
                    <motion.label
                      className="auth-field"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                    >
                      <span>Name</span>
                      <div><User size={16} /><input value={name} onFocus={() => setIsTyping(true)} onBlur={() => setIsTyping(false)} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" maxLength={60} required /></div>
                    </motion.label>
                  )}
                </AnimatePresence>
                <label className="auth-field">
                  <span>Email</span>
                  <div><Mail size={16} /><input type="email" value={email} onFocus={() => setIsTyping(true)} onBlur={() => setIsTyping(false)} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required /></div>
                </label>

                <AnimatePresence>
                  {error && (
                    <motion.p key={shake} className="auth-error" role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0, x: [0, -6, 6, -3, 3, 0] }} exit={{ opacity: 0 }}>
                      {error}
                    </motion.p>
                  )}
                </AnimatePresence>

                <motion.button className="auth-primary" type="submit" disabled={busy || !termsAccepted} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  {busy ? <LoaderCircle size={17} className="spin" /> : <>Send code <ArrowRight size={17} /></>}
                </motion.button>
                <p className="auth-switch">
                  {mode === "signin" ? "New to Zenoxi? " : "Already have an account? "}
                  <button type="button" onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}>
                    {mode === "signin" ? "Create an account" : "Sign in"}
                  </button>
                </p>
              </motion.form>
            ) : (
              <motion.div
                key="code"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
              >
                <button type="button" className="auth-back" onClick={() => { setStep("email"); setError(""); }}>
                  <ArrowLeft size={15} /> Change email
                </button>
                <motion.div className="auth-mail-icon" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
                  <Mail size={24} />
                </motion.div>
                <h2>Check your email</h2>
                <p className="auth-sub">Enter the 6-digit code we sent to <strong>{email.trim()}</strong>. It expires in 10 minutes.</p>
                <p className="auth-spam">📬 Not in your inbox? Check your <strong>Spam</strong> or <strong>Promotions</strong> folder.</p>
                <CodeInput value={code} onChange={setCode} onComplete={verify} disabled={busy} error={shake} key={shake} />
                <AnimatePresence>
                  {error && (
                    <motion.p className="auth-error" role="alert" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{error}</motion.p>
                  )}
                </AnimatePresence>
                <motion.button className="auth-primary" type="button" disabled={busy || !/^\d{6}$/.test(code)} onClick={() => verify()} whileTap={{ scale: 0.97 }}>
                  {busy ? <LoaderCircle size={17} className="spin" /> : mode === "signup" ? "Create account" : "Sign in"}
                </motion.button>
                <p className="auth-switch">
                  Didn't get it? Check spam, or{" "}
                  <button type="button" disabled={cooldown > 0 || busy} onClick={requestCode}>
                    {cooldown > 0 ? `resend in ${cooldown}s` : "resend the code"}
                  </button>
                </p>
              </motion.div>
          )}
        </motion.section>
      </div>
    </div>
  );
}
