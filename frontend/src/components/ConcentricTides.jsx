import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Concentric Tides background matching the horizontal pinched hourglass fan:
 * deep dark canvas with fine violet-white curves converging at a glowing horizontal waist.
 * Hover accelerates sweep & waist glow; click/tap triggers a surge pulse.
 */
export default function ConcentricTides({
  linePairs = 22,
  arcColor = "#a855f7",
  brightColor = "#e9d5ff",
  className = "",
}) {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();
  const stateRef = useRef({
    hovered: false,
    surge: 0,
    pointerX: 0.5,
    pointerY: 0.5,
    phase: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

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
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const draw = () => {
      const s = stateRef.current;
      const speedMult = (s.hovered ? 1.9 : 1) + s.surge * 2.8;
      if (!reduce) {
        s.phase += 0.012 * speedMult;
        s.surge *= 0.935;
        if (s.surge < 0.004) s.surge = 0;
      }

      ctx.clearRect(0, 0, width, height);

      const cx = width * (0.5 + (s.pointerX - 0.5) * 0.04);
      const cy = height * (0.53 + (s.pointerY - 0.5) * 0.04);
      const halfW = Math.max(1, width * 0.5);
      const steps = 64;

      // Soft ambient waist bloom (pinched horizontal glow)
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const bloomW = width * (0.28 + s.surge * 0.12);
      const bloomGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, bloomW);
      bloomGrad.addColorStop(0, `rgba(243, 232, 255, ${0.42 + s.surge * 0.25 + (s.hovered ? 0.12 : 0)})`);
      bloomGrad.addColorStop(0.28, `rgba(192, 132, 252, ${0.24 + s.surge * 0.16})`);
      bloomGrad.addColorStop(0.65, `rgba(147, 51, 234, ${0.08 + s.surge * 0.08})`);
      bloomGrad.addColorStop(1, "rgba(6, 5, 10, 0)");
      ctx.fillStyle = bloomGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, bloomW, height * (0.14 + s.surge * 0.06), 0, 0, Math.PI * 2);
      ctx.fill();

      // Symmetric hourglass curves above & below the central waist
      const activeBand = (Math.sin(s.phase * 0.9) * 0.5 + 0.5) * 0.55;
      for (let i = 1; i <= linePairs; i += 1) {
        const t = i / linePairs;
        const spreadMax = height * (0.04 + Math.pow(t, 1.35) * 0.58);
        const power = 2.05 + t * 0.55;

        // Highlight inner glowing band (similar to the bright purple core band)
        const inBrightBand = t <= 0.42;
        const wave = Math.sin(s.phase - t * 4.5) * (0.12 + s.surge * 0.2);
        const baseAlpha = inBrightBand
          ? 0.55 - t * 0.45 + activeBand * 0.15
          : Math.max(0.05, 0.22 * (1 - (t - 0.42) / 0.58));
        const alpha = Math.max(0.04, Math.min(0.9, baseAlpha + wave + s.surge * 0.25 + (s.hovered ? 0.08 : 0)));

        ctx.strokeStyle = inBrightBand ? brightColor : arcColor;
        ctx.lineWidth = inBrightBand ? 1.15 : 0.8;
        ctx.globalAlpha = alpha;

        for (const sign of [-1, 1]) {
          ctx.beginPath();
          for (let step = 0; step <= steps; step += 1) {
            const u = step / steps;
            const x = u * width;
            const dx = Math.abs(x - cx) / halfW;
            const pinchOffset = 0.6 + s.surge * 2.5;
            const yOffset = pinchOffset + spreadMax * Math.pow(dx, power);
            const y = cy + sign * yOffset;
            if (step === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // Razor-bright center horizon core line
      const coreGrad = ctx.createLinearGradient(0, cy, width, cy);
      coreGrad.addColorStop(0, "rgba(168, 85, 247, 0.15)");
      coreGrad.addColorStop(0.35, "rgba(233, 213, 255, 0.85)");
      coreGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.98)");
      coreGrad.addColorStop(0.65, "rgba(233, 213, 255, 0.85)");
      coreGrad.addColorStop(1, "rgba(168, 85, 247, 0.15)");
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = coreGrad;
      ctx.lineWidth = 1.6 + s.surge * 1.2;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.stroke();

      ctx.restore();

      if (!reduce) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    const parent = canvas.parentElement;
    const onMove = (e) => {
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      stateRef.current.pointerX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      stateRef.current.pointerY = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    };
    const onEnter = () => {
      stateRef.current.hovered = true;
    };
    const onLeave = () => {
      stateRef.current.hovered = false;
    };
    const onDown = () => {
      stateRef.current.surge = 1;
      if (reduce) draw();
    };

    if (parent) {
      parent.addEventListener("pointermove", onMove, { passive: true });
      parent.addEventListener("pointerenter", onEnter);
      parent.addEventListener("pointerleave", onLeave);
      parent.addEventListener("pointerdown", onDown);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (parent) {
        parent.removeEventListener("pointermove", onMove);
        parent.removeEventListener("pointerenter", onEnter);
        parent.removeEventListener("pointerleave", onLeave);
        parent.removeEventListener("pointerdown", onDown);
      }
    };
  }, [linePairs, arcColor, brightColor, reduce]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        display: "block",
      }}
    />
  );
}
