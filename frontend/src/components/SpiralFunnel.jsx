import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

function hexToRgb(hex) {
  const clean = (hex || "#8B5CF6").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [139, 92, 246];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

/**
 * Spiral Funnel background (inspired by React Bits Pro spiral-funnel-tw):
 * 3D vortex of 56 fine violet-to-magenta light threads spiraling inward across a
 * foreshortened ground plane, converging at a glowing collar, and flaring upward
 * with traveling pulses, floating dust specks, and pointer swell interaction.
 */
export default function SpiralFunnel({
  baseColor = "#8B5CF6",
  crownColor = "#FF9FFC",
  backgroundColor = "#0A0A0A",
  strands = 64,
  dustCount = 720,
  spin = 0.12,
  flowSpeed = 1.0,
  className = "",
}) {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();
  const interactionRef = useRef({
    hovered: false,
    hoverLevel: 0,
    clickSwell: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const baseRgb = hexToRgb(baseColor);
    const crownRgb = hexToRgb(crownColor);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastTime = performance.now();
    let time = 0;

    // Pre-generate dust particles along normalized vortex parameter u in [0..1]
    const dust = Array.from({ length: dustCount }, () => ({
      u: Math.random(),
      angleOffset: Math.random() * Math.PI * 2,
      radiusJitter: (Math.random() - 0.5) * 0.16,
      speedMult: 0.65 + Math.random() * 0.75,
      size: 0.7 + Math.random() * 1.1,
      alpha: 0.25 + Math.random() * 0.65,
    }));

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

    // Project a 3D vortex point (x, y_up, z) to 2D canvas
    const project = (vx, vy, vz, scale) => {
      const camDist = 2.75;
      const tiltRad = (7.5 * Math.PI) / 180;
      const cosT = Math.cos(tiltRad);
      const sinT = Math.sin(tiltRad);
      const yRot = vy * cosT - vz * sinT;
      const zRot = vy * sinT + vz * cosT;
      const persp = camDist / Math.max(0.45, camDist - zRot);
      const cx = width * 0.5;
      const baseY = height * 0.84;
      return {
        sx: cx + vx * scale * persp,
        sy: baseY - yRot * scale * persp,
        depth: zRot,
        persp,
      };
    };

    // Smooth continuous vortex curve matching Spiral Funnel:
    // Flat elliptical ground spiral sweeping into a smooth rounded collar fillet,
    // rising into a slender neck and flaring out into a morning-glory crown.
    const evalVortex = (u, baseAngle, rotPhase, swellAmt) => {
      const collarU = 0.36;
      const waist = 0.14;
      let r;
      let y;
      let theta = baseAngle + rotPhase;

      if (u < collarU) {
        const g = u / collarU; // 0 (outer floor) -> 1 (collar)
        const s = g * g * (3 - 2 * g);
        r = waist + Math.pow(1 - g, 1.55) * 1.32;
        y = Math.pow(s, 3.4) * 0.085;
        theta -= (1 - g) * Math.PI * 2.55;
      } else {
        const h = (u - collarU) / (1 - collarU); // 0 (collar) -> 1 (crown)
        const swell = swellAmt * Math.sin(h * Math.PI) * 0.24;
        r = waist + Math.pow(h, 2.15) * 0.94 + swell;
        y = 0.085 + h * 1.44;
        theta += h * Math.PI * 2.45;
      }

      return {
        vx: Math.cos(theta) * r,
        vy: y,
        vz: Math.sin(theta) * r,
      };
    };

    const drawFrame = (dt) => {
      const inter = interactionRef.current;
      const targetHover = inter.hovered ? 1 : 0;
      inter.hoverLevel += (targetHover - inter.hoverLevel) * Math.min(1, dt * 5);
      inter.clickSwell = Math.max(0, inter.clickSwell - dt * 1.4);

      const swellAmt = inter.hoverLevel * 0.45 + inter.clickSwell * 0.9;
      const speedMult = 1 + inter.hoverLevel * 0.5;
      time += dt * flowSpeed * speedMult;

      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, width, height);

      const scale = Math.min(width, height) * 0.56;
      const rotPhase = time * spin * Math.PI * 2;

      // Subtle ambient collar glow at the funnel base
      const collar = project(0, 0.04, 0, scale);
      const collarGlow = ctx.createRadialGradient(
        collar.sx,
        collar.sy,
        scale * 0.04,
        collar.sx,
        collar.sy,
        scale * 0.42
      );
      collarGlow.addColorStop(0, `rgba(${baseRgb[0]}, ${baseRgb[1]}, ${baseRgb[2]}, 0.22)`);
      collarGlow.addColorStop(0.55, `rgba(${crownRgb[0]}, ${crownRgb[1]}, ${crownRgb[2]}, 0.06)`);
      collarGlow.addColorStop(1, "rgba(10, 10, 10, 0)");
      ctx.fillStyle = collarGlow;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const STEPS = 110;
      for (let s = 0; s < strands; s += 1) {
        const baseAngle = (s / strands) * Math.PI * 2;
        const staggerOffset = ((s * 0.6180339) % 1);
        const pulseU = (time * 0.35 + staggerOffset) % 1;

        let prev = null;
        for (let step = 0; step <= STEPS; step += 1) {
          const u = step / STEPS;
          const pt3 = evalVortex(u, baseAngle, rotPhase, swellAmt);
          const pt2 = project(pt3.vx, pt3.vy, pt3.vz, scale);

          if (prev) {
            // Color blend from base violet to crown pastel pink along funnel height
            const heightT = Math.max(0, Math.min(1, (u - 0.32) / 0.68));
            const rgb = mixRgb(baseRgb, crownRgb, heightT);

            // Depth-of-field fade for far-side strands + soft outer & crown fade
            const depthNorm = Math.max(0, Math.min(1, (pt2.depth + 1.1) / 2.2));
            const outerFade = Math.min(1, u / 0.14);
            const crownFade = Math.max(0, 1 - Math.pow(Math.max(0, (u - 0.72) / 0.28), 1.8));
            const pulseDist = Math.abs(u - pulseU);
            const pulseBoost = pulseDist < 0.08 ? (1 - pulseDist / 0.08) * 0.45 : 0;

            const alpha =
              (0.05 + depthNorm * 0.2 + pulseBoost) *
              outerFade *
              crownFade *
              (1 + inter.hoverLevel * 0.22);

            if (alpha > 0.01) {
              ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.min(0.75, alpha).toFixed(3)})`;
              ctx.lineWidth = 0.55 + depthNorm * 0.52 + pulseBoost * 0.75;
              ctx.beginPath();
              ctx.moveTo(prev.sx, prev.sy);
              ctx.lineTo(pt2.sx, pt2.sy);
              ctx.stroke();
            }
          }
          prev = pt2;
        }
      }

      // Draw swirling dust specks
      for (let i = 0; i < dust.length; i += 1) {
        const d = dust[i];
        const u = (d.u + time * 0.14 * d.speedMult) % 1;
        const pt3 = evalVortex(u, d.angleOffset, rotPhase * 1.15, swellAmt);
        const pt2 = project(
          pt3.vx + d.radiusJitter,
          pt3.vy,
          pt3.vz + d.radiusJitter,
          scale
        );
        const heightT = Math.max(0, Math.min(1, (u - 0.28) / 0.72));
        const rgb = mixRgb(baseRgb, crownRgb, heightT);
        const depthNorm = Math.max(0, Math.min(1, (pt2.depth + 1.1) / 2.2));
        const alpha = d.alpha * (0.2 + depthNorm * 0.65) * Math.sin(u * Math.PI);
        if (alpha < 0.02) continue;
        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt2.sx, pt2.sy, d.size * (0.65 + depthNorm * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    if (reduce) {
      drawFrame(0.016);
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
    const onEnter = () => {
      interactionRef.current.hovered = true;
    };
    const onLeave = () => {
      interactionRef.current.hovered = false;
    };
    const onClick = () => {
      interactionRef.current.clickSwell = 1.0;
    };

    window.addEventListener("resize", resize);
    parent?.addEventListener("pointerenter", onEnter);
    parent?.addEventListener("pointerleave", onLeave);
    parent?.addEventListener("click", onClick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      parent?.removeEventListener("pointerenter", onEnter);
      parent?.removeEventListener("pointerleave", onLeave);
      parent?.removeEventListener("click", onClick);
    };
  }, [baseColor, crownColor, backgroundColor, strands, dustCount, spin, flowSpeed, reduce]);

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
