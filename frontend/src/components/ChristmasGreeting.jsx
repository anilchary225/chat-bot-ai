import { useEffect, useState } from "react";
import { TreePine, Volume2 } from "lucide-react";
import { isChristmasGreetingDay, isYearEndSnowDay, playChristmasGreeting } from "../utils/seasonalGreeting.js";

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

export default function ChristmasGreeting({ listen = false }) {
  const [unavailable, setUnavailable] = useState(false);
  if (!useSeasonalDate(isChristmasGreetingDay)) return null;
  return <aside className={`christmas-greeting${listen ? " christmas-greeting--listen" : ""}`} aria-label="Christmas greeting">
    <span className="christmas-greeting-icon" aria-hidden="true"><TreePine size={19} strokeWidth={1.9} /></span>
    <span className="christmas-greeting-copy"><strong>Merry Christmas from Zenoxi!</strong><small>Wishing you a joyful day and a bright future.</small></span>
    {listen && <button type="button" className="christmas-play-button" onClick={() => {
      window.dispatchEvent(new Event("zenoxi:christmas-greeting"));
      setUnavailable(!playChristmasGreeting());
    }}><Volume2 size={17} aria-hidden="true" /> Play greeting</button>}
    {unavailable && <small className="christmas-play-status" role="status">Voice playback is not available in this browser.</small>}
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
