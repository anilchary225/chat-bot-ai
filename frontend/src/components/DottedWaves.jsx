import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

function hexToRgb(hex) {
  const clean = (hex || "#5227FF").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [82, 39, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

// Smooth 2D value noise for organic rolling swells
function hash2(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/**
 * Dotted Waves background inspired by React Bits Pro (`dotted-waves-tw`):
 * Grid of luminous dots rising and falling in rolling organic wave swells,
 * shrinking and dimming in troughs while blending between back and front colors,
 * with interactive pointer wake ripples and click splashes.
 */
export default function DottedWaves({
  colors = ["#5227FF", "#B19EEF"],
  backgroundColor = "#0a0a0a",
  spacing = 20,
  size = 4,
  jump = 3,
  speed = 0.25,
  frequency = 0.08,
  turbulence = 0.25,
  drift = 0.06,
  shrink = 1,
  depth = 0.5,
  opacity = 1,
  interactive = true,
  wake = 1,
  splash = 1,
  rippleSpeed = 10,
  paused = false,
  className = "",
  style,
}) {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const backRgb = hexToRgb(colors[0] || "#5227FF");
    const frontRgb = hexToRgb(colors[1] || "#B19EEF");

    let width = 0;
    let height = 0;
    let rafId = 0;
    const startTime = performance.now();

    const ripples = [];
    const pointer = { x: -9999, y: -9999, active: false, lastX: -9999, lastY: -9999, lastWake: 0 };

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect() || canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const addRipple = (x, y, strength, maxAge = 2400) => {
      ripples.push({ x, y, birth: performance.now(), strength, maxAge });
      if (ripples.length > 10) ripples.shift();
    };

    const onPointerMove = (e) => {
      if (!interactive || reduce || wake <= 0) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        pointer.active = false;
        return;
      }
      pointer.active = true;
      const now = performance.now();
      const dist = Math.hypot(x - pointer.lastX, y - pointer.lastY);
      if (dist > 14 && now - pointer.lastWake > 45) {
        addRipple(x, y, Math.min(1.25, (dist / 42) * 0.55 * wake), 1400);
        pointer.lastX = x;
        pointer.lastY = y;
        pointer.lastWake = now;
      }
      pointer.x = x;
      pointer.y = y;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onClick = (e) => {
      if (!interactive || reduce || splash <= 0) return;
      if (e.target && e.target.closest("a, button")) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      addRipple(x, y, 1.25 * splash, 2400);
    };

    resize();
    const ro = new ResizeObserver(resize);
    const parent = canvas.parentElement;
    const host = parent?.parentElement || parent;
    if (parent) {
      ro.observe(parent);
    }
    if (host && interactive) {
      host.addEventListener("pointermove", onPointerMove, { passive: true });
      host.addEventListener("pointerleave", onPointerLeave);
      host.addEventListener("click", onClick);
    }

    const drawFrame = (now) => {
      const elapsed = reduce || paused ? 0 : (now - startTime) / 1000;
      const phaseBase = elapsed * speed * Math.PI * 2;
      const driftX = elapsed * drift * 12;

      ctx.clearRect(0, 0, width, height);

      // Prune expired ripples
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        if (now - ripples[i].birth > ripples[i].maxAge) ripples.splice(i, 1);
      }

      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 4;
      const offsetX = (width - (cols - 1) * spacing) * 0.5;
      const offsetY = (height - (rows - 1) * spacing) * 0.5;

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const baseX = offsetX + c * spacing;
          const baseY = offsetY + r * spacing;

          const nx = c * frequency + driftX;
          const ny = r * frequency;
          const n1 = noise2D(nx, ny);
          const n2 = turbulence > 0 ? noise2D(nx * 2.2 + 13.7, ny * 2.2 - 7.3) * turbulence : 0;
          const wavePhase = (n1 + n2 * 0.45) * Math.PI * 4 - phaseBase;

          let s = Math.sin(wavePhase); // -1..1

          // Direct cursor swell/lift around pointer
          if (pointer.active && wake > 0) {
            const pDist = Math.hypot(baseX - pointer.x, baseY - pointer.y);
            if (pDist < 130) {
              const pFactor = 1 - pDist / 130;
              s += Math.sin(pFactor * Math.PI * 0.5) * 0.65 * wake;
            }
          }

          // Add interactive wake & click splashes
          for (let k = 0; k < ripples.length; k += 1) {
            const rp = ripples[k];
            const ageSec = (now - rp.birth) / 1000;
            const dRows = Math.hypot(baseX - rp.x, baseY - rp.y) / spacing;
            const front = ageSec * rippleSpeed;
            const distFromFront = dRows - front;
            if (Math.abs(distFromFront) < 4.5) {
              const env = Math.exp(-Math.abs(distFromFront) * 0.7) * (1 - (now - rp.birth) / rp.maxAge);
              s += Math.cos(distFromFront * 1.4) * env * rp.strength;
            }
          }

          s = Math.max(-1, Math.min(1, s));
          const t = (s + 1) * 0.5; // 0 (trough) .. 1 (crest)

          const yPos = baseY - s * jump * spacing * 0.5;
          if (yPos < -size * 2 || yPos > height + size * 2) continue;

          const dotR = size * (1 - shrink + shrink * t);
          if (dotR <= 0.15) continue;

          const alpha = opacity * (1 - depth * (1 - t));
          if (alpha <= 0.01) continue;

          const rgb = mixRgb(backRgb, frontRgb, t);
          ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(baseX, yPos, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!paused && !reduce) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      if (host && interactive) {
        host.removeEventListener("pointermove", onPointerMove);
        host.removeEventListener("pointerleave", onPointerLeave);
        host.removeEventListener("click", onClick);
      }
    };
  }, [
    colors,
    spacing,
    size,
    jump,
    speed,
    frequency,
    turbulence,
    drift,
    shrink,
    depth,
    opacity,
    interactive,
    wake,
    splash,
    rippleSpeed,
    paused,
    reduce,
  ]);

  return (
    <div
      className={className}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor,
        pointerEvents: "none",
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
        }}
      />
    </div>
  );
}
