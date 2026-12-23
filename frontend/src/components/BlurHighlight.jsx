import { Fragment, useMemo, useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

/**
 * Splits `text` into plain segments and highlighted segments matching `highlightedBits`.
 */
function segmentText(text, highlightedBits) {
  if (!highlightedBits?.length) return [{ text, highlighted: false }];
  const escaped = highlightedBits
    .filter(Boolean)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return [{ text, highlighted: false }];

  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      highlighted: escaped.some((pat) => new RegExp(`^${pat}$`, "i").test(part)),
    }));
}

/**
 * Adaptation of React Bits Pro `blur-highlight-tw`:
 * Blur-to-focus paragraph reveal followed by a left-to-right marker wipe
 * across key highlighted phrases.
 */
export default function BlurHighlight({
  children,
  highlightedBits = [],
  highlightColor = "rgba(255, 106, 43, 0.2)",
  blurAmount = 8,
  inactiveOpacity = 0.25,
  blurDelay = 0,
  blurDuration = 0.75,
  highlightDelay = 0.38,
  highlightDuration = 0.9,
  className = "",
}) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.2 });

  const text = typeof children === "string" ? children : String(children ?? "");
  const segments = useMemo(
    () => segmentText(text, highlightedBits),
    [text, highlightedBits]
  );

  const active = reduce || inView;

  return (
    <motion.span
      ref={ref}
      className={`bh-container ${className}`}
      style={{ display: "block" }}
      initial={
        reduce
          ? false
          : { opacity: inactiveOpacity, filter: `blur(${blurAmount}px)` }
      }
      animate={
        active
          ? { opacity: 1, filter: "blur(0px)" }
          : { opacity: inactiveOpacity, filter: `blur(${blurAmount}px)` }
      }
      transition={{
        duration: reduce ? 0 : blurDuration,
        delay: reduce ? 0 : blurDelay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {segments.map((seg, idx) =>
        seg.highlighted ? (
          <motion.span
            key={`${idx}-${seg.text}`}
            className="bh-mark"
            style={{
              backgroundImage: `linear-gradient(${highlightColor}, ${highlightColor})`,
              backgroundRepeat: "no-repeat",
              backgroundPosition: "0% 0%",
            }}
            initial={reduce ? { backgroundSize: "100% 100%" } : { backgroundSize: "0% 100%" }}
            animate={
              active
                ? { backgroundSize: "100% 100%" }
                : { backgroundSize: "0% 100%" }
            }
            transition={{
              duration: reduce ? 0 : highlightDuration,
              delay: reduce ? 0 : highlightDelay + idx * 0.04,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {seg.text}
          </motion.span>
        ) : (
          <Fragment key={`${idx}-${seg.text}`}>{seg.text}</Fragment>
        )
      )}
    </motion.span>
  );
}
