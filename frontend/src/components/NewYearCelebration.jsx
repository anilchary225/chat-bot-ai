import { useEffect, useState } from "react";
import { isNewYearCelebrationDay } from "../utils/seasonalGreeting.js";
import "./NewYearCelebration.css";

const BURSTS = [
  { x: "14%", y: "30%", size: "clamp(102px, 17vw, 245px)", delay: "0.2s", color: "#d6a74f" },
  { x: "86%", y: "24%", size: "clamp(90px, 16vw, 220px)", delay: "0.9s", color: "#c88851" },
  { x: "82%", y: "72%", size: "clamp(72px, 12vw, 180px)", delay: "2.2s", color: "#bd995a" },
  { x: "10%", y: "73%", size: "clamp(70px, 11vw, 150px)", delay: "2.8s", color: "#9bbaa9" },
];

const CONFETTI = Array.from({ length: 32 }, (_, index) => {
  const right = index % 2 === 1;
  const progress = ((index * 17 + 13) % 100) / 100;
  const x = right ? 76 + progress * 23 : 1 + progress * 23;
  return {
    x: `${x}%`,
    color: ["#d8a54b", "#f0c978", "#af8764", "#8fb8ab", "#dce5de"][index % 5],
    size: `${3 + (index % 4)}px`,
    delay: `${(index % 8) * 0.19 + 0.2}s`,
    duration: `${3.9 + (index % 5) * 0.43}s`,
    drift: `${(right ? -1 : 1) * (28 + index % 6 * 11)}px`,
    angle: `${(index * 67) % 360}deg`,
  };
});

export function useNewYearCelebration() {
  const [active, setActive] = useState(() => isNewYearCelebrationDay());
  useEffect(() => {
    const refresh = () => setActive(isNewYearCelebrationDay());
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return active;
}

export function NewYearEffects() {
  return (
    <div className="zen-new-year-effects" aria-hidden="true">
      {BURSTS.map((burst, index) => (
        <div key={index} className="zen-new-year-firework" style={{
          "--burst-x": burst.x, "--burst-y": burst.y, "--burst-size": burst.size,
          "--burst-delay": burst.delay, "--burst-color": burst.color,
        }}>
          {Array.from({length: 18}, (_, ray) => (
            <i key={ray} style={{ "--ray-angle": `${ray * 20}deg`, "--ray-length": `${30 + (ray % 3) * 10}%` }} />
          ))}
          <span className="zen-new-year-firework-core" />
        </div>
      ))}
      {CONFETTI.map((piece, index) => (
        <span key={index} className={`zen-new-year-confetti ${index % 3 === 0 ? "is-spark" : ""}`} style={{
          "--piece-x": piece.x, "--piece-color": piece.color, "--piece-size": piece.size,
          "--piece-delay": piece.delay, "--piece-duration": piece.duration,
          "--piece-drift": piece.drift, "--piece-angle": piece.angle,
        }} />
      ))}
      <span className="zen-new-year-side-star is-left">✧</span>
      <span className="zen-new-year-side-star is-right">✧</span>
    </div>
  );
}

export function NewYearGreeting() {
  return (
    <div className="zen-new-year-greeting" role="img" aria-label="Happy New Year 2027 from Zenoxi">
      <div className="zen-new-year-greeting-line">
        <span className="zen-new-year-rule" aria-hidden="true" />
        <span>Happy New Year</span>
        <span className="zen-new-year-rule" aria-hidden="true" />
      </div>
      <div className="zen-new-year-number" aria-hidden="true">
        <span className="zen-new-year-star">✦</span>
        <span className="zen-new-year-digits">2027</span>
        <span className="zen-new-year-star">✦</span>
      </div>
      <span className="zen-new-year-message">Here’s to your next big step.</span>
    </div>
  );
}
