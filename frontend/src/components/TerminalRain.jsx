import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

const GLYPH_POOL =
  "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ABCDEF";

function pickGlyph() {
  return GLYPH_POOL[(Math.random() * GLYPH_POOL.length) | 0];
}

function hexToRgb(hex) {
  const clean = (hex || "#9D7BFF").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [157, 123, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Terminal Rain background (inspired by React Bits Pro terminal-rain-tw):
 * Two-layer parallax streams of glowing Katakana + hex glyphs falling in columns,
 * with bright leading head glyphs, soft optical bloom, pointer bullet-time, and click bursts.
 */
export default function TerminalRain({
  colors = ["#9D7BFF", "#FFD6F5"],
  glyphSize = 18,
  density = 0.45,
  speed = 1.0,
  variance = 0.5,
  trail = 16,
  shuffle = 0.35,
  glow = 0.22,
  slowRadius = 170,
  slowStrength = 0.6,
  backgroundColor = "#0A0A0A",
  className = "",
}) {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });
  const burstRef = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const trailRgb = hexToRgb(colors[0] || "#9D7BFF");
    const headRgb = hexToRgb(colors[1] || "#FFD6F5");

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastTime = performance.now();
    let layers = [];

    const buildLayer = (isBackground) => {
      const size = isBackground ? Math.max(10, Math.round(glyphSize * 0.62)) : glyphSize;
      const colStep = size * 1.15;
      const colsCount = Math.max(1, Math.ceil(width / colStep));
      const layerDensity = isBackground ? density * 0.72 : density;
      const layerSpeed = isBackground ? speed * 0.52 : speed;
      const layerTrail = isBackground ? Math.max(8, Math.round(trail * 0.75)) : trail;
      const baseAlpha = isBackground ? 0.34 : 0.96;

      const columns = [];
      for (let c = 0; c < colsCount; c += 1) {
        const active = Math.random() < layerDensity;
        const rowsCount = Math.ceil(height / size) + layerTrail + 4;
        const glyphs = Array.from({ length: rowsCount }, pickGlyph);
        columns.push({
          x: c * colStep + colStep * 0.5,
          y: active ? Math.random() * (height + layerTrail * size) - layerTrail * size : -9999,
          active,
          speedMult: 1 - variance * 0.45 + Math.random() * variance,
          size,
          trail: layerTrail,
          baseAlpha,
          isBackground,
          layerSpeed,
          glyphs,
          cooldown: active ? 0 : Math.random() * 4.5,
        });
      }
      return columns;
    };

    const initLayers = () => {
      layers = [buildLayer(true), buildLayer(false)];
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initLayers();
    };

    resize();

    const drawFrame = (dt) => {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      const ptr = pointerRef.current;

      // Spawn any queued click-burst streams
      if (burstRef.current.length > 0 && layers[1]?.length) {
        const fg = layers[1];
        for (const b of burstRef.current) {
          for (let i = 0; i < fg.length; i += 1) {
            const col = fg[i];
            const dist = Math.abs(col.x - b.x);
            if (dist < 110 && Math.random() < 0.55) {
              col.active = true;
              col.y = Math.max(0, b.y - dist * 0.35);
              col.speedMult = 1.15 + Math.random() * 0.45;
            }
          }
        }
        burstRef.current.length = 0;
      }

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (const columns of layers) {
        if (!columns.length) continue;
        const size = columns[0].size;
        ctx.font = `500 ${size}px "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;

        for (let i = 0; i < columns.length; i += 1) {
          const col = columns[i];
          if (!col.active) {
            col.cooldown -= dt;
            if (col.cooldown <= 0) {
              col.active = true;
              col.y = -Math.random() * size * 4;
              col.speedMult = 1 - variance * 0.45 + Math.random() * variance;
            }
            continue;
          }

          // Bullet-time slowdown near pointer
          let pointerFactor = 1;
          if (ptr.active && slowRadius > 0) {
            const dx = col.x - ptr.x;
            const dy = col.y - ptr.y;
            const dist = Math.hypot(dx, dy);
            if (dist < slowRadius) {
              const t = 1 - dist / slowRadius;
              pointerFactor = 1 - slowStrength * t * t;
            }
          }

          col.y += dt * col.layerSpeed * col.speedMult * pointerFactor * size * 5.2;

          const headRow = Math.floor(col.y / size);
          const totalRows = col.glyphs.length;

          // Mutate a few glyphs in place
          if (!reduce && Math.random() < shuffle * dt * 8) {
            const idx = ((headRow - ((Math.random() * col.trail) | 0)) % totalRows + totalRows) % totalRows;
            col.glyphs[idx] = pickGlyph();
          }

          for (let step = 0; step < col.trail; step += 1) {
            const row = headRow - step;
            const gy = row * size + size * 0.5;
            if (gy < -size || gy > height + size) continue;

            const glyphIdx = ((row % totalRows) + totalRows) % totalRows;
            const ch = col.glyphs[glyphIdx];
            const fade = Math.pow(1 - step / col.trail, 1.55);

            if (step === 0) {
              const alpha = Math.min(1, col.baseAlpha * (col.isBackground ? 0.85 : 1));
              if (!col.isBackground && glow > 0) {
                ctx.shadowColor = `rgba(${headRgb[0]}, ${headRgb[1]}, ${headRgb[2]}, ${Math.min(0.9, glow * 3.2)})`;
                ctx.shadowBlur = 12 * (0.6 + glow * 2);
              } else {
                ctx.shadowBlur = 0;
              }
              ctx.fillStyle = `rgba(${headRgb[0]}, ${headRgb[1]}, ${headRgb[2]}, ${alpha.toFixed(3)})`;
            } else {
              const alpha = fade * col.baseAlpha * (step <= 2 ? 0.92 : 0.76);
              if (alpha < 0.015) continue;
              if (!col.isBackground && step <= 3 && glow > 0) {
                ctx.shadowColor = `rgba(${trailRgb[0]}, ${trailRgb[1]}, ${trailRgb[2]}, ${(glow * 1.8 * fade).toFixed(3)})`;
                ctx.shadowBlur = 8;
              } else {
                ctx.shadowBlur = 0;
              }
              ctx.fillStyle = `rgba(${trailRgb[0]}, ${trailRgb[1]}, ${trailRgb[2]}, ${alpha.toFixed(3)})`;
            }

            ctx.fillText(ch, col.x, gy);
          }
          ctx.shadowBlur = 0;

          if ((headRow - col.trail) * size > height) {
            col.active = Math.random() < (col.isBackground ? density * 0.72 : density);
            col.y = -Math.random() * size * 6;
            col.cooldown = 0.6 + Math.random() * 3.2;
          }
        }
      }
    };

    if (reduce) {
      // Advance a few virtual frames so streams are distributed across the canvas, then stop
      for (let i = 0; i < 6; i += 1) drawFrame(0.35);
    } else {
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        drawFrame(dt);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    const parent = canvas.parentElement;
    const onMove = (e) => {
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      pointerRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        active: true,
      };
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };
    const onClick = (e) => {
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      burstRef.current.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    };

    window.addEventListener("resize", resize);
    parent?.addEventListener("pointermove", onMove, { passive: true });
    parent?.addEventListener("pointerleave", onLeave);
    parent?.addEventListener("click", onClick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      parent?.removeEventListener("pointermove", onMove);
      parent?.removeEventListener("pointerleave", onLeave);
      parent?.removeEventListener("click", onClick);
    };
  }, [
    colors,
    glyphSize,
    density,
    speed,
    variance,
    trail,
    shuffle,
    glow,
    slowRadius,
    slowStrength,
    backgroundColor,
    reduce,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        display: "block",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    />
  );
}
