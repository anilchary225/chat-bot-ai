import { useEffect, useId, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

/**
 * Directional horizontal speed-blur number counter inspired by React Bits Pro `speeding-text-tw`.
 * Each comma-separated digit group uses its own SVG `<feGaussianBlur stdDeviation="blurX 0" />`
 * driven by that group's instantaneous rate of change.
 */
export default function SpeedingText({
  value = 0,
  from = 0,
  duration = 2200,
  blurStrength = 1,
  maxBlur = 14,
  italic = true,
  startOnView = true,
  showSeparator = true,
  className = "",
}) {
  const uid = useId().replace(/:/g, "");
  const containerRef = useRef(null);
  const inView = useInView(containerRef, { once: true, amount: 0.35 });
  const reduce = useReducedMotion();

  const targetFormatted = Math.round(value).toLocaleString("en-US");
  const targetGroups = targetFormatted.split(",");
  const groupCount = targetGroups.length;

  const [displayValue, setDisplayValue] = useState(reduce ? value : from);
  const blurRefs = useRef([]);

  const shouldStart = startOnView ? inView : true;

  useEffect(() => {
    if (reduce) {
      setDisplayValue(value);
      return;
    }
    if (!shouldStart) return;

    let rafId = 0;
    const startTime = performance.now();
    let prevValue = from;
    let prevGroups = Math.round(from).toLocaleString("en-US").padStart(targetFormatted.length, "0").split(",");

    const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = easeOutQuart(progress);
      const current = from + (value - from) * eased;
      const rounded = Math.round(current);

      setDisplayValue(rounded);

      const curGroups = rounded.toLocaleString("en-US").split(",");
      const deltaTotal = Math.abs(current - prevValue);

      for (let i = 0; i < groupCount; i += 1) {
        const filterNode = blurRefs.current[i];
        if (!filterNode) continue;

        // Higher-significance groups change slower; lowest group blurs proportional to velocity
        const groupIdxFromRight = groupCount - 1 - i;
        const scale = Math.pow(10, groupIdxFromRight * 3);
        const groupDelta = deltaTotal / scale;
        const curStr = curGroups[i] ?? "";
        const prevStr = prevGroups[i] ?? "";
        const changed = curStr !== prevStr;

        let blurX = 0;
        if (progress < 1 && (changed || groupDelta > 0.08)) {
          blurX = Math.min(maxBlur, Math.max(changed ? 2.5 : 0, groupDelta * 0.42 * blurStrength));
        }
        filterNode.setAttribute("stdDeviation", `${blurX.toFixed(2)} 0`);
      }

      prevValue = current;
      prevGroups = curGroups;

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        for (let i = 0; i < groupCount; i += 1) {
          blurRefs.current[i]?.setAttribute("stdDeviation", "0 0");
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [shouldStart, value, from, duration, blurStrength, maxBlur, groupCount, reduce, targetFormatted.length]);

  const formatted = Math.round(displayValue).toLocaleString("en-US");
  const groups = formatted.split(",");

  return (
    <span
      ref={containerRef}
      className={`speeding-text ${className}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        fontStyle: italic ? "italic" : "normal",
        transform: italic ? "skewX(-10deg)" : undefined,
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "pre",
      }}
    >
      {/* Hidden SVG filters for directional horizontal speed blur */}
      <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }} aria-hidden="true">
        <defs>
          {Array.from({ length: groupCount }, (_, i) => (
            <filter key={i} id={`st-${uid}-${i}`} x="-40%" y="-20%" width="180%" height="140%">
              <feGaussianBlur
                ref={(el) => {
                  blurRefs.current[i] = el;
                }}
                in="SourceGraphic"
                stdDeviation="0 0"
              />
            </filter>
          ))}
        </defs>
      </svg>

      {groups.map((grp, idx) => (
        <span key={idx} style={{ display: "inline-flex", alignItems: "center" }}>
          <span
            style={{
              display: "inline-block",
              filter: reduce ? undefined : `url(#st-${uid}-${idx})`,
              willChange: "filter",
            }}
          >
            {grp}
          </span>
          {showSeparator && idx < groups.length - 1 && (
            <span style={{ opacity: 1, transition: "opacity 140ms" }}>,</span>
          )}
        </span>
      ))}
    </span>
  );
}
