import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  Bot,
  Check,
  FileText,
  Layers,
  MessageSquare,
  Send,
  Smartphone,
} from "lucide-react";
import AuraOrb from "./AuraOrb";
import LuminousType from "./LuminousType";

/**
 * Crisp inline Google 'G' mark for the authentication pipeline node.
 */
function GoogleMark() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.74-2.48 1.18-4.22 1.18-3.24 0-5.98-2.19-6.96-5.13H1.03v3.14C3.04 21.18 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.04 14.04c-.25-.74-.39-1.53-.39-2.34s.14-1.6.39-2.34V6.22H1.03A11.98 11.98 0 0 0 0 11.7c0 1.93.46 3.76 1.03 5.48l4.01-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.82 1.03 6.22l4.01 3.14C6.02 6.94 8.76 4.75 12 4.75Z"
      />
    </svg>
  );
}

/**
 * Real multi-color Gmail-style envelope mark stacked over the Google mark.
 */
function MailMark() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M2 6.5V18a2 2 0 0 0 2 2h3V11.2L2 7.5z" />
      <path fill="#34A853" d="M22 6.5V18a2 2 0 0 1-2 2h-3v-8.8L22 7.5z" />
      <path fill="#FBBC05" d="M17 11.2V5l5-1.5V7.5z" />
      <path fill="#EA4335" d="M2 7.5V3.5L7 5l5 3.7L17 5v6.2L12 15z" />
      <path fill="#C5221F" d="M2 3.5l5 1.5V11.2L2 7.5z" />
    </svg>
  );
}

const PIPELINE_NODES = [
  {
    id: "start",
    stage: 0,
    title: "Sign in once",
    description: "Email code or Google",
    status: "Authenticated",
    useAuthIcons: true,
  },
  {
    id: "chat",
    stage: 1,
    title: "AI Chat",
    description: "Search web & files",
    status: "Thread ready",
    Icon: MessageSquare,
  },
  {
    id: "agents",
    stage: 1,
    title: "Website AI Chatbot",
    description: "24/7 site widget",
    status: "Widget live",
    Icon: Bot,
  },
  {
    id: "resume",
    stage: 1,
    title: "Resume & ATS",
    description: "Match & A4 PDF",
    status: "98% matched",
    Icon: FileText,
  },
  {
    id: "channels",
    stage: 1,
    title: "IG & WhatsApp",
    description: "/web handoff",
    status: "Synced to web",
    Icon: Smartphone,
  },
  {
    id: "workspace",
    stage: 2,
    title: "One Workspace",
    description: "All tools in one place",
    status: "Tools connected",
    Icon: Layers,
    useOrb: true,
  },
  {
    id: "anywhere",
    stage: 3,
    title: "Take it anywhere",
    description: "PDF, widget & /web",
    status: "Ready to share",
    Icon: Send,
  },
];

const PIPELINE_EDGES = [
  ["start", "chat"],
  ["start", "agents"],
  ["start", "resume"],
  ["start", "channels"],
  ["chat", "workspace"],
  ["agents", "workspace"],
  ["resume", "workspace"],
  ["channels", "workspace"],
  ["workspace", "anywhere"],
];

/**
 * Builds an orthogonal SVG path with rounded 10px corners between two horizontal nodes.
 */
function buildRoundedPath(x1, y1, x2, y2) {
  const dy = y2 - y1;
  if (Math.abs(dy) < 2) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }
  const midX = (x1 + x2) / 2;
  const r = Math.min(10, Math.abs(dy) / 2, Math.abs(x2 - x1) / 4);
  const sign = dy > 0 ? 1 : -1;
  return [
    `M ${x1} ${y1}`,
    `L ${midX - r} ${y1}`,
    `Q ${midX} ${y1} ${midX} ${y1 + sign * r}`,
    `L ${midX} ${y2 - sign * r}`,
    `Q ${midX} ${y2} ${midX + r} ${y2}`,
    `L ${x2} ${y2}`,
  ].join(" ");
}

/**
 * Single pipeline node card with rotating border beam while running and completion badge.
 */
