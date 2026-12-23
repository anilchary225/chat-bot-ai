import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

function hexToRgb(hex) {
  const clean = (hex || "#FF9FFC").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 159, 252];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Perspective Grid background inspired by React Bits Pro (`perspective-grid-tw`):
 * An endless 3D floor grid scrolling continuously toward a centered horizon
 * vanishing point with smooth distance/edge alpha falloff and optional curve.
 */
export default function PerspectiveGrid({
  width = "100%",
  height = "100%",
  speed = 0.5,
  color = "#FF9FFC",
  gridScale = 1.0,
  lineThickness = 1,
  autoPlay = true,
  opacity = 1.0,
  fadeSmoothness = 1,
  perspective = 0.0,
  gridLength = 10.0,
  curve = 0.0,
  bottomFade = "#0a0a0a",
  className = "",
  children,
}) {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const rgb = hexToRgb(color);
    let cw = 0;
    let ch = 0;
    let rafId = 0;
    const startTime = performance.now();

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect() || canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.max(1, Math.floor(rect.width));
      ch = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const drawFrame = (now) => {
      const elapsed = reduce || !autoPlay ? 0 : (now - startTime) / 1000;
      const scrollOffset = (elapsed * speed * 0.85) % 1;

      ctx.clearRect(0, 0, cw, ch);

      // Perspective camera & horizon geometry
      const perspShift = Math.sin((perspective * Math.PI) / 180) * ch * 0.18;
      const horizonY = ch * 0.56 - perspShift;
      const floorHeight = ch - horizonY;
      const vpX = cw * 0.5;

      const cols = Math.round(14 * gridScale);
      const rows = Math.round(gridLength * 1.4 * gridScale);
      const halfSpan = cw * 1.35;

      const project = (u, depthZ) => {
        // u in [-1, 1] across width, depthZ in [0.06, 1] (1 = near viewer, 0 = horizon)
        const p = Math.pow(depthZ, 1.75);
        const curveLift = curve > 0 ? Math.pow(Math.abs(u), 2.1) * curve * 28 * (1 - p * 0.35) : 0;
        const x = vpX + u * halfSpan * p;
        const y = horizonY + floorHeight * p - curveLift;
        return { x, y, p };
      };

      ctx.lineWidth = Math.max(0.5, lineThickness);

      // 1. Longitudinal converging lines
      for (let i = -cols; i <= cols; i += 1) {
        const u = i / cols;
        const edgeFade = Math.max(0, 1 - Math.pow(Math.abs(u), 1.45 / Math.max(0.25, fadeSmoothness)));
        if (edgeFade <= 0.01) continue;

        const near = project(u, 1.0);
        const far = project(u, 0.05);

        const grad = ctx.createLinearGradient(far.x, far.y, near.x, near.y);
        grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
        grad.addColorStop(0.22, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(0.35 * opacity * edgeFade).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(0.92 * opacity * edgeFade).toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.beginPath();
        const steps = curve > 0 ? 18 : 1;
        for (let s = 0; s <= steps; s += 1) {
          const z = 0.05 + (s / steps) * 0.95;
          const pt = project(u, z);
          if (s === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      // 2. Transverse horizontal lines scrolling endlessly toward the horizon
      for (let r = 0; r < rows; r += 1) {
        // Move from near (1) toward horizon (0)
        const rawT = ((r - scrollOffset) % rows + rows) % rows;
        const depthZ = 0.05 + (rawT / rows) * 0.95;
        const distFade = Math.pow((depthZ - 0.05) / 0.95, 1.35 / Math.max(0.25, fadeSmoothness));
        const alpha = distFade * opacity * 0.88;
        if (alpha <= 0.01) continue;

        const left = project(-1, depthZ);
        const mid = project(0, depthZ);
        const right = project(1, depthZ);

        const hGrad = ctx.createLinearGradient(left.x, left.y, right.x, right.y);
        hGrad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
        hGrad.addColorStop(0.22, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.72).toFixed(3)})`);
        hGrad.addColorStop(0.5, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`);
        hGrad.addColorStop(0.78, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.72).toFixed(3)})`);
        hGrad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);

        ctx.strokeStyle = hGrad;
        ctx.beginPath();
        if (curve > 0) {
          const segs = 24;
          for (let s = 0; s <= segs; s += 1) {
            const u = -1 + (s / segs) * 2;
            const pt = project(u, depthZ);
            if (s === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
        } else {
          ctx.moveTo(left.x, mid.y);
          ctx.lineTo(right.x, mid.y);
        }
        ctx.stroke();
      }

      if (autoPlay && !reduce) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [
    speed,
    color,
    gridScale,
    lineThickness,
    autoPlay,
    opacity,
    fadeSmoothness,
    perspective,
    gridLength,
    curve,
    reduce,
  ]);

  return (
    <div
      className={`pg-root ${className}`}
      style={{
        position: "relative",
        overflow: "hidden",
        width,
        height,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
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
      {bottomFade && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: "30%",
            pointerEvents: "none",
            background: `linear-gradient(to top, ${bottomFade}, transparent)`,
          }}
        />
      )}
      {children}
    </div>
  );
}
