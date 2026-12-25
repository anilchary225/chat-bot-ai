import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import "./OrbitPet.css";
import { isChristmasGreetingDay } from "../utils/seasonalGreeting.js";

// Exact frame counts & timing from /orbit/manifest.json (28 states)
const STATES = {
  idle: { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  "running-right": { frames: 8, durations: [160, 160, 160, 160, 160, 160, 160, 320] },
  waving: { frames: 4, durations: [160, 160, 160, 320] },
  jumping: { frames: 5, durations: [160, 160, 160, 160, 320] },
  "scrolling-fast": { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  "scroll-surfing": { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  falling: { frames: 4, durations: [160, 160, 160, 320] },
  hurt: { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  dragged: { frames: 4, durations: [160, 160, 160, 320] },
  sleeping: { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  "waking-up": { frames: 5, durations: [160, 160, 160, 160, 320] },
  dizzy: { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  laughing: { frames: 4, durations: [160, 160, 160, 320] },
  curious: { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  excited: { frames: 5, durations: [160, 160, 160, 160, 320] },
  shy: { frames: 5, durations: [160, 160, 160, 160, 320] },
  "heart-eyes": { frames: 4, durations: [160, 160, 160, 320] },
  cool: { frames: 4, durations: [160, 160, 160, 320] },
  confused: { frames: 5, durations: [160, 160, 160, 160, 320] },
  grumpy: { frames: 4, durations: [160, 160, 160, 320] },
  focused: { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  sad: { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  relieved: { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  proud: { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  sitting: { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  "fall-down": { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  "lying-down": { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
  "getting-up": { frames: 6, durations: [160, 160, 160, 160, 160, 320] },
};

// 2D Emotion badges & matching particle sets for every state
const EMOTION_FX = {
  hurt: { badge: "🤕", particles: ["💥", "🩹", "💢"] },
  "fall-down": { badge: "💥", particles: ["💥", "💫", "⚡"] },
  "lying-down": { badge: "😣", particles: ["💫", "🩹"] },
  "getting-up": { badge: "💪", particles: ["✨", "💨"] },
  sleeping: { badge: "💤", particles: ["💤", "🌙", "⭐"] },
  "waking-up": { badge: "☀️", particles: ["☀️", "❗", "✨"] },
  dizzy: { badge: "💫", particles: ["💫", "🌀", "⭐"] },
  laughing: { badge: "😂", particles: ["😂", "🧡", "🎵"] },
  curious: { badge: "❓", particles: ["❓", "💭", "🔍"] },
  excited: { badge: "🤩", particles: ["⭐", "✨", "🎉"] },
  shy: { badge: "😳", particles: ["🌸", "💗", "✨"] },
  "heart-eyes": { badge: "😍", particles: ["❤️", "🧡", "💖"] },
  cool: { badge: "😎", particles: ["😎", "✨", "⚡"] },
  confused: { badge: "🤔", particles: ["❓", "💭", "❔"] },
  grumpy: { badge: "💢", particles: ["💢", "😤", "⚡"] },
  focused: { badge: "🔍", particles: ["💡", "🔍", "✨"] },
  sad: { badge: "😢", particles: ["💧", "🥺"] },
  relieved: { badge: "😌", particles: ["🍃", "✨", "💚"] },
  proud: { badge: "🏆", particles: ["🌟", "🏆", "✨"] },
  sitting: { badge: "😌", particles: ["✨", "🧡"] },
  "scrolling-fast": { badge: "🚀", particles: ["💨", "⚡", "🚀"] },
  "scroll-surfing": { badge: "🏄", particles: ["🌊", "✨", "💫"] },
  dragged: { badge: "🫣", particles: ["☁️", "💨"] },
  falling: { badge: "😱", particles: ["💨", "❗"] },
  jumping: { badge: "✨", particles: ["✨", "🧡", "⭐"] },
  waving: { badge: "👋", particles: ["👋", "✨"] },
};

const PAGE_QUIPS = {
  home: [
    "Welcome to Zenoxi! 👋",
    "Let's explore AI tools together!",
    "Scroll down to see everything!",
  ],
  chat: [
    "Live Web Search + citations!",
    "Drop PDFs & code up to 10 MB!",
    "Try /web from Instagram!",
  ],
  agents: [
    "24/7 website AI chatbots!",
    "Leads captured automatically!",
  ],
  instagram: [
    "Auto-reply IG DMs 24/7!",
    "Type /web to continue on Web!",
  ],
  whatsapp: [
    "WhatsApp assistant ready!",
    "Instant customer answers!",
  ],
  resume: [
    "ATS-ready resume tailoring!",
    "Export clean LaTeX PDFs!",
  ],
  coach: [
    "Ace your next interview!",
    "Practice live Q&A anytime!",
  ],
  faq: [
    "Got a question? Ask away!",
    "Everything explained clearly!",
  ],
};

// Interactive questions: playful actions + feature-aware user questions
const INTERACTIVE_QUESTIONS = [
  {
    text: "What brought you to Zenoxi today?",
    state: "curious",
    options: [
      { label: "AI Chat", nextState: "excited", reply: "Hit 'Try now' for Web Search & 10 MB PDFs! ✨" },
      { label: "Website Bot", nextState: "focused", reply: "Check /website-agent for 24/7 embeddable bots! 🤖" },
      { label: "Resume", nextState: "proud", reply: "ATS tailoring & LaTeX PDFs live on /resume-tools! 📄" },
    ],
  },
  {
    text: "Which AI Chat superpower do you want first?",
    state: "focused",
    options: [
      { label: "Cited Web", nextState: "excited", reply: "Toggle Web Search anytime for live cited sources! 🌐" },
      { label: "10 MB Files", nextState: "proud", reply: "Drop PDF, DOCX, CSV, or code right into chat! 📎" },
      { label: "/web Sync", nextState: "cool", reply: "Type /web in IG DM to continue in Zenoxi Web! 🌀" },
    ],
  },
  {
    text: "Need a 24/7 AI Agent on your website?",
    state: "curious",
    options: [
      { label: "See Agents", href: "/website-agent" },
      { label: "Later", nextState: "relieved", reply: "No rush! I'll be right here! 😌" },
    ],
  },
  {
    text: "Want an ATS-ready LaTeX resume PDF?",
    state: "proud",
    options: [
      { label: "Open Resume", href: "/resume-tools" },
      { label: "Not now", nextState: "cool", reply: "Got it! Let's keep exploring! 😎" },
    ],
  },
  {
    text: "Should we rocket back to the top?",
    state: "excited",
    options: [
      { label: "Top ↑", action: "scroll-top" },
      { label: "Stay!", nextState: "sitting", reply: "Staying right here with you! 😌" },
    ],
  },
  {
    text: "How are you liking Zenoxi so far?",
    state: "shy",
    options: [
      { label: "Love it!", nextState: "heart-eyes", reply: "Aww, thank you!! 🧡" },
      { label: "More features!", nextState: "curious", reply: "Tell us what you'd like in Contact below! 💬" },
    ],
  },
  {
    text: "Want to see Orbit do a trick?",
    state: "cool",
    options: [
      { label: "Jump!", action: "jump" },
      { label: "Perch!", action: "perch" },
      { label: "Chase!", action: "chase" },
    ],
  },
];

const PAIN_QUIPS = [
  "Ouch! 🤕",
  "Bonk! That hurt! 💥",
  "Ow, my orbit ring! 😣",
  "Whoa! Hard wall! 😵",
];

const PERCH_SELECTOR = [
  ".ai-frc-card",
  ".ai-input-pill",
  ".faq-split-item",
  ".cta13-panel",
  ".ai-chat-try-btn",
  ".ai-frc-action",
  ".new-nav-cta",
  ".cta13-btn-primary",
  ".cta13-btn-secondary",
  ".btn-primary",
  ".fs-card",
  ".ab13-card",
  ".s24-card",
  ".wp-node",
  ".new-hero-cta",
  "h1",
  "h2",
].join(", ");

const BUTTON_QUIPS = {
  tryChatDemo: [
    "Jumps straight down to the live Mac chat demo! Click it! 👇",
    "Want to test the Mac chat window below? Tap 'Try in chat'! 💻",
  ],
  tryNow: [
    "Launches full Zenoxi AI Chat—Web Search + 10 MB files! 🚀",
    "Click 'Try now' to start chatting with live citations! ✨",
    "Warning: clicking 'Try now' unlocks instant AI superpowers! ⚡",
  ],
  getStarted: [
    "Opens your full Zenoxi workspace—chat, agents & resumes! ✨",
    "Ready to think clearer? Click 'Get started' to jump in! 🚀",
  ],
  openApp: [
    "Opens the main Zenoxi app workspace! Let's go! ⚡",
    "One click to launch AI Chat, Agents & Resume Tools! 🧭",
  ],
  signin: [
    "Sign in or create a free account—takes 5 seconds! 🎟️",
    "Step inside! I promise I won't peek at your password 🫣",
    "Knock knock! Your saved threads & resumes are inside! 👋",
  ],
  chat: [
    "Ask literally anything—with live Web Search & citations! 🧠",
    "Got a 10 MB PDF or code file? AI Chat parses it live! 📎",
  ],
  agents: [
    "24/7 embeddable website AI bot! Captures leads while you sleep! 🤖",
    "One snippet adds a smart assistant to any website! 🌐",
  ],
  social: [
    "IG DMs → Web thread via /web! Magic portal ahead! 🌀",
    "Auto-reply Instagram & WhatsApp DMs 24/7! 🌿",
  ],
  resume: [
    "ATS match checker + AI tailoring + LaTeX PDF export! 📄",
    "Glow up your resume in seconds—ATS bots won't stand a chance! ✨",
    "Practice live interview Q&A without the sweaty palms! 😅",
  ],
  faq: [
    "Tap to reveal the answer—no secrets here! 💡",
    "Curious about file limits or /web sync? Crack it open! 🥚",
  ],
  theme: [
    "Flip between crisp Light Mode and sleek Dark Mode! 🪩",
    "Dark mode = instant +100 developer aura 😎",
  ],
  cardSearch: [
    "Click to watch live ChatGPT-style web citations in action! 🌐",
  ],
  cardFiles: [
    "Click to see PDF, JSX & CSV vector chunking live! 📎",
  ],
  cardSync: [
    "Click to watch IG DM → Zenoxi Web /web sync! 🌀",
  ],
  top: [
    "Click to rocket-launch straight back to the top! 🚀",
  ],
  contact: [
    "Say hello or check out the Zenoxi source code! 💻",
  ],
  generic: [
    "Ooh, shiny button! Click it and see what happens! ✨",
    "You hovered! Now commit and click! 👉",
    "Want to click what's right here? Do it! 👀",
  ],
};

function getButtonQuip(el) {
  const txt = `${el.innerText || ""} ${el.getAttribute("aria-label") || ""} ${el.getAttribute("href") || ""} ${el.className || ""}`.toLowerCase();
  let pool = BUTTON_QUIPS.generic;
  if (txt.includes("try in chat") || txt.includes("#ai-chat-demo")) {
    pool = BUTTON_QUIPS.tryChatDemo;
  } else if (txt.includes("try now") || txt.includes("ai-chat-try-btn")) {
    pool = BUTTON_QUIPS.tryNow;
  } else if (txt.includes("get started") || txt.includes("cta13-btn-primary")) {
    pool = BUTTON_QUIPS.getStarted;
  } else if (txt.includes("open app") || txt.includes("new-nav-cta")) {
    pool = BUTTON_QUIPS.openApp;
  } else if (txt.includes("sign in") || txt.includes("login")) {
    pool = BUTTON_QUIPS.signin;
  } else if (txt.includes("real-time") || txt.includes("live web search")) {
    pool = BUTTON_QUIPS.cardSearch;
  } else if (txt.includes("up to 10 mb") || txt.includes("file & code")) {
    pool = BUTTON_QUIPS.cardFiles;
  } else if (txt.includes("web sync") || txt.includes("one thread")) {
    pool = BUTTON_QUIPS.cardSync;
  } else if (txt.includes("resume") || txt.includes("interview") || txt.includes("coach") || txt.includes("printer")) {
    pool = BUTTON_QUIPS.resume;
  } else if (txt.includes("agent") || txt.includes("website")) {
    pool = BUTTON_QUIPS.agents;
  } else if (txt.includes("instagram") || txt.includes("whatsapp") || txt.includes("/web")) {
    pool = BUTTON_QUIPS.social;
  } else if (txt.includes("chat") || txt.includes("ask")) {
    pool = BUTTON_QUIPS.chat;
  } else if (txt.includes("faq") || txt.includes("question")) {
    pool = BUTTON_QUIPS.faq;
  } else if (txt.includes("theme") || txt.includes("dark") || txt.includes("light")) {
    pool = BUTTON_QUIPS.theme;
  } else if (txt.includes("top") || txt.includes("scroll")) {
    pool = BUTTON_QUIPS.top;
  } else if (txt.includes("mailto") || txt.includes("github") || txt.includes("email")) {
    pool = BUTTON_QUIPS.contact;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

let particleSeq = 0;

function findVisiblePerchTargets() {
  const els = Array.from(document.querySelectorAll(PERCH_SELECTOR));
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  return els.filter((el) => {
    if (el.closest(".orbit-pet-layer")) return false;
    const r = el.getBoundingClientRect();
    return (
      r.width >= 72 &&
      r.height >= 24 &&
      r.top >= 86 &&
      r.top <= vh - 125 &&
      r.left >= 16 &&
      r.right <= vw - 16
    );
  });
}

export default function OrbitPet({ pageKey = "home" }) {
  const reduce = useReducedMotion();
  const [hidden, setHidden] = useState(false);
  const [anim, setAnim] = useState("waving");
  const [frameIdx, setFrameIdx] = useState(0);
  const [bubble, setBubble] = useState(null);
  const [particles, setParticles] = useState([]);
  const [spark, setSpark] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [isHurt, setIsHurt] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const danceTrack = useRef(null);

  const anchorRef = useRef(null);
  const spriteWrapRef = useRef(null);
  const shadowRef = useRef(null);
  const sparkRef = useRef(null);
  const bubbleRef = useRef(null);

  const stateRef = useRef({
    x: 44,
    y: 0,
    vx: 0,
    vy: 0,
    targetX: 220,
    dir: 1,
    mode: "greet", // greet | patrol | idle | chase | jump | sleepy | waking | hurt | fall | drag | express | perch-leap | perch-sit | perch-stand | perch-hang
    tiltDeg: 0,
    scaleX: 1,
    scaleY: 1,
    modeUntil: 0,
    lastUserAction: Date.now(),
    rapidClicks: [],
    pointerX: -999,
    pointerY: -999,
    petStrokes: 0,
    lastPointerDir: 0,
    dragOffsetX: 0,
    dragOffsetY: 0,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false,
    dragLastX: 0,
    dragLastY: 0,
    dragLastTime: 0,
    dragQuipCooldown: 0,
    sparkX: 0,
    sparkPhase: 0,
    perchEl: null,
    perchKind: "sit", // sit | stand | hang
    perchRelX: 0.5,
    perchQuip: "",
    perchStartX: 0,
    perchStartY: 0,
    perchProgress: 0,
    sequenceTimers: [],
  });

  const bubbleTimerRef = useRef(null);
  const animRef = useRef(anim);
  animRef.current = anim;

  const clearSequences = useCallback(() => {
    stateRef.current.sequenceTimers.forEach((id) => clearTimeout(id));
    stateRef.current.sequenceTimers = [];
  }, []);

  const spawnParticlesFor = useCallback((stateName, countOverride) => {
    const fx = EMOTION_FX[stateName];
    if (!fx || !fx.particles?.length) return;
    const count = countOverride || Math.min(4, fx.particles.length + 1);
    const batch = Array.from({ length: count }, (_, idx) => ({
      id: ++particleSeq,
      symbol: fx.particles[idx % fx.particles.length],
      x: (Math.random() - 0.5) * 52,
      delay: idx * 0.08,
    }));
    setParticles((prev) => [...prev.slice(-8), ...batch]);
    setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1200);
  }, []);

  const showBubble = useCallback((payload, duration = 3000) => {
    const next = typeof payload === "string" ? { text: payload } : payload;
    setBubble(next);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => setBubble(null), duration);
  }, []);

  const syncBubblePlacement = useCallback(() => {
    const el = bubbleRef.current;
    if (!el) return;
    const s = stateRef.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const centerX = s.x + 43;
    const alignRight = centerX > vw * 0.56;
    const alignLeft = centerX < vw * 0.44;
    el.classList.toggle("is-align-right", alignRight);
    el.classList.toggle("is-align-left", alignLeft);

    if (!alignRight && !alignLeft) {
      const bw = el.offsetWidth || 220;
      const margin = 14;
      let shift = 0;
      if (centerX - bw / 2 < margin) {
        shift = margin - (centerX - bw / 2);
      } else if (centerX + bw / 2 > vw - margin) {
        shift = vw - margin - (centerX + bw / 2);
      }
      el.style.setProperty("--bubble-shift", `${Math.round(shift)}px`);
    } else {
      el.style.setProperty("--bubble-shift", "0px");
    }

    const nearTop = vh - 14 + s.y < 175;
    el.classList.toggle("is-below", nearTop);
  }, []);

  useLayoutEffect(() => {
    if (bubble) syncBubblePlacement();
  }, [bubble, syncBubblePlacement]);

  // Preload all 28 sprite strips
  useEffect(() => {
    Object.keys(STATES).forEach((name) => {
      const img = new Image();
      img.src = `/orbit/sprites/${name}.png`;
    });
    return () => clearSequences();
  }, [clearSequences]);

  const setSpriteState = useCallback((nextAnim) => {
    setFrameIdx(0);
    setAnim(nextAnim);
  }, []);

  const triggerEmotion = useCallback(
    (stateName, text, duration = 2600) => {
      clearSequences();
      const s = stateRef.current;
      const now = performance.now();
      s.perchEl = null;
      s.mode = stateName === "hurt" ? "hurt" : "express";
      s.vx = 0;
      s.modeUntil = now + duration;
      setIsHurt(stateName === "hurt" || stateName === "fall-down");
      setSpriteState(stateName);
      spawnParticlesFor(stateName);
      if (text) {
        showBubble({ text, tone: stateName === "hurt" ? "hurt" : undefined }, duration);
      }
    },
    [clearSequences, setSpriteState, showBubble, spawnParticlesFor]
  );

  // Jump onto or hang from a real DOM element or button on the page
  const startPerchOnElement = useCallback(
    (el, forcedKind, customQuip) => {
      if (!el) return false;
      clearSequences();
      const s = stateRef.current;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const canHang = r.bottom < vh - 140 && r.height >= 36;
      const kind =
        forcedKind ||
        (canHang && Math.random() < 0.34 ? "hang" : Math.random() < 0.55 ? "sit" : "stand");

      s.perchEl = el;
      s.perchKind = kind;
      // Center Orbit directly on the exact hovered button (avoiding peeking orbs if present)
      const hasLeftOrb = Boolean(el.closest?.(".ai-chat-try-wrap"));
      const hasRightOrb = Boolean(el.closest?.(".hero-agent-slot"));
      s.perchRelX = customQuip
        ? hasLeftOrb
          ? 0.78
          : hasRightOrb
            ? 0.22
            : 0.5
        : 0.2 + Math.random() * 0.6;
      s.perchQuip = customQuip || "";
      s.perchStartX = s.x;
      s.perchStartY = s.y;
      s.perchProgress = 0;
      s.mode = "perch-leap";
      s.modeUntil = performance.now() + (customQuip ? 4800 : 6500);
      setIsHurt(false);
      setSpriteState("jumping");
      spawnParticlesFor("jumping", 3);
      if (customQuip) showBubble(customQuip, 3400);
      return true;
    },
    [clearSequences, setSpriteState, showBubble, spawnParticlesFor]
  );

  const triggerActivity = useCallback(
    (kind, customPayload) => {
      clearSequences();
      const s = stateRef.current;
      const now = performance.now();
      const maxX = Math.max(40, window.innerWidth - 170);

      if (kind !== "hurt") setIsHurt(false);
      if (kind !== "perch") s.perchEl = null;

      if (kind === "perch") {
        const targets = findVisiblePerchTargets();
        if (targets.length > 0) {
          const picked = targets[Math.floor(Math.random() * targets.length)];
          startPerchOnElement(picked);
          return;
        }
        // Fallback to jump if no targets in view
        kind = "jump";
      }

      if (kind === "jump") {
        s.mode = "jump";
        s.vy = -460;
        s.scaleX = 0.86;
        s.scaleY = 1.18;
        s.modeUntil = now + 1100;
        setSpriteState("jumping");
        spawnParticlesFor("jumping", 4);
        showBubble(customPayload || "Wheee! ✨", 2000);
      } else if (kind === "wave") {
        s.mode = "greet";
        s.vx = 0;
        const festive = customPayload?.tone === "christmas";
        s.modeUntil = now + (festive ? 9400 : 2200);
        setSpriteState("waving");
        spawnParticlesFor("waving", 2);
        if (customPayload) showBubble(customPayload, festive ? 9000 : 2600);
      } else if (kind === "chase") {
        const sparkTarget = Math.min(
          maxX,
          Math.max(30, s.x + (s.x < maxX / 2 ? 180 + Math.random() * 170 : -(180 + Math.random() * 170)))
        );
        s.mode = "chase";
        s.targetX = sparkTarget;
        s.sparkX = sparkTarget;
        s.modeUntil = now + 3800;
        setSpark({ x: sparkTarget });
        setSpriteState("running-right");
        showBubble(customPayload || "Ooh, a spark! ✨", 2100);
      } else if (kind === "question") {
        const q = INTERACTIVE_QUESTIONS[Math.floor(Math.random() * INTERACTIVE_QUESTIONS.length)];
        s.mode = "express";
        s.vx = 0;
        s.modeUntil = now + 5800;
        setSpriteState(q.state || "curious");
        spawnParticlesFor(q.state || "curious", 2);
        showBubble({ text: q.text, options: q.options }, 5600);
      } else if (kind === "hurt") {
        s.mode = "hurt";
        s.modeUntil = now + 2200;
        setIsHurt(true);
        setSpriteState("hurt");
        spawnParticlesFor("hurt", 4);
        const msg = PAIN_QUIPS[Math.floor(Math.random() * PAIN_QUIPS.length)];
        showBubble({ text: customPayload || msg, tone: "hurt" }, 2200);
      } else if (kind === "hard-fall") {
        s.mode = "hurt";
        s.modeUntil = now + 3400;
        setIsHurt(true);
        setSpriteState("fall-down");
        spawnParticlesFor("fall-down", 4);
        showBubble({ text: "Oof! Hard landing! 🤕", tone: "hurt" }, 2200);
        const t1 = setTimeout(() => {
          setSpriteState("lying-down");
          spawnParticlesFor("lying-down", 2);
        }, 700);
        const t2 = setTimeout(() => {
          setIsHurt(false);
          setSpriteState("getting-up");
          spawnParticlesFor("getting-up", 2);
        }, 1650);
        const t3 = setTimeout(() => {
          setSpriteState("relieved");
          spawnParticlesFor("relieved", 3);
          showBubble("Phew, I'm okay! 😌", 1800);
        }, 2500);
        s.sequenceTimers.push(t1, t2, t3);
      } else if (kind === "sleepy") {
        s.mode = "sleepy";
        s.vx = 0;
        s.modeUntil = now + 14000;
        setSpriteState("sitting");
        showBubble("Getting sleepy… 🌙", 2000);
        const t1 = setTimeout(() => {
          if (stateRef.current.mode === "sleepy") setSpriteState("lying-down");
        }, 1100);
        const t2 = setTimeout(() => {
          if (stateRef.current.mode === "sleepy") {
            setSpriteState("sleeping");
            spawnParticlesFor("sleeping", 3);
            showBubble("Dreaming of stars… 💤", 3200);
          }
        }, 2200);
        s.sequenceTimers.push(t1, t2);
      } else if (kind === "wake") {
        s.mode = "waking";
        s.vx = 0;
        s.modeUntil = now + 2200;
        setSpriteState("waking-up");
        spawnParticlesFor("waking-up", 3);
        showBubble(customPayload || "Good morning! What are we building? ☀️", 2800);
      } else {
        const nextX = 28 + Math.random() * (maxX - 28);
        s.mode = "patrol";
        s.targetX = nextX;
        s.modeUntil = now + 4500;
        setSpriteState("running-right");
      }
    },
    [clearSequences, setSpriteState, showBubble, spawnParticlesFor, startPerchOnElement]
  );

  // Page arrival greeting
  useEffect(() => {
    if (hidden) return undefined;
    const quips = PAGE_QUIPS[pageKey] || PAGE_QUIPS.home;
    const t = setTimeout(() => {
      triggerActivity("wave", isChristmasGreetingDay()
        ? { text: "Merry Christmas from Zenoxi! 🎄 Wishing you joy and a bright future.", tone: "christmas" }
        : quips[0]);
    }, 350);
    return () => clearTimeout(t);
  }, [pageKey, hidden, triggerActivity]);

  // The visible landing banner can replay Orbit's seasonal wave at any time.
  useEffect(() => {
    if (hidden) return undefined;
    const greet = () => {
      if (isChristmasGreetingDay()) triggerActivity("wave", {
        text: "Merry Christmas from Zenoxi! 🎄 Wishing you joy and a bright future.", tone: "christmas",
      });
    };
    window.addEventListener("zenoxi:christmas-greeting", greet);
    return () => window.removeEventListener("zenoxi:christmas-greeting", greet);
  }, [hidden, triggerActivity]);

  // Use the HTML audio clock rather than a free-running CSS animation. The
  // bounce and alternating steps follow the 114 BPM seasonal recording on
  // play, pause, resume and loop. No movement starts before the user plays it.
  useEffect(() => {
    const onMusic = (event) => {
      danceTrack.current = event.detail?.audio ? {
        audio: event.detail.audio, bpm: event.detail.bpm || 114,
      } : null;
      setMusicPlaying(Boolean(danceTrack.current));
    };
    window.addEventListener("zenoxi:seasonal-music", onMusic);
    return () => window.removeEventListener("zenoxi:seasonal-music", onMusic);
  }, []);

  // React emotionally when user switches between Dark Mode and Light Mode
  useEffect(() => {
    if (hidden) return undefined;
    let currentTheme = document.documentElement.getAttribute("data-theme") || "light";

    const darkReactions = [
      ["cool", "Ooh, dark mode! My orange glow pops now! 😎"],
      ["excited", "Lights out! Night-owl mode activated! 🌙"],
      ["proud", "Dark mode = instant +100 developer aura! ⚡"],
      ["relieved", "Cozy dark vibes… feels so easy on my eyes! 😌"],
    ];

    const lightReactions = [
      ["waking-up", "Whoa, bright! Good morning sunshine! ☀️"],
      ["laughing", "Flashbang!! Jk, light mode looks super clean! 😂"],
      ["heart-eyes", "Lights back on! So crisp and bright! ✨"],
      ["excited", "Daytime mode! Ready to explore! 🚀"],
    ];

    const observer = new MutationObserver(() => {
      const nextTheme = document.documentElement.getAttribute("data-theme") || "light";
      if (nextTheme === currentTheme) return;
      currentTheme = nextTheme;
      const pool = nextTheme === "dark" ? darkReactions : lightReactions;
      const [mood, line] = pool[Math.floor(Math.random() * pool.length)];
      triggerEmotion(mood, line, 2900);
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, [hidden, triggerEmotion]);

  // Scroll-reactive states + pointer curiosity
  useEffect(() => {
    if (hidden || reduce) return undefined;
    let lastScrollY = window.scrollY;
    let lastScrollTime = performance.now();
    let scrollTimeout = null;
    let lastScrollModeAt = 0;

    const onScroll = () => {
      const s = stateRef.current;
      const now = performance.now();
      const dt = Math.max(16, now - lastScrollTime);
      const dy = Math.abs(window.scrollY - lastScrollY);
      const speed = (dy / dt) * 1000;

      if (danceTrack.current && !danceTrack.current.audio.paused) {
        lastScrollY = window.scrollY;
        lastScrollTime = now;
        return;
      }
      s.lastUserAction = Date.now();
      const isPerched =
        s.mode === "perch-sit" ||
        s.mode === "perch-stand" ||
        s.mode === "perch-hang" ||
        s.mode === "perch-leap";

      if (s.mode === "sleepy") {
        triggerActivity("wake", "Whoa, I'm up! Let's explore! ☀️");
      } else if (!isPerched && s.mode !== "drag" && s.mode !== "fall" && now - lastScrollModeAt > 900) {
        if (speed > 1650) {
          lastScrollModeAt = now;
          clearSequences();
          s.mode = "express";
          s.modeUntil = now + 1300;
          setSpriteState("scrolling-fast");
          spawnParticlesFor("scrolling-fast", 3);
          showBubble("Zooming!! 🚀", 1400);
        } else if (speed > 260 && animRef.current !== "scroll-surfing" && animRef.current !== "scrolling-fast") {
          lastScrollModeAt = now;
          clearSequences();
          s.mode = "express";
          s.modeUntil = now + 1300;
          setSpriteState("scroll-surfing");
          spawnParticlesFor("scroll-surfing", 2);
          showBubble("Surfing the scroll! 🏄", 1400);
        }
      }

      if (scrollTimeout) clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        if (animRef.current === "scrolling-fast" || animRef.current === "scroll-surfing") {
          setSpriteState("relieved");
          stateRef.current.mode = "idle";
          stateRef.current.modeUntil = performance.now() + 1400;
        }
      }, 420);

      lastScrollY = window.scrollY;
      lastScrollTime = now;
    };

    const onPointerMoveWindow = (e) => {
      const s = stateRef.current;
      s.lastUserAction = Date.now();
      const prevX = s.pointerX;
      s.pointerX = e.clientX;
      s.pointerY = e.clientY;

      if (s.mode === "sleepy") {
        triggerActivity("wake", "Hey again! Ready to chat? 👋");
        return;
      }

      const orbitCenterX = s.x + 43;
      const orbitCenterY = window.innerHeight - 14 + s.y - 47;
      const dist = Math.hypot(e.clientX - orbitCenterX, e.clientY - orbitCenterY);
      if (dist < 62 && s.mode !== "drag" && s.mode !== "hurt" && prevX > 0) {
        const dir = Math.sign(e.clientX - prevX);
        if (dir !== 0 && dir !== s.lastPointerDir) {
          s.lastPointerDir = dir;
          s.petStrokes += 1;
          if (s.petStrokes >= 5) {
            s.petStrokes = 0;
            triggerEmotion("laughing", "Hehe, that tickles! 🤭", 2000);
          }
        }
      } else if (dist > 110) {
        s.petStrokes = 0;
      }
    };

    let lastHoveredBtn = null;
    let hoverCooldown = 0;

    const onPointerOver = (e) => {
      const s = stateRef.current;
      if (s.mode === "drag" || s.mode === "fall" || s.mode === "hurt") return;
      const target = e.target.closest?.("button, a[href], [role='tab']");
      if (!target || target.closest(".orbit-pet-layer") || target.closest(".la-fab, .la-root, [class*='assistant']")) return;

      const now = performance.now();
      if (target === lastHoveredBtn && now - hoverCooldown < 2800) return;
      if (target === lastHoveredBtn && now - hoverCooldown < 950) return;
      if (target !== lastHoveredBtn && now - hoverCooldown < 240) return;

      const r = target.getBoundingClientRect();
      if (r.width < 36 || r.height < 20 || r.top < 72 || r.top > window.innerHeight - 90) return;

      lastHoveredBtn = target;
      hoverCooldown = now;
      s.lastUserAction = Date.now();
      const quip = getButtonQuip(target);
      const sitOrStand = Math.random() < 0.5 ? "sit" : "stand";
      startPerchOnElement(target, sitOrStand, quip);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMoveWindow, { passive: true });
    window.addEventListener("pointerover", onPointerOver, { passive: true });
    return () => {
      if (scrollTimeout) clearTimeout(scrollTimeout);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMoveWindow);
      window.removeEventListener("pointerover", onPointerOver);
    };
  }, [clearSequences, hidden, reduce, setSpriteState, showBubble, spawnParticlesFor, startPerchOnElement, triggerActivity, triggerEmotion]);

  // Manifest-accurate frame ticker
  useEffect(() => {
    if (hidden) return undefined;
    const cfg = STATES[anim] || STATES.idle;
    const duration = reduce ? 600 : cfg.durations[frameIdx % cfg.frames] || 160;
    const id = setTimeout(() => {
      setFrameIdx((prev) => (prev + 1) % cfg.frames);
    }, duration);
    return () => clearTimeout(id);
  }, [anim, frameIdx, hidden, reduce]);

  // Main 2D physics + element perching + wall-collision + autonomous activities
  useEffect(() => {
    if (hidden) return undefined;
    let rafId = 0;
    let last = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      const vh = window.innerHeight;
      const maxX = Math.max(40, window.innerWidth - 102);
      const patrolMaxX = Math.max(40, window.innerWidth - 170);
      const minY = -(vh - 125);
      const floorAnchorY = vh - 14;

      const track = danceTrack.current;
      const dancing = !reduce && track && !track.audio.paused && !track.audio.ended && s.mode !== "drag";
      if (dancing) {
        if (s.mode !== "dance") {
          clearSequences();
          s.perchEl = null;
          s.mode = "dance";
          s.modeUntil = Infinity;
          s.vx = s.vy = 0;
          s.danceBar = -1;
          setIsHurt(false);
          setSpark(null);
          setSpriteState("excited");
        }
        const beat = Math.max(0, track.audio.currentTime) * track.bpm / 60;
        const phase = beat % 1;
        const hop = Math.sin(Math.PI * phase);
        const swing = Math.sin(beat * Math.PI / 2);
        const bar = Math.floor(beat / 4);
        const baseX = Math.max(24, Math.min(maxX - 16, window.innerWidth * .32 - 36));
        s.x = Math.max(12, Math.min(maxX, baseX + swing * (window.innerWidth < 700 ? 18 : 34)));
        s.y = -hop * (bar % 2 === 0 ? 17 : 26);
        s.tiltDeg = Math.sin(beat * Math.PI) * 10;
        s.scaleX = 1 + Math.cos(beat * 2 * Math.PI) * .075;
        s.scaleY = 1 - Math.cos(beat * 2 * Math.PI) * .075;
        s.dir = swing >= 0 ? 1 : -1;
        s.lastUserAction = Date.now();
        if (s.danceBar !== bar) {
          s.danceBar = bar;
          setSpriteState(bar % 4 === 0 ? "waving" : bar % 4 === 2 ? "jumping" : "excited");
          if (bar % 2 === 0) spawnParticlesFor("excited", 2);
        }
      } else if (s.mode === "dance") {
        s.mode = "idle";
        s.modeUntil = now + 1800;
        s.y = s.vx = s.vy = s.tiltDeg = 0;
        s.scaleX = s.scaleY = 1;
        setSpriteState("idle");
      } else if (!reduce && s.mode !== "drag") {
        // Sleepiness after 22s inactivity (only when on the ground)
        if (
          s.y >= -4 &&
          s.mode !== "sleepy" &&
          s.mode !== "fall" &&
          s.mode !== "hurt" &&
          Date.now() - s.lastUserAction > 22000 &&
          now > s.modeUntil
        ) {
          triggerActivity("sleepy");
        } else if (
          s.mode !== "fall" &&
          s.mode !== "perch-leap" &&
          now > s.modeUntil
        ) {
          // If perched, hop gracefully down before picking next activity
          if (s.mode === "perch-sit" || s.mode === "perch-stand" || s.mode === "perch-hang") {
            s.perchEl = null;
            s.mode = "fall";
            s.vy = -120;
            s.vx = (Math.random() - 0.5) * 140;
            setSpriteState("falling");
          } else {
            setIsHurt(false);
            const roll = Math.random();
            if (roll < 0.28) {
              triggerActivity("perch");
            } else if (roll < 0.5) {
              triggerActivity("patrol");
            } else if (roll < 0.68) {
              triggerActivity("question");
            } else if (roll < 0.8) {
              const quips = PAGE_QUIPS[pageKey] || PAGE_QUIPS.home;
              const chillEmotions = ["idle", "sitting", "focused", "cool", "proud", "shy"];
              const picked = chillEmotions[Math.floor(Math.random() * chillEmotions.length)];
              s.mode = "idle";
              s.vx = 0;
              s.modeUntil = now + 2800;
              setSpriteState(picked);
              spawnParticlesFor(picked, 2);
              if (Math.random() < 0.72) {
                showBubble(quips[Math.floor(Math.random() * quips.length)], 2400);
              }
            } else if (roll < 0.91) {
              triggerActivity("chase");
            } else {
              triggerActivity("wave");
            }
          }
        }

        // Perch Leap -> Sit / Stand / Hang on real DOM element
        if (s.mode === "perch-leap") {
          const el = s.perchEl;
          if (!el || !el.isConnected) {
            s.perchEl = null;
            s.mode = "fall";
            setSpriteState("falling");
          } else {
            const r = el.getBoundingClientRect();
            const targetX = Math.min(maxX, Math.max(12, r.left + r.width * s.perchRelX - 43));
            const targetY =
              s.perchKind === "hang"
                ? Math.min(0, r.bottom + 78 - floorAnchorY)
                : Math.min(0, r.top + 4 - floorAnchorY);

            s.perchProgress = Math.min(1, s.perchProgress + dt * 2.1);
            const t = s.perchProgress;
            const ease = 1 - Math.pow(1 - t, 3);
            const arc = Math.sin(t * Math.PI) * -65;

            s.x = s.perchStartX + (targetX - s.perchStartX) * ease;
            s.y = s.perchStartY + (targetY - s.perchStartY) * ease + arc;
            s.dir = targetX >= s.perchStartX ? 1 : -1;

            if (s.perchProgress >= 1) {
              s.x = targetX;
              s.y = targetY;
              s.scaleX = 1.15;
              s.scaleY = 0.85;
              if (s.perchKind === "sit") {
                s.mode = "perch-sit";
                setSpriteState("sitting");
                spawnParticlesFor("sitting", 2);
                if (!s.perchQuip) showBubble("Comfy spot! 😌", 2200);
              } else if (s.perchKind === "hang") {
                s.mode = "perch-hang";
                setSpriteState("dragged");
                spawnParticlesFor("dragged", 2);
                if (!s.perchQuip) showBubble("Hanging on! 🫣", 2200);
              } else {
                s.mode = "perch-stand";
                const standMood = Math.random() < 0.5 ? "proud" : "cool";
                setSpriteState(standMood);
                spawnParticlesFor(standMood, 2);
                if (!s.perchQuip) showBubble("Nice view up here! 🏆", 2200);
              }
            }
          }
        } else if (s.mode === "perch-sit" || s.mode === "perch-stand" || s.mode === "perch-hang") {
          const el = s.perchEl;
          if (!el || !el.isConnected) {
            s.perchEl = null;
            s.mode = "fall";
            setSpriteState("falling");
          } else {
            const r = el.getBoundingClientRect();
            const offscreen = r.top < 54 || r.top > vh - 70;
            if (offscreen) {
              s.perchEl = null;
              s.mode = "fall";
              s.vy = 0;
              setSpriteState("falling");
              showBubble("Whoa, scrolled off! 😱", 1600);
            } else {
              s.x = Math.min(maxX, Math.max(12, r.left + r.width * s.perchRelX - 43));
              s.y =
                s.mode === "perch-hang"
                  ? Math.min(0, r.bottom + 78 - floorAnchorY)
                  : Math.min(0, r.top + 4 - floorAnchorY);
              if (s.mode === "perch-hang") {
                s.tiltDeg = Math.sin(now * 0.0055) * 9;
              }
            }
          }
        } else if (s.mode === "fall") {
          s.vy += 1550 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vx *= Math.pow(0.992, dt * 60);
          s.tiltDeg = Math.max(-28, Math.min(28, s.vx * 0.04));

          if (s.x <= 12) {
            s.x = 12;
            const impact = Math.abs(s.vx);
            s.vx = Math.abs(s.vx) * 0.56;
            if (impact > 200) {
              s.scaleX = 0.78;
              s.scaleY = 1.22;
              triggerActivity("hurt", "Ouch! Left wall! 🤕");
              s.mode = "fall";
            }
          } else if (s.x >= maxX) {
            s.x = maxX;
            const impact = Math.abs(s.vx);
            s.vx = -Math.abs(s.vx) * 0.56;
            if (impact > 200) {
              s.scaleX = 0.78;
              s.scaleY = 1.22;
              triggerActivity("hurt", "Bonk! Right wall! 💥");
              s.mode = "fall";
            }
          }

          if (s.y <= minY) {
            s.y = minY;
            const impact = Math.abs(s.vy);
            s.vy = Math.abs(s.vy) * 0.5;
            if (impact > 190) {
              s.scaleX = 1.24;
              s.scaleY = 0.76;
              triggerActivity("hurt", "Ow! Hit the ceiling! 😵");
              s.mode = "fall";
            }
          }

          if (s.y >= 0) {
            const impactSpeed = s.vy;
            s.y = 0;
            if (impactSpeed > 490) {
              s.vy = 0;
              s.vx = 0;
              s.tiltDeg = 0;
              s.scaleX = 1.26;
              s.scaleY = 0.74;
              triggerActivity("hard-fall");
            } else {
              s.vy = 0;
              s.vx = 0;
              s.tiltDeg = 0;
              s.scaleX = 1.14;
              s.scaleY = 0.86;
              if (isHurt) {
                triggerEmotion("relieved", "Whew, safe! 😌", 1800);
              } else {
                s.mode = "idle";
                s.modeUntil = now + 1600;
                setSpriteState("idle");
              }
            }
          }
        } else if (s.mode === "patrol" || s.mode === "chase") {
          const clampedTarget = Math.min(patrolMaxX, Math.max(16, s.targetX));
          const dx = clampedTarget - s.x;
          const speed = s.mode === "chase" ? 205 : 115;
          if (Math.abs(dx) < 8) {
            if (s.mode === "chase") {
              setSpark(null);
              triggerEmotion("proud", "Caught it! 🏆", 2100);
            } else {
              s.mode = "idle";
              s.vx = 0;
              s.modeUntil = now + 1800 + Math.random() * 1400;
              setSpriteState("idle");
            }
          } else {
            const dir = dx > 0 ? 1 : -1;
            s.dir = dir;
            s.vx = dir * speed;
            s.x = Math.min(patrolMaxX, Math.max(16, s.x + s.vx * dt));
            if (animRef.current !== "running-right") setSpriteState("running-right");
          }
        } else {
          s.vx = 0;
          if (s.y < 0 || s.vy !== 0) {
            s.vy += 1300 * dt;
            s.y += s.vy * dt;
            if (s.y >= 0) {
              s.y = 0;
              s.vy = 0;
              s.scaleX = 1.14;
              s.scaleY = 0.86;
            }
          }
        }

        if (s.mode === "idle" && s.pointerX > 0) {
          const distX = s.pointerX - (s.x + 43);
          const distY = s.pointerY - (vh - 55);
          if (Math.hypot(distX, distY) < 220) {
            s.dir = distX >= 0 ? 1 : -1;
            s.tiltDeg = Math.max(-6, Math.min(6, distX * 0.025));
          } else {
            s.tiltDeg += (0 - s.tiltDeg) * Math.min(1, 8 * dt);
          }
        } else if (s.mode !== "fall" && s.mode !== "perch-hang") {
          s.tiltDeg += (0 - s.tiltDeg) * Math.min(1, 10 * dt);
        }

        s.scaleX += (1 - s.scaleX) * Math.min(1, 11 * dt);
        s.scaleY += (1 - s.scaleY) * Math.min(1, 11 * dt);
      }

      if (anchorRef.current) {
        anchorRef.current.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`;
      }
      if (bubbleRef.current) {
        syncBubblePlacement();
      }
      if (spriteWrapRef.current) {
        const flip = s.dir < 0 && animRef.current === "running-right" ? -1 : 1;
        spriteWrapRef.current.style.transform = `rotate(${s.tiltDeg}deg) scale(${flip * s.scaleX}, ${s.scaleY})`;
      }
      if (shadowRef.current) {
        if (s.mode === "perch-hang" || s.mode === "drag") {
          shadowRef.current.style.opacity = "0";
        } else if (s.mode === "perch-sit" || s.mode === "perch-stand") {
          shadowRef.current.style.transform = `translate3d(${s.x + 17}px, ${s.y}px, 0) scale(0.95)`;
          shadowRef.current.style.opacity = "0.75";
        } else {
          const heightRatio = Math.max(0.28, 1 + s.y / 240);
          shadowRef.current.style.transform = `translate3d(${s.x + 17}px, 0, 0) scale(${heightRatio})`;
          shadowRef.current.style.opacity = String(Math.max(0.18, heightRatio));
        }
      }
      if (sparkRef.current && s.mode === "chase") {
        s.sparkPhase += dt * 4.5;
        const bobY = Math.sin(s.sparkPhase) * 10;
        sparkRef.current.style.transform = `translate3d(${s.sparkX + 34}px, ${bobY}px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [clearSequences, hidden, isHurt, pageKey, reduce, setSpriteState, showBubble, spawnParticlesFor, syncBubblePlacement, triggerActivity, triggerEmotion]);

  const handlePointerDown = (e) => {
    if (e.target.closest(".orbit-pet-ctrl-btn") || e.target.closest(".orbit-pet-reply-btn")) return;
    clearSequences();
    const s = stateRef.current;
    const now = performance.now();
    s.perchEl = null;
    s.lastUserAction = Date.now();
    s.dragOffsetX = e.clientX - s.x;
    s.dragOffsetY = e.clientY - s.y;
    s.dragStartX = e.clientX;
    s.dragStartY = e.clientY;
    s.dragLastX = s.x;
    s.dragLastY = s.y;
    s.dragLastTime = now;
    s.dragMoved = false;
    s.vx = 0;
    s.vy = 0;
    s.mode = "drag";
    setIsHurt(false);
    setDragging(true);
    setSpriteState("dragged");
    spawnParticlesFor("dragged", 2);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (s.mode !== "drag") return;
    const now = performance.now();
    if (Math.hypot(e.clientX - s.dragStartX, e.clientY - s.dragStartY) > 6) {
      s.dragMoved = true;
    }

    const maxX = Math.max(40, window.innerWidth - 102);
    const minY = -(window.innerHeight - 120);
    const nextX = Math.min(maxX, Math.max(12, e.clientX - s.dragOffsetX));
    const nextY = Math.min(0, Math.max(minY, e.clientY - s.dragOffsetY));

    const dt = Math.max(0.008, (now - s.dragLastTime) / 1000);
    s.vx = (nextX - s.dragLastX) / dt;
    s.vy = (nextY - s.dragLastY) / dt;
    s.dragLastX = nextX;
    s.dragLastY = nextY;
    s.dragLastTime = now;

    s.x = nextX;
    s.y = nextY;
    s.tiltDeg = Math.max(-22, Math.min(22, s.vx * 0.028));
    s.scaleX = 0.94;
    s.scaleY = 1.07;

    if (now - s.dragQuipCooldown > 1500 && s.dragMoved) {
      s.dragQuipCooldown = now;
      if (s.y < -180) {
        spawnParticlesFor("dragged", 2);
        showBubble("So high up! ☁️", 1400);
      } else if (Math.hypot(s.vx, s.vy) > 900) {
        setSpriteState("dizzy");
        spawnParticlesFor("dizzy", 2);
        showBubble("Hold tight! 🫣", 1400);
      } else {
        setSpriteState("dragged");
        showBubble("Wheee! Carrying me! 🧡", 1300);
      }
    }
  };

  const handlePointerUp = () => {
    const s = stateRef.current;
    if (s.mode !== "drag") return;
    setDragging(false);

    if (s.dragMoved) {
      // Snap onto nearby page element if dropped gently near its top or bottom edge!
      const speed = Math.hypot(s.vx, s.vy);
      if (speed < 360) {
        const floorAnchorY = window.innerHeight - 14;
        const feetY = floorAnchorY + s.y;
        const centerX = s.x + 43;
        const targets = findVisiblePerchTargets();
        for (const el of targets) {
          const r = el.getBoundingClientRect();
          if (centerX >= r.left - 16 && centerX <= r.right + 16) {
            if (Math.abs(feetY - r.top) < 38) {
              s.perchEl = el;
              s.perchRelX = Math.max(0.15, Math.min(0.85, (centerX - r.left) / r.width));
              s.mode = "perch-sit";
              s.modeUntil = performance.now() + 6500;
              s.tiltDeg = 0;
              setSpriteState("sitting");
              spawnParticlesFor("sitting", 2);
              showBubble("Sitting right here! 😌", 2000);
              return;
            }
            if (r.height >= 36 && Math.abs(feetY - (r.bottom + 78)) < 36) {
              s.perchEl = el;
              s.perchRelX = Math.max(0.15, Math.min(0.85, (centerX - r.left) / r.width));
              s.mode = "perch-hang";
              s.modeUntil = performance.now() + 5500;
              setSpriteState("dragged");
              spawnParticlesFor("dragged", 2);
              showBubble("Hanging on! 🫣", 2000);
              return;
            }
          }
        }
      }

      s.vx = Math.max(-950, Math.min(950, s.vx * 0.72));
      s.vy = Math.max(-850, Math.min(850, s.vy * 0.72));
      if (s.y < -8 || Math.abs(s.vx) > 90 || Math.abs(s.vy) > 90) {
        s.mode = "fall";
        setSpriteState("falling");
        spawnParticlesFor("falling", 2);
      } else {
        s.y = 0;
        s.vx = 0;
        s.vy = 0;
        s.tiltDeg = 0;
        triggerEmotion("relieved", "Nice spot! 😌", 1500);
      }
      return;
    }

    const now = Date.now();
    s.rapidClicks = [...s.rapidClicks.filter((t) => now - t < 1800), now];
    if (s.rapidClicks.length >= 6) {
      s.rapidClicks = [];
      triggerEmotion("grumpy", "Hey! Stop poking me! 😤", 2200);
    } else if (s.rapidClicks.length >= 4) {
      triggerEmotion("dizzy", "Whoa, dizzy! 💫", 2000);
    } else {
      const reactions = [
        () => triggerActivity("jump", "Yay! ✨"),
        () => triggerActivity("perch"),
        () => triggerEmotion("heart-eyes", "Love this! 😍", 2100),
        () => triggerEmotion("excited", "Let's gooo! 🤩", 2000),
        () => triggerEmotion("cool", "Looking cool 😎", 2000),
        () => triggerActivity("question"),
      ];
      reactions[Math.floor(Math.random() * reactions.length)]();
    }
  };

  if (hidden) {
    return (
      <button
        type="button"
        className="orbit-pet-wake-pill"
        onClick={() => {
          setHidden(false);
          setTimeout(() => triggerActivity("wake", "I'm back! Missed me? 👋"), 80);
        }}
        aria-label="Bring back Orbit pet"
      >
        <span className="orbit-pet-wake-thumb" aria-hidden="true" />
        <span>Wake Orbit</span>
      </button>
    );
  }

  const cfg = STATES[anim] || STATES.idle;
  const safeFrame = frameIdx % cfg.frames;
  const bgPosX = cfg.frames > 1 ? (safeFrame / (cfg.frames - 1)) * 100 : 0;
  const emotionBadge = EMOTION_FX[anim]?.badge;

  return (
    <div className="orbit-pet-layer" aria-live="off">
      {spark && <div ref={sparkRef} className="orbit-pet-spark" aria-hidden="true" />}
      <div ref={shadowRef} className="orbit-pet-shadow" aria-hidden="true" />

      <div
        ref={anchorRef}
        className={`orbit-pet-anchor${dragging ? " is-dragging" : ""}${bubble ? " has-bubble" : ""}`}
        data-dancing={musicPlaying && !reduce && !dragging ? "true" : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onMouseEnter={() => {
          const s = stateRef.current;
          if (s.mode === "patrol" || s.mode === "sleepy") {
            triggerActivity("wave", "Pet me! 🧡");
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Orbit mascot pet — drag onto elements, throw, scroll, or click to interact"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerActivity("jump", "Boing! ✨");
          }
        }}
      >
        <div className="orbit-pet-controls" aria-label="Orbit activities">
          <button
            type="button"
            className="orbit-pet-ctrl-btn"
            title="Jump"
            onClick={(e) => {
              e.stopPropagation();
              triggerActivity("jump", "Boing! ✨");
            }}
          >
            ↑
          </button>
          <button
            type="button"
            className="orbit-pet-ctrl-btn"
            title="Sit / Stand on element"
            onClick={(e) => {
              e.stopPropagation();
              triggerActivity("perch");
            }}
          >
            🪑
          </button>
          <button
            type="button"
            className="orbit-pet-ctrl-btn"
            title="Ask question"
            onClick={(e) => {
              e.stopPropagation();
              triggerActivity("question");
            }}
          >
            ?
          </button>
          <button
            type="button"
            className="orbit-pet-ctrl-btn"
            title="Chase spark"
            onClick={(e) => {
              e.stopPropagation();
              triggerActivity("chase");
            }}
          >
            ✦
          </button>
          <button
            type="button"
            className="orbit-pet-ctrl-btn"
            title="Hide Orbit"
            onClick={(e) => {
              e.stopPropagation();
              setHidden(true);
            }}
          >
            ×
          </button>
        </div>

        <div ref={bubbleRef} className="orbit-pet-bubble-pos">
          <AnimatePresence>
            {bubble && (
              <motion.div
                key={bubble.text}
                className={`orbit-pet-bubble${bubble.options?.length ? " is-interactive" : ""}${bubble.tone === "hurt" ? " is-hurt" : ""}${bubble.tone === "christmas" ? " is-christmas" : ""}`}
                aria-live={bubble.tone === "christmas" ? "polite" : undefined}
                initial={{ opacity: 0, y: 6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.92 }}
                transition={{ duration: 0.22 }}
              >
                <span>{bubble.text}</span>
                {bubble.options?.length > 0 && (
                  <div className="orbit-pet-bubble-replies">
                    {bubble.options.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        className="orbit-pet-reply-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          try {
                            localStorage.setItem("zenoxi_orbit_expectation", opt.label);
                          } catch {}
                          if (opt.href) {
                            window.location.href = opt.href;
                          } else if (opt.action === "scroll-top") {
                            window.scrollTo({ top: 0, behavior: "smooth" });
                            triggerEmotion("scrolling-fast", "Wheee! To the top! 🚀", 1800);
                          } else if (opt.action) {
                            triggerActivity(opt.action);
                          } else {
                            triggerEmotion(opt.nextState || "excited", opt.reply, 3000);
                          }
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="orbit-pet-particles" aria-hidden="true">
          {particles.map((p) => (
            <motion.span
              key={p.id}
              className="orbit-pet-particle"
              style={{ left: `calc(50% + ${p.x}px)` }}
              initial={{ opacity: 0, y: 0, scale: 0.6 }}
              animate={{ opacity: [0, 1, 0], y: -40, scale: [0.6, 1.18, 0.9] }}
              transition={{ duration: 1.1, delay: p.delay, ease: "easeOut" }}
            >
              {p.symbol}
            </motion.span>
          ))}
        </div>

        <div ref={spriteWrapRef} className={`orbit-pet-sprite-wrap${isHurt ? " is-hurt" : ""}`}>
          <AnimatePresence>
            {emotionBadge && !bubble && (
              <motion.span
                key={emotionBadge}
                className="orbit-pet-emotion-badge"
                initial={{ opacity: 0, scale: 0.5, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={{ duration: 0.2 }}
                aria-hidden="true"
              >
                {emotionBadge}
              </motion.span>
            )}
          </AnimatePresence>
          <div
            className="orbit-pet-sprite-sheet"
            role="img"
            aria-label="Orbit mascot"
            style={{
              backgroundImage: `url(/orbit/sprites/${anim}.png)`,
              backgroundSize: `${cfg.frames * 100}% 100%`,
              backgroundPosition: `${bgPosX}% 0%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