function PipelineNodeCard({
  node,
  state,
  dimmed,
  nodeRef,
  onEnter,
  onLeave,
}) {
  const Icon = node.Icon;
  const isRunning = state === "running";
  const isDone = state === "done";

  return (
    <div
      ref={nodeRef}
      className={`wp-node${isRunning ? " is-running" : ""}${isDone ? " is-done" : ""}${dimmed ? " is-dimmed" : ""}`}
      onMouseEnter={() => onEnter?.(node.id)}
      onMouseLeave={() => onLeave?.()}
    >
      {isRunning && <span className="wp-node-beam" aria-hidden="true" />}
      <div className="wp-node-surface">
        <div className={`wp-node-icon${node.useAuthIcons ? " is-stacked" : ""}`}>
          {node.useAuthIcons ? (
            <div className="wp-auth-stack">
              <span className="wp-auth-badge is-first">
                <GoogleMark />
              </span>
              <span className="wp-auth-badge is-second">
                <MailMark />
              </span>
            </div>
          ) : node.useOrb ? (
            <AuraOrb size={20} thinking={isRunning} />
          ) : (
            <Icon size={16} />
          )}
          {isDone && (
            <span className="wp-node-check" aria-hidden="true">
              <Check size={9} strokeWidth={3} />
            </span>
          )}
        </div>
        <div className="wp-node-copy">
          <div className="wp-node-title">{node.title}</div>
          <div className="wp-node-sub">
            {isRunning ? (
              <span className="wp-running-shimmer">Running</span>
            ) : isDone ? (
              node.status
            ) : (
              node.description
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * `pipeline-tw`-inspired workflow section:
 * - Desktop: 3-column DAG (Sign in -> 4 Zenoxi Features -> One Workspace) with animated orthogonal beams.
 * - Mobile: Vertical stack where scrolling draws the connecting line down from one pipeline card to the next.
 */
export default function WorkspacePipeline() {
  const sectionRef = useRef(null);
  const graphRef = useRef(null);
  const nodeRefs = useRef({});
  const reduce = useReducedMotion();

  const [activeStage, setActiveStage] = useState(0);
  const [hoveredId, setHoveredId] = useState(null);
  const [edgePaths, setEdgePaths] = useState([]);
  const [mobileStep, setMobileStep] = useState(0);
  const [isMobileLines, setIsMobileLines] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const onChange = (e) => setIsMobileLines(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  // Desktop pipeline stage loop (0 -> 1 -> 2 -> 3 -> rest -> loop)
  useEffect(() => {
    if (reduce) {
      setActiveStage(4);
      return undefined;
    }

    let cancelled = false;
    let timer = 0;

    const runCycle = () => {
      if (cancelled) return;
      setActiveStage(0);
      timer = window.setTimeout(() => {
        if (cancelled) return;
        setActiveStage(1);
        timer = window.setTimeout(() => {
          if (cancelled) return;
          setActiveStage(2);
          timer = window.setTimeout(() => {
            if (cancelled) return;
            setActiveStage(3);
            timer = window.setTimeout(() => {
              if (cancelled) return;
              setActiveStage(4);
              timer = window.setTimeout(runCycle, 2100);
            }, 1150);
          }, 1150);
        }, 1150);
      }, 1050);
    };

    runCycle();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [reduce]);

  // Measure desktop orthogonal SVG paths between node cards
  const measureEdges = () => {
    const container = graphRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    if (!cRect.width || !cRect.height) return;

    const paths = PIPELINE_EDGES.map(([fromId, toId]) => {
      const fromEl = nodeRefs.current[fromId];
      const toEl = nodeRefs.current[toId];
      if (!fromEl || !toEl) return null;
      const fRect = fromEl.getBoundingClientRect();
      const tRect = toEl.getBoundingClientRect();
      const x1 = fRect.right - cRect.left;
      const y1 = fRect.top + fRect.height / 2 - cRect.top;
      const x2 = tRect.left - cRect.left;
      const y2 = tRect.top + tRect.height / 2 - cRect.top;
      return {
        id: `${fromId}-${toId}`,
        fromId,
        toId,
        fromStage: PIPELINE_NODES.find((n) => n.id === fromId)?.stage ?? 0,
        d: buildRoundedPath(x1, y1, x2, y2),
      };
    }).filter(Boolean);

    setEdgePaths(paths);
  };

  useLayoutEffect(() => {
    measureEdges();
    const container = graphRef.current;
    if (!container || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measureEdges);
    ro.observe(container);
    window.addEventListener("resize", measureEdges);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measureEdges);
    };
  }, []);

  // Mobile scroll-driven line progression
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 75%", "end 70%"],
  });

  const mobileLineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (reduce) {
      setMobileStep(PIPELINE_NODES.length);
      return;
    }
    const idx = Math.min(
      PIPELINE_NODES.length,
      Math.max(0, Math.floor(p * (PIPELINE_NODES.length + 0.6)))
    );
    setMobileStep(idx);
  });

  const getDesktopState = (stage) => {
    if (activeStage > stage) return "done";
    if (activeStage === stage) return "running";
    return "waiting";
  };

  const isEdgeHighlighted = (edge) => {
    if (!hoveredId) return true;
    if (hoveredId === "start") {
      return (
        edge.fromId === "start" ||
        edge.toId === "workspace" ||
        edge.toId === "anywhere"
      );
    }
    if (hoveredId === "workspace" || hoveredId === "anywhere") return true;
    return (
      edge.fromId === hoveredId ||
      edge.toId === hoveredId ||
      edge.toId === "anywhere"
    );
  };

  const isNodeDimmed = (node) => {
    if (!hoveredId) return false;
    if (
      hoveredId === "start" ||
      hoveredId === "workspace" ||
      hoveredId === "anywhere"
    ) {
      return false;
    }
    return (
      node.id !== hoveredId &&
      node.id !== "start" &&
      node.id !== "workspace" &&
      node.id !== "anywhere"
    );
  };

  const colStart = PIPELINE_NODES.filter((n) => n.stage === 0);
  const colFeatures = PIPELINE_NODES.filter((n) => n.stage === 1);
  const colHub = PIPELINE_NODES.filter((n) => n.stage === 2);
  const colEnd = PIPELINE_NODES.filter((n) => n.stage === 3);

  return (
    <section
      id="how"
      ref={sectionRef}
      className="wp-section"
      aria-labelledby="how-title"
    >
      <div className="wp-container">
        <div className="wp-header">
          <div className="wp-eyebrow">
            <span>How It Works</span>
          </div>
          <LuminousType
            as="h2"
            id="how-title"
            trigger="scroll"
            delay={0.06}
            stagger={0.12}
            className="wp-heading"
            lines={
              isMobileLines
                ? ["Every feature wired", "into one workspace."]
                : ["Every feature wired into one workspace."]
            }
          />
          <LuminousType
            as="p"
            trigger="scroll"
            luminous={false}
            delay={0.18}
            stagger={0.1}
            className="wp-sub"
            lines={
              isMobileLines
                ? [
                    "Start once, branch across AI Chat,",
                    "Website AI Chatbots, Resume Tools, and",
                    "Messaging — everything syncs back",
                    "to your single Zenoxi workspace.",
                  ]
                : [
                    "Start once, branch across AI Chat, Website AI Chatbots, Resume Tools, and Messaging — everything syncs back to your single Zenoxi workspace.",
                  ]
            }
          />
        </div>

        {/* Desktop Horizontal Pipeline DAG */}
        <div ref={graphRef} className="wp-desktop-graph">
          <svg className="wp-svg-layer" aria-hidden="true">
            <g className="wp-svg-base">
              {edgePaths.map((edge) => (
                <path
                  key={`base-${edge.id}`}
                  d={edge.d}
                  className="wp-edge-base"
                  style={{ opacity: isEdgeHighlighted(edge) ? 0.18 : 0.05 }}
                />
              ))}
            </g>
            <g className="wp-svg-active">
              {edgePaths.map((edge) => {
                const active = activeStage > edge.fromStage;
                return (
                  <motion.path
                    key={`act-${edge.id}`}
                    d={edge.d}
                    className="wp-edge-active"
                    initial={false}
                    animate={{
                      pathLength: active ? 1 : 0,
                      opacity: active ? (isEdgeHighlighted(edge) ? 1 : 0.18) : 0,
                    }}
                    transition={{
                      duration: reduce ? 0 : 0.65,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                );
              })}
            </g>
          </svg>

          <div className="wp-col">
            {colStart.map((node) => (
              <PipelineNodeCard
                key={node.id}
                node={node}
                state={getDesktopState(node.stage)}
                dimmed={isNodeDimmed(node)}
                nodeRef={(el) => {
                  nodeRefs.current[node.id] = el;
                }}
                onEnter={setHoveredId}
                onLeave={() => setHoveredId(null)}
              />
            ))}
          </div>

          <div className="wp-col wp-col-mid">
            {colFeatures.map((node) => (
              <PipelineNodeCard
                key={node.id}
                node={node}
                state={getDesktopState(node.stage)}
                dimmed={isNodeDimmed(node)}
                nodeRef={(el) => {
                  nodeRefs.current[node.id] = el;
                }}
                onEnter={setHoveredId}
                onLeave={() => setHoveredId(null)}
              />
            ))}
          </div>

          <div className="wp-col">
            {colHub.map((node) => (
              <PipelineNodeCard
                key={node.id}
                node={node}
                state={getDesktopState(node.stage)}
                dimmed={isNodeDimmed(node)}
                nodeRef={(el) => {
                  nodeRefs.current[node.id] = el;
                }}
                onEnter={setHoveredId}
                onLeave={() => setHoveredId(null)}
              />
            ))}
          </div>

          <div className="wp-col">
            {colEnd.map((node) => (
              <PipelineNodeCard
                key={node.id}
                node={node}
                state={getDesktopState(node.stage)}
                dimmed={isNodeDimmed(node)}
                nodeRef={(el) => {
                  nodeRefs.current[node.id] = el;
                }}
                onEnter={setHoveredId}
                onLeave={() => setHoveredId(null)}
              />
            ))}
          </div>
        </div>

        {/* Mobile Vertical Scroll-Driven Pipeline */}
        <div className="wp-mobile-stack">
          <div className="wp-mobile-rail" aria-hidden="true">
            <div className="wp-mobile-rail-bg" />
            <motion.div
              className="wp-mobile-rail-fill"
              style={{ scaleY: reduce ? 1 : mobileLineScale }}
            />
          </div>

          <div className="wp-mobile-nodes">
            {PIPELINE_NODES.map((node, idx) => {
              const state =
                mobileStep > idx
                  ? "done"
                  : mobileStep === idx
                  ? "running"
                  : "waiting";
              return (
                <div key={node.id} className="wp-mobile-item">
                  <span
                    className={`wp-mobile-dot${state === "done" ? " is-done" : ""}${state === "running" ? " is-running" : ""}`}
                    aria-hidden="true"
                  />
                  <PipelineNodeCard node={node} state={state} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
