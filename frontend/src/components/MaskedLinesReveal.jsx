import { Children, cloneElement, isValidElement, useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

const MASK_EASE = [0.22, 1, 0.36, 1];

/**
 * Masked-line text reveal inspired by Framer's `ScrollRevealText` ("Masked Lines" preset).
 * Each line sits inside an `overflow: hidden` clip mask and slides smoothly upward from `110%` to `0%`.
 */
export default function MaskedLinesReveal({
  lines,
  trigger = "load",
  stagger = 0.11,
  duration = 0.72,
  delay = 0.05,
  className = "",
  as: Tag = "div",
}) {
  const containerRef = useRef(null);
  const inView = useInView(containerRef, { once: true, amount: 0.1 });
  const reduce = useReducedMotion();

  const MotionTag = motion[Tag] || motion.div;
  const shouldShow = reduce || trigger !== "scroll" || inView;

  return (
    <MotionTag ref={containerRef} className={`masked-reveal ${className}`}>
      {lines.map((line, idx) => {
        return (
          <span
            key={idx}
            style={{
              display: "block",
              overflow: "hidden",
              paddingBottom: "0.08em",
              marginBottom: "-0.08em",
            }}
          >
            <motion.span
              style={{ display: "block", willChange: "transform" }}
              initial={reduce ? false : { y: "110%", opacity: 0.001 }}
              animate={shouldShow ? { y: "0%", opacity: 1 } : { y: "110%", opacity: 0.001 }}
              transition={{
                duration: reduce ? 0 : duration,
                delay: reduce ? 0 : delay + idx * stagger,
                ease: MASK_EASE,
              }}
            >
              {isValidElement(line) ? cloneElement(line) : Children.toArray(line)}
            </motion.span>
          </span>
        );
      })}
    </MotionTag>
  );
}
