import { useId, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowDownRight } from "lucide-react";
import LuminousType from "./LuminousType";
import RisingLines from "./RisingLines";

const ZENOXI_FAQS = [
  {
    question: "What can I do with Zenoxi?",
    answer:
      "Use AI chat with PDFs and web search, tailor FAANG-style resumes for free, embed a website AI assistant, and continue Instagram or WhatsApp chats in the web app with /web.",
  },
  {
    question: "Are resume tools really free for students?",
    answer:
      "Yes. Zenoxi was built so students and freshers can check ATS alignment, tailor drafts, and export clean A4 PDFs without subscriptions or 60%-locked scores.",
  },
  {
    question: "How does the website AI chatbot work?",
    answer:
      "It answers visitor questions 24/7 using your uploaded PDFs and site knowledge, captures leads, and stays responsive even if your own backend sleeps on a free host.",
  },
  {
    question: "How does /web continuity work across platforms?",
    answer:
      "Send /web in Instagram (and soon WhatsApp) to open that exact thread in Zenoxi Web, or link back to continue the same conversation across all three.",
  },
  {
    question: "Where can I report bugs or suggest features?",
    answer:
      "Send feedback anytime via support email (vadlaanilchary225@gmail.com) or drop a message in the chat widget at the bottom corner.",
  },
];

/**
 * Centered, shadow-free FAQ section with bottom-border accordion rows
 * and right-side animated arrows.
 */
const MASK_EASE = [0.22, 1, 0.36, 1];

export default function FAQFlexRail({ items = ZENOXI_FAQS }) {
  const [openIdx, setOpenIdx] = useState(0);
  const faqId = useId();
  const listRef = useRef(null);
  const listInView = useInView(listRef, { once: true, amount: 0.12 });
  const reduce = useReducedMotion();

  return (
    <section id="faq" className="faq-split-section" aria-labelledby="faq-title">
      <div className="faq-split-outer">
        {/* Centered Header across top middle */}
        <div className="faq-rail-header is-centered">
          <div className="wp-eyebrow">
            <span>Common Questions</span>
          </div>
          <LuminousType
            as="h2"
            id="faq-title"
            trigger="scroll"
            delay={0.06}
            className="faq-rail-heading"
            lines={["A few things to know."]}
          />
          <LuminousType
            as="p"
            trigger="scroll"
            luminous={false}
            delay={0.14}
            className="faq-rail-sub"
            lines={["Quick answers about Zenoxi’s tools and how they work."]}
          />
        </div>

        {/* Full-width centered FAQ accordion */}
        <div className="faq-split-container">
          <div ref={listRef} className="faq-split-right">
            {items.map((item, idx) => {
              const isOpen = openIdx === idx;
              const panelId = `${faqId}-panel-${idx}`;
              const rowDelay = 0.06 + idx * 0.08;
              return (
                <div
                  key={item.question}
                  className={`faq-split-item${isOpen ? " is-open" : ""}`}
                >
                  <button
                    type="button"
                    className="faq-split-trigger"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  >
                    <span className="faq-split-num" style={{ overflow: "hidden" }}>
                      <motion.span
                        style={{ display: "inline-block", willChange: "transform, opacity" }}
                        initial={reduce ? false : { y: "115%", opacity: 0 }}
                        animate={reduce || listInView ? { y: "0%", opacity: 1 } : { y: "115%", opacity: 0 }}
                        transition={{ duration: reduce ? 0 : 0.62, delay: reduce ? 0 : rowDelay, ease: MASK_EASE }}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </motion.span>
                    </span>
                    <span className="faq-split-q" style={{ overflow: "hidden" }}>
                      <motion.span
                        style={{ display: "block", willChange: "transform, opacity" }}
                        initial={reduce ? false : { y: "115%", opacity: 0 }}
                        animate={reduce || listInView ? { y: "0%", opacity: 1 } : { y: "115%", opacity: 0 }}
                        transition={{ duration: reduce ? 0 : 0.62, delay: reduce ? 0 : rowDelay + 0.04, ease: MASK_EASE }}
                      >
                        {item.question}
                      </motion.span>
                    </span>
                    <span className="faq-split-arrow" aria-hidden="true">
                      <ArrowDownRight size={18} />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        className="faq-split-panel"
                        initial={reduce ? false : { height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={reduce ? undefined : { height: 0, opacity: 0 }}
                        transition={{
                          duration: reduce ? 0 : 0.3,
                          ease: MASK_EASE,
                        }}
                      >
                        <p className="faq-split-a" style={{ overflow: "hidden" }}>
                          <motion.span
                            style={{ display: "block", willChange: "transform, opacity" }}
                            initial={reduce ? false : { y: "100%", opacity: 0 }}
                            animate={{ y: "0%", opacity: 1 }}
                            transition={{ duration: reduce ? 0 : 0.45, delay: reduce ? 0 : 0.08, ease: MASK_EASE }}
                          >
                            {item.answer}
                          </motion.span>
                        </p>
                        <div className="faq-rising-lines" aria-hidden="true">
                          <RisingLines />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
