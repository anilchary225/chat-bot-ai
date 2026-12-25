import { useEffect, useState } from "react";
import { TreePine } from "lucide-react";
import { isChristmasGreetingDay, isYearEndSnowDay } from "../utils/seasonalGreeting.js";

function useSeasonalDate(predicate) {
  const [visible, setVisible] = useState(() => predicate());
  useEffect(() => {
    const update = () => setVisible(predicate());
    update();
    const timer = window.setInterval(update, 30_000);
    window.addEventListener("focus", update);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", update); };
  }, [predicate]);
  return visible;
}

export default function ChristmasGreeting() {
  if (!useSeasonalDate(isChristmasGreetingDay)) return null;
  return <aside className="christmas-greeting" aria-label="Christmas greeting">
    <span className="christmas-greeting-icon" aria-hidden="true"><TreePine size={19} strokeWidth={1.9} /></span>
    <span><strong>Merry Christmas from Zenoxi!</strong><small>Wishing you a joyful day and a bright future.</small></span>
  </aside>;
}

export function ChristmasSnow() {
  if (!useSeasonalDate(isYearEndSnowDay)) return null;
  // Decorative CSS-only snow: a small, deterministic number of flakes.
  return <div className="christmas-snow" aria-hidden="true">
    {Array.from({length: 16}, (_, i) => <span key={i} style={{
      "--flake-left": `${(i * 37 + 7) % 100}%`,
      "--flake-size": `${3 + i % 4}px`,
      "--flake-delay": `-${(i * 3.7) % 16}s`,
      "--flake-duration": `${12 + i % 7}s`,
      "--flake-drift": `${i % 2 === 0 ? 24 : -24}px`,
    }} />)}
  </div>;
}
