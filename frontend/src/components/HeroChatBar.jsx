import { useId, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUp } from "./DrawingIcons";
import AuraOrb from "./AuraOrb";
import { useSound } from "../sounds/soundEngine";
import clasp from "../sounds/clasp";
import { triggerHaptic } from "../utils/haptics";

const PENDING_PROMPT_KEY = "zenoxi:pending-prompt";

/**
 * Compact centered AI prompt pill ("Ask Zenoxi...") with a hover/focus animated AI border.
 * Expands smoothly when clicked, plays SoundClasp + Android/iOS haptics, and hands off to login -> AI chat.
 */
export default function HeroChatBar({ onSignIn, startDelay = 0.45 }) {
  const [input, setInput] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [stage, setStage] = useState("orb"); // "orb" | "reveal" | "idle"
  const inputRef = useRef(null);
  const switchId = useId();
  const playClasp = useSound(clasp);

  useState(() => {
    const t1 = window.setTimeout(() => setStage("reveal"), (startDelay + 0.35) * 1000);
    const t2 = window.setTimeout(() => setStage("idle"), (startDelay + 1.55) * 1000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  });

  const handleOpen = () => {
    if (!expanded) {
      playClasp();
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        triggerHaptic(14);
      }
    }
    setStage("idle");
    setExpanded(true);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleBlur = () => {
    if (!input.trim() && !thinking) setExpanded(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) {
      handleOpen();
      return;
    }
    setThinking(true);
    triggerHaptic([10, 28, 14]);
    try {
      sessionStorage.setItem(PENDING_PROMPT_KEY, text);
    } catch { /* storage unavailable */ }
    window.setTimeout(() => {
      onSignIn?.();
    }, 320);
  };

  const targetWidth = expanded ? 440 : stage === "orb" ? 48 : 176;

  return (
    <motion.div
      className="hero-chat-wrap"
      initial={{ opacity: 0, scale: 0.75 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, delay: startDelay, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* In-viewport hidden native iOS switch for direct-tap Taptic Engine haptics on iOS 17.4+/18+ */}
      <input
        id={switchId}
        type="checkbox"
        // eslint-disable-next-line react/no-unknown-property
        switch=""
        className="ios-haptic-switch"
        tabIndex={-1}
        aria-hidden="true"
      />
      <motion.form
        className={`hero-chat-border-shell${expanded ? " is-expanded" : ""}${stage === "reveal" ? " is-intro-glow" : ""}`}
        onSubmit={handleSubmit}
        onClick={handleOpen}
        role="search"
        aria-label="Ask Zenoxi"
        initial={false}
        animate={{ width: targetWidth }}
        transition={{ type: "spring", bounce: 0, duration: 0.65 }}
      >
        <div className={`hero-chat-bar${stage === "orb" && !expanded ? " is-orb-only" : ""}`}>
          <AuraOrb size={21} thinking={thinking} className="hero-chat-orb" />
          {!expanded && (
            <>
              {stage !== "orb" && (
                <motion.span
                  className="hero-chat-placeholder-label"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                >
                  Ask Zenoxi...
                </motion.span>
              )}
              <label
                htmlFor={switchId}
                className="ios-haptic-hit"
                aria-hidden="true"
              />
            </>
          )}
          {expanded && (
            <input
              ref={inputRef}
              type="text"
              className="hero-chat-input"
              value={input}
              onBlur={handleBlur}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Zenoxi..."
              aria-label="Ask Zenoxi..."
            />
          )}
          {expanded && (
            <motion.button
              type="submit"
              className="hero-chat-send"
              disabled={!input.trim() || thinking}
              aria-label="Send question"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              <ArrowUp size={15} />
            </motion.button>
          )}
        </div>
      </motion.form>
    </motion.div>
  );
}
