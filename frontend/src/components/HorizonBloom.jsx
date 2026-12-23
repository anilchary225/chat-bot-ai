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

function rgba(rgb, a) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.max(0, Math.min(1, a))})`;
}

function mixRgb(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

/**
 * Horizon Bloom background inspired by React Bits Pro (`horizon-bloom-tw`):
 * A sunrise breaking over the glowing edge of a dark planet with atmospheric
 * OKLab-like bloom, razor-thin rim, twinkling starfield, airglow band,
 * pointer parallax, and click-triggered aurora curtains.
 */
export default function HorizonBloom({
  colors = ["#FF9FFC", "#5227FF"],
  backgroundColor = "transparent",
  horizon = 0.72,
  curvature = 1,
  sunPosition = 0.15,
  sunrise = 1,
  spread = 0.4,
  atmosphere = 1,
  thickness = 1,
  rim = 1,
  flare = 1,
  airglow = 0.5,
  clouds = 0.5,
  stars = 0.5,
  aurora = 1,
  autoAurora = true,
  speed = 0.5,
  drift = 0.5,
  parallax = 0.5,
  bloom = 0.5,
  interactive = true,
  intro = true,
  paused = false,
  dpr = 2,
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

    const warmRgb = hexToRgb(colors[0] || "#FF9FFC");
    const coolRgb = hexToRgb(colors[1] || "#5227FF");
    const midRgb = mixRgb(warmRgb, coolRgb, 0.48);

    let width = 0;
    let height = 0;
    let rafId = 0;
    const startTime = performance.now();

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const auroras = [];

    // Deterministic starfield
    const starList = Array.from({ length: 95 }, (_, i) => {
      const s1 = Math.sin(i * 127.1 + 31.7) * 43758.5453;
      const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
      const s3 = Math.sin(i * 419.2 + 71.9) * 43758.5453;
      return {
        nx: s1 - Math.floor(s1),
        ny: (s2 - Math.floor(s2)) * 0.78,
        size: 0.6 + (s3 - Math.floor(s3)) * 1.15,
        phase: (s3 - Math.floor(s3)) * Math.PI * 2,
        freq: 0.8 + (s1 - Math.floor(s1)) * 1.8,
      };
    });

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect() || canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, dpr);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const spawnAurora = (nx, strength = 1) => {
      if (aurora <= 0 || reduce) return;
      auroras.push({
        nx: Math.max(0.08, Math.min(0.92, nx)),
        birth: performance.now(),
        life: 3200,
        strength,
      });
      if (auroras.length > 5) auroras.shift();
    };

    const onPointerMove = (e) => {
      if (!interactive || reduce) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onPointerLeave = () => {
      pointer.tx = 0;
      pointer.ty = 0;
    };

    const onParentClick = (e) => {
      if (!interactive || reduce) return;
      if (e.target && e.target.closest("a, button, input, textarea, select")) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      spawnAurora((e.clientX - rect.left) / rect.width, 1);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const parent = canvas.parentElement;
    if (parent && interactive) {
      parent.addEventListener("pointermove", onPointerMove);
      parent.addEventListener("pointerleave", onPointerLeave);
      parent.addEventListener("click", onParentClick);
    }

    let lastAutoAurora = performance.now() - 1800;

    const drawFrame = (now) => {
      const elapsed = (now - startTime) / 1000;
      const animT = reduce || paused ? 0 : elapsed * speed;
      const introFactor =
        !intro || reduce ? 1 : Math.min(1, Math.pow(Math.min(1, elapsed / 1.4), 0.72));

      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;

      if (autoAurora && !paused && !reduce && now - lastAutoAurora > 4200) {
        lastAutoAurora = now;
        spawnAurora(0.28 + Math.sin(elapsed * 0.7) * 0.28 + 0.22, 0.85);
      }

      ctx.clearRect(0, 0, width, height);
      if (backgroundColor && backgroundColor !== "transparent") {
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, width, height);
      }

      const pxShift = pointer.x * 18 * parallax;
      const pyShift = pointer.y * 10 * parallax;

      // Planet geometry: apex sits at horizon * height
      const radius = Math.max(width, height) * (1.85 / Math.max(0.25, curvature));
      const apexY = height * horizon + pyShift * 0.5;
      const cx = width * 0.5 + pxShift * 0.4;
      const cy = apexY + radius;

      const driftOffset = reduce || paused ? 0 : Math.sin(elapsed * 0.35 * (0.5 + speed)) * 0.14 * drift;
      const sunNorm = Math.max(-0.85, Math.min(0.85, sunPosition + driftOffset));
      const sunAngle = -Math.PI / 2 + sunNorm * 0.38;
      const sunX = cx + Math.cos(sunAngle) * radius;
      const sunY = cy + Math.sin(sunAngle) * radius;

      // 1. Twinkling starfield above the planet limb
      if (stars > 0) {
        for (let i = 0; i < starList.length; i += 1) {
          const st = starList[i];
          const sx = st.nx * width + pxShift * 0.25;
          const sy = st.ny * height + pyShift * 0.25;
          const distToCenter = Math.hypot(sx - cx, sy - cy);
          if (distToCenter <= radius + 8) continue;
          const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(animT * st.freq * 2.2 + st.phase));
          const alpha = Math.min(0.85, twinkle * 0.55 * stars * introFactor);
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, st.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Upper atmospheric glow (OKLab-style warm -> cool blend)
      if (atmosphere > 0) {
        const atmoR = Math.max(width, height) * (0.56 * thickness + 0.18);
        const atmoGrad = ctx.createRadialGradient(sunX, sunY + 12, 8, sunX, sunY, atmoR);
        atmoGrad.addColorStop(0, rgba(warmRgb, 0.46 * atmosphere * introFactor));
        atmoGrad.addColorStop(0.26, rgba(midRgb, 0.28 * atmosphere * introFactor));
        atmoGrad.addColorStop(0.58, rgba(coolRgb, 0.14 * atmosphere * introFactor));
        atmoGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = atmoGrad;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      // 3. Faint orbital airglow arc floating above atmosphere
      if (airglow > 0) {
        const airShift = 28 + Math.sin(animT * 1.4) * 3;
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const airGrad = ctx.createLinearGradient(0, apexY - 60, width, apexY - 10);
        airGrad.addColorStop(0, rgba(coolRgb, 0));
        airGrad.addColorStop(0.32, rgba(coolRgb, 0.14 * airglow * introFactor));
        airGrad.addColorStop(0.56, rgba(warmRgb, 0.2 * airglow * introFactor));
        airGrad.addColorStop(0.82, rgba(coolRgb, 0.1 * airglow * introFactor));
        airGrad.addColorStop(1, rgba(coolRgb, 0));
        ctx.strokeStyle = airGrad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius + airShift, -Math.PI * 0.72, -Math.PI * 0.28);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Aurora curtains (click/tap or autoAurora) — drawn behind the planet limb with soft radial beams
      for (let i = auroras.length - 1; i >= 0; i -= 1) {
        const au = auroras[i];
        const age = now - au.birth;
        if (age >= au.life) {
          auroras.splice(i, 1);
          continue;
        }
        const p = age / au.life;
        const env = Math.sin(p * Math.PI);
        const ax = au.nx * width;
        const baseTheta = Math.asin(Math.max(-0.95, Math.min(0.95, (ax - cx) / radius))) - Math.PI / 2;

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let r = -4; r <= 4; r += 1) {
          const thetaOffset = r * 0.011 + Math.sin(animT * 1.6 + r * 0.9) * 0.004;
          const theta = baseTheta + thetaOffset;
          const dirX = Math.cos(theta);
          const dirY = Math.sin(theta);
          const perpX = -dirY;
          const perpY = dirX;

          // Start slightly inside the planet limb so the dark planet mask clips the base cleanly
          const startX = cx + dirX * (radius - 10);
          const startY = cy + dirY * (radius - 10);
          const rayLen = 115 + (4 - Math.abs(r)) * 22;
          const endX = cx + dirX * (radius + rayLen);
          const endY = cy + dirY * (radius + rayLen);
          const halfW = 14 + (4 - Math.abs(r)) * 3;

          const rayGrad = ctx.createLinearGradient(startX, startY, endX, endY);
          const col = r % 2 === 0 ? warmRgb : coolRgb;
          const edgeAlpha = 0.16 * env * au.strength * aurora * (1 - Math.abs(r) / 6);
          rayGrad.addColorStop(0, rgba(col, edgeAlpha * 1.15));
          rayGrad.addColorStop(0.35, rgba(midRgb, edgeAlpha * 0.75));
          rayGrad.addColorStop(0.75, rgba(coolRgb, edgeAlpha * 0.25));
          rayGrad.addColorStop(1, "rgba(0,0,0,0)");

          ctx.filter = "blur(6px)";
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(startX - perpX * (halfW * 0.65), startY - perpY * (halfW * 0.65));
          ctx.lineTo(startX + perpX * (halfW * 0.65), startY + perpY * (halfW * 0.65));
          ctx.lineTo(endX + perpX * (halfW * 1.35), endY + perpY * (halfW * 1.35));
          ctx.lineTo(endX - perpX * (halfW * 1.35), endY - perpY * (halfW * 1.35));
          ctx.closePath();
          ctx.fill();
        }
        ctx.filter = "none";
        ctx.restore();
      }

      // 5. Dark planet body silhouette + lit cloud tops near sun
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      const planetGrad = ctx.createLinearGradient(0, apexY - 10, 0, height + 40);
      planetGrad.addColorStop(0, "#0b0914");
      planetGrad.addColorStop(0.28, "#07070b");
      planetGrad.addColorStop(1, "#050508");
      ctx.fillStyle = planetGrad;
      ctx.fillRect(0, apexY - 20, width, height - apexY + 60);

      if (clouds > 0) {
        const cloudGrad = ctx.createRadialGradient(sunX, sunY + 14, 4, sunX, sunY + 34, width * 0.34);
        cloudGrad.addColorStop(0, rgba(warmRgb, 0.26 * clouds * introFactor));
        cloudGrad.addColorStop(0.45, rgba(coolRgb, 0.1 * clouds * introFactor));
        cloudGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = cloudGrad;
        ctx.fillRect(0, apexY - 10, width, 160);
      }
      ctx.restore();

      // 6. Razor-thin glowing horizon rim
      if (rim > 0) {
        const arcSpan = 0.26 + spread * 0.22;
        ctx.save();
        ctx.globalCompositeOperation = "screen";

        // Outer soft rim bloom
        const rimGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, width * (0.36 + spread * 0.22));
        rimGlow.addColorStop(0, rgba([255, 240, 252], 0.92 * rim * introFactor));
        rimGlow.addColorStop(0.22, rgba(warmRgb, 0.72 * rim * introFactor));
        rimGlow.addColorStop(0.6, rgba(coolRgb, 0.28 * rim * introFactor));
        rimGlow.addColorStop(1, rgba(coolRgb, 0));

        ctx.strokeStyle = rimGlow;
        ctx.lineWidth = 4.5 * (0.6 + bloom * 0.5);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, sunAngle - arcSpan, sunAngle + arcSpan);
        ctx.stroke();

        // Crisp razor edge
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, -Math.PI * 0.8, -Math.PI * 0.2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Sunrise core point glare & bloom
      if (sunrise > 0 && flare > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";

        const bloomR = (130 + bloom * 130) * introFactor;
        const flareGrad = ctx.createRadialGradient(sunX, sunY, 1, sunX, sunY, Math.max(10, bloomR));
        flareGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * sunrise * flare * introFactor).toFixed(3)})`);
        flareGrad.addColorStop(0.08, rgba(warmRgb, 0.78 * sunrise * flare * introFactor));
        flareGrad.addColorStop(0.32, rgba(midRgb, 0.28 * sunrise * introFactor));
        flareGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = flareGrad;
        ctx.beginPath();
        ctx.arc(sunX, sunY, Math.max(10, bloomR), 0, Math.PI * 2);
        ctx.fill();

        // Subtle horizontal anamorphic streak
        const streakW = (170 + bloom * 140) * introFactor;
        const streakGrad = ctx.createLinearGradient(sunX - streakW, sunY, sunX + streakW, sunY);
        streakGrad.addColorStop(0, "rgba(255,255,255,0)");
        streakGrad.addColorStop(0.5, rgba(warmRgb, 0.48 * flare * introFactor));
        streakGrad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = streakGrad;
        ctx.fillRect(sunX - streakW, sunY - 1.2, streakW * 2, 2.4);

        ctx.restore();
      }

      if (!paused && !reduce) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      if (parent && interactive) {
        parent.removeEventListener("pointermove", onPointerMove);
        parent.removeEventListener("pointerleave", onPointerLeave);
        parent.removeEventListener("click", onParentClick);
      }
    };
  }, [
    colors,
    backgroundColor,
    horizon,
    curvature,
    sunPosition,
    sunrise,
    spread,
    atmosphere,
    thickness,
    rim,
    flare,
    airglow,
    clouds,
    stars,
    aurora,
    autoAurora,
    speed,
    drift,
    parallax,
    bloom,
    interactive,
    intro,
    paused,
    dpr,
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
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        ...style,
      }}
    />
  );
}
