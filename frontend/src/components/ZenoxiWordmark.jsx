import { motion } from "framer-motion";

export default function ZenoxiWordmark({ className = "", orbLayoutId, hideOrb = false, animateLetters = false }) {
  return (
    <span className={`zenoxi-wordmark ${className}`} role="img" aria-label="Zenoxi">
      <motion.span
        aria-hidden="true"
        initial={animateLetters ? { opacity: 0, x: -8 } : false}
        animate={{ opacity: hideOrb ? 0 : 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
      >
        Zen
      </motion.span>
      {!hideOrb ? (
        <motion.img
          layoutId={orbLayoutId}
          className="zenoxi-wordmark-orb"
          src="/zenoxi-orb.svg"
          width="402"
          height="236"
          alt=""
          transition={{ type: "spring", stiffness: 180, damping: 24, mass: 0.9 }}
        />
      ) : (
        <span className="zenoxi-wordmark-orb" style={{ opacity: 0 }} aria-hidden="true" />
      )}
      <motion.span
        aria-hidden="true"
        initial={animateLetters ? { opacity: 0, x: 8 } : false}
        animate={{ opacity: hideOrb ? 0 : 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
      >
        xi
      </motion.span>
    </span>
  );
}
