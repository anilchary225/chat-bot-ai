import { useEffect, useRef, useState } from "react";
import { TreePine, Play, Pause } from "lucide-react";
import useAccumulatingSnow from "../hooks/useAccumulatingSnow.js";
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

export default function ChristmasGreeting({ listen = false }) {
  const [unavailable, setUnavailable] = useState(false);
  const [playing, setPlaying] = useState(false);
  const player = useRef(null);
  const visible = useSeasonalDate(isChristmasGreetingDay);
  useEffect(() => {
    if (!visible) {
      player.current?.pause();
      setPlaying(false);
    }
    return () => player.current?.pause();
  }, [visible]);

  async function toggleMusic() {
    setUnavailable(false);
    if (!player.current) {
      const audio = new Audio("/zenoxi-jingle-bells.mp3");
      audio.loop = true;
      audio.preload = "none";
      audio.volume = .65;
      audio.addEventListener("pause", () => setPlaying(false));
      audio.addEventListener("error", () => { setUnavailable(true); setPlaying(false); });
      player.current = audio;
    }
    if (!player.current.paused) {
      player.current.pause();
      setPlaying(false);
      return;
    }
    try {
      await player.current.play();
      setPlaying(true);
      window.dispatchEvent(new Event("zenoxi:christmas-greeting"));
    } catch {
      setUnavailable(true);
      setPlaying(false);
    }
  }

  if (!visible) return null;
  return <aside className={`christmas-greeting${listen ? " christmas-greeting--listen" : ""}`} aria-label="Christmas greeting">
    <span className="christmas-greeting-icon" aria-hidden="true"><TreePine size={19} strokeWidth={1.9} /></span>
    <span className="christmas-greeting-copy"><strong>Merry Christmas from Zenoxi!</strong><small>Wishing you a joyful day and a bright future.</small></span>
    {listen && <button type="button" className="christmas-play-button" aria-label={playing ? "Pause music" : "Play music"} onClick={toggleMusic}>
      {playing ? <Pause size={18} fill="currentColor" aria-hidden="true" /> : <Play size={18} fill="currentColor" aria-hidden="true" />}
      <span className="christmas-play-label">{playing ? "Pause music" : "Play music"}</span>
    </button>}
    {unavailable && <small className="christmas-play-status" role="status">Music could not play. Tap to try again.</small>}
  </aside>;
}

export function ChristmasSnow() {
  const visible = useSeasonalDate(isYearEndSnowDay);
  const overlay = useRef(null);
  useAccumulatingSnow(overlay, visible);
  if (!visible) return null;
  return <div ref={overlay} className="christmas-snow" aria-hidden="true">
    {Array.from({length: 24}, (_, i) => <span className="christmas-snowflake" key={i} style={{
      "--flake-left": `${(i * 37 + 7) % 100}%`,
      "--flake-size": `${3 + i % 4}px`,
      "--flake-delay": `-${(i * 3.7) % 16}s`,
      "--flake-duration": `${12 + i % 7}s`,
      "--flake-drift": `${i % 2 === 0 ? 24 : -24}px`,
    }} />)}
    <div className="christmas-snow-ground">
      <i className="christmas-snow-pile pile-left" />
      <i className="christmas-snow-pile pile-center" />
      <i className="christmas-snow-pile pile-right" />
      {["left", "center", "right"].map(position => <div key={position} className={`christmas-snowman snowman-${position}`}>
        <i className="snowman-body" />
        <i className="snowman-middle" />
        <i className="snowman-head" />
        <i className="snowman-hat" />
      </div>)}
    </div>
  </div>;
}
