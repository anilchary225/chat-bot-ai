import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Lightweight Canvas 2D adaptation of React Bits Pro `rising-lines-tw`:
 * A glowing bottom horizon line that expands outward on mount while crisp
 * vertical light beams and fine sparks rise smoothly upward.
 */
export default function RisingLines({
  tailColor = "#ff6a2b",
  headColor = "#fff1d6",
  midColor = "#ffb627",
  density = 24,
  speed = 0.65,
  className = "",
}) {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let raf = 0;
    const start = performance.now();

    const beams = Array.from({ length: density }, (_, i) => ({
      xNorm: (i + 0.2 + Math.random() * 0.6) / density,
      yOffset: Math.random(),
      len: 16 + Math.random() * 28,
      vel: (0.28 + Math.random() * 0.45) * speed,
      alpha: 0.35 + Math.random() * 0.5,
      depth: 0.5 + Math.random() * 0.5,
    }));

    const sparks = Array.from({ length: Math.round(density * 0.8) }, () => ({
      xNorm: Math.random(),
      yOffset: Math.random(),
      vel: (0.22 + Math.random() * 0.4) * speed,
      size: 1 + Math.random() * 1.3,
      alpha: 0.3 + Math.random() * 0.55,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const draw = (now) => {
      const elapsed = (now - start) * 0.001;
      const intro = reduce ? 1 : Math.min(1, elapsed / 0.45);
      const introEase = 1 - Math.pow(1 - intro, 3);

      ctx.clearRect(0, 0, width, height);

      // Glowing bottom horizon expanding from center
      const halfSpan = (width * 0.5) * introEase;
      const cx = width * 0.5;
      const horizonY = height - 1;

      const haze = ctx.createLinearGradient(0, height, 0, Math.max(0, height - 38));
      haze.addColorStop(0, "rgba(255, 106, 43, 0.22)");
      haze.addColorStop(0.5, "rgba(255, 182, 39, 0.06)");
      haze.addColorStop(1, "rgba(255, 106, 43, 0)");
      ctx.fillStyle = haze;
      ctx.fillRect(cx - halfSpan, Math.max(0, height - 38), halfSpan * 2, 38);

      const lineGrad = ctx.createLinearGradient(cx - halfSpan, 0, cx + halfSpan, 0);
      lineGrad.addColorStop(0, "rgba(255, 106, 43, 0)");
      lineGrad.addColorStop(0.25, tailColor);
      lineGrad.addColorStop(0.5, headColor);
      lineGrad.addColorStop(0.75, tailColor);
      lineGrad.addColorStop(1, "rgba(255, 106, 43, 0)");
      ctx.fillStyle = lineGrad;
      ctx.fillRect(cx - halfSpan, horizonY - 1, halfSpan * 2, 2);

      // Rising vertical beams
      beams.forEach((b) => {
        const x = b.xNorm * width;
        if (Math.abs(x - cx) > halfSpan) return;

        const prog = reduce ? b.yOffset : (b.yOffset + elapsed * b.vel) % 1;
        const headY = height - prog * (height + b.len);
        const tailY = Math.min(height, headY + b.len * b.depth);
        if (tailY <= 0 || headY >= height) return;

        const g = ctx.createLinearGradient(0, headY, 0, tailY);
        g.addColorStop(0, headColor);
        g.addColorStop(0.35, midColor);
        g.addColorStop(1, "rgba(255, 106, 43, 0)");

        ctx.save();
        ctx.globalAlpha = b.alpha * b.depth * introEase * (1 - prog * 0.65);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, headY);
        ctx.lineTo(x, tailY);
        ctx.stroke();

        ctx.fillStyle = headColor;
        ctx.fillRect(x - 0.75, headY - 0.75, 1.5, 1.5);
        ctx.restore();
      });

      // Fine rising sparks
      sparks.forEach((s) => {
        const x = s.xNorm * width;
        if (Math.abs(x - cx) > halfSpan) return;
        const prog = reduce ? s.yOffset : (s.yOffset + elapsed * s.vel) % 1;
        const y = height - prog * height;
        ctx.save();
        ctx.globalAlpha = s.alpha * introEase * (1 - prog * 0.8);
        ctx.fillStyle = headColor;
        ctx.beginPath();
        ctx.arc(x, y, s.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      if (!reduce) {
        raf = window.requestAnimationFrame(draw);
      }
    };

    raf = window.requestAnimationFrame(draw);

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [tailColor, headColor, midColor, density, speed, reduce]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: "100%", height: "100%", display: "block" }}
      aria-hidden="true"
    />
  );
}
