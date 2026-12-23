import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import MaskedLinesReveal from "./MaskedLinesReveal";

const TILT_DEG = 16;
const ROLL_DEG = -16;
const TILT_RAD = (TILT_DEG * Math.PI) / 180;
const ROLL_RAD = (ROLL_DEG * Math.PI) / 180;
const COS_ROLL = Math.cos(ROLL_RAD);
const SIN_ROLL = Math.sin(ROLL_RAD);

function shortestAngleDelta(from, to) {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function MiniA4Template({ tpl }) {
  return (
    <div className={`sst-a4 is-${tpl.id}`} style={{ "--tpl-accent": tpl.accent }}>
      <div className="sst-a4-top">
        <span className="sst-a4-name">{tpl.name}</span>
        <span className="sst-a4-badge">{tpl.badge}</span>
      </div>

      {/* Classic: single-column Harvard ATS */}
      {tpl.id === "classic" && (
        <div className="sst-a4-body">
          <div className="sst-a4-head is-rule">
            <span className="sst-bar is-dark w-55 h-5" />
            <span className="sst-bar is-muted w-75" />
          </div>
          <div className="sst-a4-sec">
            <span className="sst-sec-line" />
            <span className="sst-bar w-95" />
            <span className="sst-bar w-88" />
          </div>
          <div className="sst-a4-sec">
            <span className="sst-sec-line" />
            <span className="sst-bar is-dark w-60" />
            <span className="sst-bar w-92" />
            <span className="sst-bar w-80" />
          </div>
          <div className="sst-a4-sec">
            <span className="sst-sec-line" />
            <span className="sst-bar w-85" />
          </div>
        </div>
      )}

      {/* FAANG / MAANG: bold impact + metrics */}
      {tpl.id === "faang" && (
        <div className="sst-a4-body">
          <div className="sst-a4-banner is-orange">
            <span className="sst-bar is-white w-50 h-5" />
            <span className="sst-bar is-white-dim w-70" />
          </div>
          <div className="sst-a4-sec">
            <span className="sst-bar is-accent w-45" />
            <div className="sst-bullet">
              <span className="sst-dot is-accent" />
              <span className="sst-bar w-90" />
            </div>
            <div className="sst-bullet">
              <span className="sst-dot is-accent" />
              <span className="sst-bar w-82" />
            </div>
          </div>
          <div className="sst-a4-sec">
            <span className="sst-bar is-accent w-40" />
            <div className="sst-chips">
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>
      )}

      {/* WITCH / MNC: Skills matrix + Certifications */}
      {tpl.id === "witch" && (
        <div className="sst-a4-body">
          <div className="sst-a4-head is-blue-tint">
            <span className="sst-bar is-dark w-55 h-5" />
            <span className="sst-bar is-accent w-65" />
          </div>
          <div className="sst-a4-sec">
            <span className="sst-bar is-accent w-55" />
            <div className="sst-chips">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
          <div className="sst-a4-sec">
            <span className="sst-bar is-accent w-50" />
            <span className="sst-bar w-92" />
            <span className="sst-bar w-78" />
          </div>
        </div>
      )}

      {tpl.id === "modern" && (
        <div className="sst-a4-body">
          <div className="sst-a4-sec">
            <span className="sst-bar is-accent w-55 h-5" />
            <span className="sst-bar w-82" />
          </div>
          <div className="sst-a4-main">
            <span className="sst-bar is-accent w-55 h-5" />
            <span className="sst-bar w-95" />
            <span className="sst-bar w-82" />
            <span className="sst-bar is-accent w-48" />
            <span className="sst-bar w-90" />
            <span className="sst-bar w-72" />
          </div>
        </div>
      )}

      {/* Professional: executive dark header */}
      {tpl.id === "professional" && (
        <div className="sst-a4-body">
          <div className="sst-a4-banner is-purple">
            <span className="sst-bar is-white w-58 h-5" />
            <span className="sst-bar is-white-dim w-45" />
          </div>
          <div className="sst-a4-sec">
            <span className="sst-bar is-accent w-52" />
            <span className="sst-bar w-95" />
            <span className="sst-bar w-86" />
          </div>
          <div className="sst-a4-sec">
            <span className="sst-bar is-accent w-48" />
            <span className="sst-bar w-90" />
            <span className="sst-bar w-76" />
          </div>
        </div>
      )}
    </div>
  );
}

export default function SpinShutterTemplates({ templates, activeId, onSelect }) {
  const stageRef = useRef(null);
  const inView = useInView(stageRef, { once: true, amount: 0.2 });
  const reduce = useReducedMotion();

  const count = templates.length;
  const activeIndex = Math.max(
    0,
    templates.findIndex((t) => t.id === activeId)
  );
  const active = templates[activeIndex] || templates[0];

  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [orbitDeg, setOrbitDeg] = useState(() => -(activeIndex / count) * Math.PI * 2);
  const [openProgress, setOpenProgress] = useState(reduce ? 1 : 0);

  const orbitMv = useMotionValue(-(activeIndex / count) * Math.PI * 2);
  const openMv = useMotionValue(reduce ? 1 : 0);
  const dragStartX = useRef(null);
  const dragStartAngle = useRef(0);

  // Intro "spin open" when scrolled into view
  useEffect(() => {
    if (reduce) {
      openMv.set(1);
      setOpenProgress(1);
      return;
    }
    if (!inView) return;
    openMv.set(0);
    const controls = animate(openMv, 1, {
      duration: 0.95,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setOpenProgress(v),
    });
    return () => controls.stop();
  }, [inView, reduce, openMv]);

  // Spin orbit smoothly to bring activeIndex to front-center (θ = 0)
  useEffect(() => {
    const baseTarget = -(activeIndex / count) * Math.PI * 2;
    const current = orbitMv.get();
    const delta = shortestAngleDelta(current, baseTarget);
    const target = current + delta;

    if (reduce) {
      orbitMv.set(target);
      setOrbitDeg(target);
      return;
    }

    const controls = animate(orbitMv, target, {
      type: "spring",
      stiffness: 135,
      damping: 22,
      mass: 0.95,
      onUpdate: (v) => setOrbitDeg(v),
    });
    return () => controls.stop();
  }, [activeIndex, count, reduce, orbitMv]);

  const replayIntro = () => {
    if (reduce) return;
    openMv.set(0);
    animate(openMv, 1, {
      duration: 0.95,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setOpenProgress(v),
    });
  };

  const handlePointerDown = (e) => {
    dragStartX.current = e.clientX;
    dragStartAngle.current = orbitMv.get();
  };

  const handlePointerUp = (e) => {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(dx) < 28) return;
    const step = dx > 0 ? -1 : 1;
    const nextIdx = (activeIndex + step + count) % count;
    onSelect(templates[nextIdx].id);
  };

  return (
    <div className="sst-root" style={{ "--tpl-accent": active.accent }}>
      {/* Spin Shutter 3D Tilted Orbital Gallery */}
      <div
        ref={stageRef}
        className="sst-orbit-stage"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          dragStartX.current = null;
          setHoveredIdx(null);
        }}
        role="region"
        aria-label="Spin Shutter 3D resume template orbit"
      >
        <button
          type="button"
          className="sst-replay-btn"
          onClick={replayIntro}
          title="Replay spin-open animation"
          aria-label="Replay spin-open animation"
        >
          <RotateCcw size={13} />
          <span>Spin</span>
        </button>

        <div className="sst-orbit-center">
          {templates.map((tpl, idx) => {
            const slotOffset = ((idx / count) * Math.PI * 2) * openProgress;
            const theta = orbitDeg + slotOffset;

            // 3D tilted ellipse coordinates
            const rx = 148;
            const ry = 92;
            const rawX = rx * Math.sin(theta);
            const rawY = ry * Math.cos(theta) * Math.sin(TILT_RAD) * 1.95;

            // Apply diagonal roll (-16 deg) and nudge slightly upward so front card never clips bottom
            const x = rawX * COS_ROLL - rawY * SIN_ROLL;
            const y = rawX * SIN_ROLL + rawY * COS_ROLL - 8;

            // Depth: +1 = front center, -1 = rear arc
            const depth = Math.cos(theta);
            const normDepth = (depth + 1) / 2; // 0..1

            const isFront = idx === activeIndex;
            const isHovered = hoveredIdx === idx;

            const scale = 0.6 + normDepth * 0.36 + (isHovered && !isFront ? 0.05 : 0);
            const blurPx = isFront || isHovered ? 0 : Math.max(0, (1 - normDepth) * 3.2);
            const opacity = isFront || isHovered ? 1 : 0.42 + normDepth * 0.52;
            const zIndex = isHovered ? 120 : Math.round(normDepth * 90) + (isFront ? 20 : 0);

            return (
              <button
                key={tpl.id}
                type="button"
                className={`sst-card${isFront ? " is-front" : ""}`}
                style={{
                  transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
                  filter: blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : "none",
                  opacity: opacity.toFixed(3),
                  zIndex,
                  "--tpl-accent": tpl.accent,
                }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => onSelect(tpl.id)}
                aria-label={`Select ${tpl.name} template`}
                aria-pressed={isFront}
              >
                <MiniA4Template tpl={tpl} />
              </button>
            );
          })}
        </div>

        {/* Subtle radial floor shadow */}
        <div className="sst-orbit-glow" aria-hidden="true" />
      </div>

      {/* Selected Template Info with Masked-Line Text Reveal Animation */}
      <div className="sst-info-panel">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            className="sst-info-inner"
            initial={reduce ? false : { opacity: 0.9 }}
            animate={{ opacity: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -6, transition: { duration: 0.16 } }}
          >
            <MaskedLinesReveal
              as="div"
              className="rts-tpl-kicker"
              delay={0.02}
              duration={0.48}
              lines={[active.audience]}
            />
            <MaskedLinesReveal
              as="h3"
              className="sst-info-title"
              delay={0.07}
              duration={0.56}
              lines={[`${active.name} Template`]}
            />
            <MaskedLinesReveal
              as="p"
              className="sst-info-desc"
              delay={0.13}
              duration={0.58}
              lines={[active.desc]}
            />

            <ul className="rts-tpl-points">
              {active.highlights.map((item, i) => (
                <motion.li
                  key={item}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.38,
                    delay: reduce ? 0 : 0.16 + i * 0.055,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <CheckCircle2 size={15} />
                  <span>{item}</span>
                </motion.li>
              ))}
            </ul>

            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: reduce ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <a href="/resume?app=true" className="btn btn-primary rts-tpl-cta">
                <span>Try {active.name} in Builder</span>
                <ArrowRight size={15} />
              </a>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
