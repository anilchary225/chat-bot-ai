import { useEffect, useMemo, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import Orb from "./Orb";

/**
 * Minimal Dot-Matrix 404 Page inspired by Framer's "404 Page not found" component.
 * Renders an interactive canvas dot-matrix grid that transitions from "OOPS" -> "404"
 * with vertical charcoal-to-silver gradient, subtle ambient shimmer, blurred accent
 * particles, bottom white fade, and gentle cursor-parting hover physics.
 */

// 13-row dot-matrix glyphs matching the geometric proportions of the Framer component
const GLYPH_4 = [
  ".......###.",
  "......####.",
  ".....##.##.",
  "....##..##.",
  "...##...##.",
  "..##....##.",
  ".##.....##.",
  "##......##.",
  "###########",
  "###########",
  "........##.",
  "........##.",
  "........##.",
];

const GLYPH_0 = [
  "..#####..",
  ".#######.",
  "###...###",
  "##.....##",
  "##.....##",
  "##.....##",
  "##.....##",
  "##.....##",
  "##.....##",
  "##.....##",
  "###...###",
  ".#######.",
  "..#####..",
];

const GLYPH_O = GLYPH_0;

const GLYPH_P = [
  "######...",
  "#######..",
  "##...###.",
  "##....##.",
  "##....##.",
  "##...###.",
  "#######..",
  "######...",
  "##.......",
  "##.......",
  "##.......",
  "##.......",
  "##.......",
];

const GLYPH_S = [
  "..######.",
  ".#######.",
  "###...##.",
  "##.......",
  "###......",
  ".######..",
  "..######.",
  "......###",
  ".......##",
  "##....###",
  ".#######.",
  "..#####..",
  ".........",
];

function buildWordMask(glyphs, totalCols, totalRows, gap = 2) {
  const wordWidth = glyphs.reduce((acc, g) => acc + g[0].length, 0) + gap * (glyphs.length - 1);
  const startCol = Math.floor((totalCols - wordWidth) / 2);
  const mask = Array.from({ length: totalRows }, () => Array(totalCols).fill(false));
  let colCursor = startCol;
  for (const glyph of glyphs) {
    const w = glyph[0].length;
    for (let r = 0; r < Math.min(totalRows, glyph.length); r += 1) {
      for (let c = 0; c < w; c += 1) {
        const targetCol = colCursor + c;
        if (targetCol >= 0 && targetCol < totalCols && glyph[r][c] === "#") {
          mask[r][targetCol] = true;
        }
      }
    }
    colCursor += w + gap;
  }
  return mask;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function rowInkColor(row, totalRows, intensity) {
  // Vertical gradient from dark charcoal (#2B2B2B) -> mid gray (#888888) -> pale silver (#D6D6D6)
  const v = totalRows > 1 ? row / (totalRows - 1) : 0;
  const targetGray = v < 0.5 ? lerp(43, 136, v * 2) : lerp(136, 214, (v - 0.5) * 2);
  const baseGray = 241; // #F1F1F1 ambient dot color
  const g = Math.round(lerp(baseGray, targetGray, intensity));
  return `rgb(${g}, ${g}, ${g})`;
}

export default function NotFound404({ onGoHome, homeLabel = "Back to home" }) {
  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });

  // Deterministic scattered blurred particles like the Framer overlay layer
  const particles = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const seed1 = ((i * 73 + 19) % 97) / 97;
        const seed2 = ((i * 41 + 53) % 89) / 89;
        const seed3 = ((i * 29 + 11) % 61) / 61;
        return {
          id: i,
          left: `${(6 + seed1 * 88).toFixed(2)}%`,
          top: `${(8 + seed2 * 84).toFixed(2)}%`,
          size: 4 + (seed3 * 2.2),
          color: i % 3 === 0 ? "#999999" : i % 3 === 1 ? "#CCCCCC" : "#B8B8B8",
          opacity: 0.25 + seed3 * 0.35,
        };
      }),
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const rows = 13;
    const cols = 41;
    const maskOops = buildWordMask([GLYPH_O, GLYPH_O, GLYPH_P, GLYPH_S], cols, rows, 1);
    const mask404 = buildWordMask([GLYPH_4, GLYPH_0, GLYPH_4], cols, rows, 2);

    // Per-dot state for smooth OOPS -> 404 transition, shimmer, and cursor parting
    const dots = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        dots.push({
          r,
          c,
          oops: maskOops[r][c],
          four04: mask404[r][c],
          val: reducedMotion ? (mask404[r][c] ? 1 : 0) : (maskOops[r][c] ? 1 : 0),
          dx: 0,
          dy: 0,
          phase: ((r * 17 + c * 31) % 100) / 100 * Math.PI * 2,
          wake: ((r * 13 + c * 7) % 59) === 0 ? 1 : 0,
        });
      }
    }

    let rafId = 0;
    const startTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      const cssW = parent ? parent.clientWidth : 540;
      const cssH = parent ? parent.clientHeight : 250;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = (now) => {
      const elapsed = now - startTime;
      const cssW = canvas.clientWidth || 540;
      const cssH = canvas.clientHeight || 250;

      ctx.clearRect(0, 0, cssW, cssH);

      const padX = 8;
      const padY = 8;
      const cellW = (cssW - padX * 2) / cols;
      const cellH = (cssH - padY * 2) / rows;
      const radius = Math.max(2.1, Math.min(cellW, cellH) * 0.34);

      const p = pointerRef.current;

      for (let i = 0; i < dots.length; i += 1) {
        const d = dots[i];
        let target = d.four04 ? 1 : 0;

        if (!reducedMotion) {
          // 0..950ms: show OOPS; 950..1550ms: dissolve letter-by-letter; 1550ms+: reveal 404
          if (elapsed < 950) {
            target = d.oops ? 1 : 0;
          } else if (elapsed < 1550) {
            const colThreshold = ((elapsed - 950) / 600) * cols;
            target = d.oops && d.c > colThreshold ? 1 : 0;
          } else {
            const colThreshold = ((elapsed - 1550) / 650) * cols;
            target = d.four04 && d.c <= colThreshold ? 1 : 0;
          }
        }

        d.val = lerp(d.val, target, reducedMotion ? 1 : 0.14);

        const baseX = padX + (d.c + 0.5) * cellW;
        const baseY = padY + (d.r + 0.5) * cellH;

        let targetDx = 0;
        let targetDy = 0;
        if (p.active && !reducedMotion) {
          const vx = baseX - p.x;
          const vy = baseY - p.y;
          const dist = Math.hypot(vx, vy);
          const influence = 68;
          if (dist > 0.01 && dist < influence) {
            const force = Math.pow(1 - dist / influence, 1.8) * 14;
            targetDx = (vx / dist) * force;
            targetDy = (vy / dist) * force;
          }
        }

        d.dx = lerp(d.dx, targetDx, 0.18);
        d.dy = lerp(d.dy, targetDy, 0.18);

        // Ambient waking & shimmer on background dots
        let shimmerBoost = 0;
        if (!reducedMotion && d.val < 0.1) {
          const wave = Math.sin(elapsed * 0.0022 + d.phase);
          if (d.wake && wave > 0.55) {
            shimmerBoost = (wave - 0.55) * 0.65;
          }
        }

        const intensity = Math.min(1, Math.max(0, d.val + shimmerBoost));
        ctx.fillStyle = rowInkColor(d.r, rows, intensity);
        ctx.beginPath();
        ctx.arc(baseX + d.dx, baseY + d.dy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const handleGoHome = () => {
    if (onGoHome) {
      onGoHome();
      return;
    }
    window.history.pushState(null, "", "/");
    window.location.assign("/");
  };

  return (
    <main
      style={{
        position: "relative",
        minHeight: "100vh",
        width: "100%",
        background: "#ffffff",
        color: "#18181b",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        boxSizing: "border-box",
        overflow: "hidden",
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <div
        style={{
          position: "relative",
          width: "min(540px, 100%)",
          height: "clamp(190px, 32vw, 250px)",
          userSelect: "none",
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, active: true };
        }}
        onPointerLeave={() => {
          pointerRef.current = { x: -9999, y: -9999, active: false };
        }}
      >
        <div aria-hidden="true" style={{ position: "absolute", zIndex: 2, top: 8, right: 8, width: 46, height: 46, pointerEvents: "none" }}>
          <Orb size={46} track={false} />
        </div>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="404 — page not found"
          style={{ width: "100%", height: "100%", display: "block" }}
        />

        {/* Soft blurred ambient dot particles matching Framer's particle overlay */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            overflow: "hidden",
          }}
        >
          {particles.map((pt) => (
            <span
              key={pt.id}
              style={{
                position: "absolute",
                left: pt.left,
                top: pt.top,
                width: pt.size,
                height: pt.size,
                borderRadius: "999px",
                background: pt.color,
                opacity: pt.opacity,
                filter: "blur(1px)",
              }}
            />
          ))}
        </div>

        {/* Bottom white vertical fade overlay */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background: "linear-gradient(180deg, rgba(255,255,255,0) 52%, rgba(255,255,255,0.92) 96%, #ffffff 100%)",
          }}
        />
      </div>

      <div
        style={{
          marginTop: 22,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          textAlign: "center",
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: 14,
            letterSpacing: "-0.01em",
            color: "#71717a",
          }}
        >
          This page could not be found.
        </p>
        <button
          type="button"
          onClick={handleGoHome}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            height: 36,
            padding: "0 16px",
            borderRadius: 999,
            border: "1px solid #e4e4e7",
            background: "#ffffff",
            color: "#18181b",
            fontSize: 13,
            fontWeight: 500,
            cursor: "pointer",
            boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
          }}
        >
          <ArrowLeft size={14} />
          <span>{homeLabel}</span>
        </button>
      </div>
    </main>
  );
}
