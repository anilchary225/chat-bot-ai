import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const DEFAULT_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "stats", label: "Live Stats" },
  { id: "features", label: "Features" },
  { id: "how", label: "Workflow" },
  { id: "about", label: "About" },
  { id: "faq", label: "FAQ" },
  { id: "contact", label: "Contact" },
];

/**
 * Framer-style vertical Table of Contents spine (`TOC-yhIYWQ.js`).
 * Displays 5 minimal horizontal tick lines that expand to show Geist Mono uppercase labels on hover.
 */
export default function FramerTOC({ sections = DEFAULT_SECTIONS }) {
  const [hovered, setHovered] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [activeId, setActiveId] = useState(sections[0]?.id || "overview");
  const [isScrolling, setIsScrolling] = useState(false);
  const [isDark, setIsDark] = useState(() => document.documentElement.dataset.theme === "dark");

  useEffect(() => {
    let timer = 0;
    const onScroll = () => {
      setIsScrolling(true);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => setIsScrolling(false), 1100);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.dataset.theme === "dark");
    window.addEventListener("zenoxi:theme-change", sync);
    return () => window.removeEventListener("zenoxi:theme-change", sync);
  }, []);

  useEffect(() => {
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter(Boolean);
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveId(id);
    }
  };

  const activeColor = isDark ? "#FFFFFF" : "#09090B";
  const idleLineColor = isDark ? "#3F3F46" : "#D4D4D8";
  const idleLabelColor = isDark ? "#71717A" : "#A1A1AA";

  return (
    <nav
      className="framer-toc"
      aria-label="Page sections"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setHoveredIdx(null);
      }}
    >
      {sections.map((sec, idx) => {
        const isActive = activeId === sec.id;
        const isHighlighted = hoveredIdx === idx || (hoveredIdx === null && isActive);
        const showLabel = hovered || (isScrolling && isActive);
        return (
          <button
            key={sec.id}
            type="button"
            className={`framer-toc-item${isHighlighted ? " is-active" : ""}`}
            onMouseEnter={() => setHoveredIdx(idx)}
            onClick={() => scrollTo(sec.id)}
            aria-label={`Jump to ${sec.label}`}
          >
            <motion.span
              className="framer-toc-line"
              animate={{
                width: isHighlighted ? 28 : 16,
                backgroundColor: isHighlighted ? activeColor : idleLineColor,
              }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
            />
            <motion.span
              className="framer-toc-label"
              initial={false}
              animate={{
                opacity: showLabel ? 1 : 0,
                x: showLabel ? 0 : -6,
                color: isHighlighted ? activeColor : idleLabelColor,
              }}
              transition={{ duration: 0.2 }}
            >
              {sec.label}
            </motion.span>
          </button>
        );
      })}
    </nav>
  );
}
