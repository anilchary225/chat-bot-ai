import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

const MASK_EASE = [0.22, 1, 0.36, 1];

/**
 * Typography combining masked-line entrance with React Bits Pro `luminous-type-tw`:
 * a drifting spotlight (that also follows the pointer) bringing dimmed text into crisp focus
 * with Zenoxi's warm orb-orange edge accent. Supports both `trigger="load"` and `trigger="scroll"`.
 */
export default function LuminousType({
  lines,
  className = "",
  stagger = 0.12,
  delay = 0.12,
  trigger = "load",
  as: Tag = "h1",
  id,
  prefix = null,
  luminous = true,
}) {
  const containerRef = useRef(null);
  const inView = useInView(containerRef, { once: true, amount: 0.15 });
  const reduce = useReducedMotion();
  const [isDark, setIsDark] = useState(() => document.documentElement.dataset.theme === "dark");
  const spotRef = useRef({ x: 50, y: 50, targetX: 50, targetY: 50, hovered: false });
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  const shouldAnimate = trigger === "scroll" ? inView : true;

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.dataset.theme === "dark");
    window.addEventListener("zenoxi:theme-change", sync);
    return () => window.removeEventListener("zenoxi:theme-change", sync);
  }, []);

  useEffect(() => {
    if (reduce || !luminous) return;
    let rafId = 0;

    const tick = (time) => {
      const s = spotRef.current;
      if (!s.hovered) {
        s.targetX = 50 + Math.sin(time * 0.0011) * 34;
        s.targetY = 50 + Math.sin(time * 0.0018) * 28;
      }
      s.x += (s.targetX - s.x) * 0.09;
      s.y += (s.targetY - s.y) * 0.09;
      setSpot({ x: s.x, y: s.y });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reduce, luminous]);

  const handlePointerMove = (e) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    spotRef.current.hovered = true;
    spotRef.current.targetX = ((e.clientX - rect.left) / rect.width) * 100;
    spotRef.current.targetY = ((e.clientY - rect.top) / rect.height) * 100;
  };

  const handlePointerLeave = () => {
    spotRef.current.hovered = false;
  };

  const gradient = isDark
    ? `radial-gradient(circle 240px at ${spot.x}% ${spot.y}%, #ffffff 0%, #ff7a45 45%, rgba(255, 255, 255, 0.45) 88%)`
    : `radial-gradient(circle 240px at ${spot.x}% ${spot.y}%, #09090b 0%, #ff6b35 45%, rgba(9, 9, 11, 0.46) 88%)`;

  const MotionTag = motion[Tag] || motion.div;

  return (
    <MotionTag
      id={id ?? (Tag === "h1" ? "hero-title" : undefined)}
      ref={containerRef}
      className={`luminous-type-heading ${className}`}
      onPointerMove={luminous ? handlePointerMove : undefined}
      onPointerLeave={luminous ? handlePointerLeave : undefined}
    >
      {lines.map((line, idx) => (
        <span
          key={idx}
          style={{
            display: "block",
            overflow: "hidden",
            padding: "0.14em 0",
            margin: "-0.14em 0",
          }}
        >
          <motion.span
            className="luminous-type-line"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: prefix && idx === 0 ? 10 : 0,
              willChange: "transform, opacity",
            }}
            initial={reduce ? false : { y: "115%", opacity: 0 }}
            animate={shouldAnimate ? { y: "0%", opacity: 1 } : { y: "115%", opacity: 0 }}
            transition={{
              duration: reduce ? 0 : 0.75,
              delay: reduce ? 0 : delay + idx * stagger,
              ease: MASK_EASE,
            }}
          >
            {idx === 0 && prefix}
            {luminous ? (
              <span
                style={{
                  backgroundImage: reduce ? "none" : gradient,
                  WebkitBackgroundClip: reduce ? undefined : "text",
                  backgroundClip: reduce ? undefined : "text",
                  WebkitTextFillColor: reduce ? undefined : "transparent",
                  color: reduce ? (isDark ? "#ffffff" : "#09090b") : "transparent",
                }}
              >
                {line}
              </span>
            ) : (
              <span>{line}</span>
            )}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}
