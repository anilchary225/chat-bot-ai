import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const VAPOR_EASE = [0.16, 1, 0.3, 1];

/**
 * React Bits Pro `vapor-type-tw`-inspired text animation:
 * Characters condense cleanly out of dispersed vapor (blur + drift + scale),
 * hold crisply in place, then softly evaporate and condense back in a calm loop.
 */
export default function VaporType({
  text = "ZENOXI",
  inView = true,
  className = "",
  holdMs = 4600,
  vaporMs = 1350,
}) {
  const reduce = useReducedMotion();
  const [vaporized, setVaporized] = useState(false);

  useEffect(() => {
    if (reduce || !inView) return undefined;
    let holdTimer = 0;
    let condenseTimer = 0;

    const scheduleCycle = () => {
      holdTimer = window.setTimeout(() => {
        setVaporized(true);
        condenseTimer = window.setTimeout(() => {
          setVaporized(false);
          scheduleCycle();
        }, vaporMs);
      }, holdMs);
    };

    // Wait for initial entrance condense before starting gentle loop
    const startTimer = window.setTimeout(scheduleCycle, 1600);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(holdTimer);
      window.clearTimeout(condenseTimer);
    };
  }, [reduce, inView, holdMs, vaporMs]);

  const chars = Array.from(text);

  return (
    <span className={className}>
      {chars.map((char, idx) => {
        const driftX = (idx - (chars.length - 1) / 2) * 5;
        const hiddenState = {
          opacity: 0.08,
          filter: "blur(24px)",
          y: -18,
          x: driftX,
          scale: 1.12,
        };
        const visibleState = {
          opacity: 1,
          filter: "blur(0px)",
          y: 0,
          x: 0,
          scale: 1,
        };

        return (
          <motion.span
            key={`${idx}-${char}`}
            style={{
              display: "inline-block",
              willChange: "transform, opacity, filter",
            }}
            initial={
              reduce
                ? false
                : {
                    opacity: 0,
                    filter: "blur(26px)",
                    y: 22,
                    x: driftX,
                    scale: 1.16,
                  }
            }
            animate={
              reduce
                ? visibleState
                : !inView
                  ? hiddenState
                  : vaporized
                    ? hiddenState
                    : visibleState
            }
            transition={{
              duration: reduce ? 0 : 1.1,
              delay: reduce ? 0 : idx * 0.07,
              ease: VAPOR_EASE,
            }}
          >
            {char === " " ? "\u00A0" : char}
          </motion.span>
        );
      })}
    </span>
  );
}
