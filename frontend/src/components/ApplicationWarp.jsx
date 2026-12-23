import { useEffect, useRef } from "react";

const SAMPLE_APPLICATIONS = [
  { role: "Senior Frontend Eng", company: "Linear", stage: "Interviewing", accent: true },
  { role: "Full Stack Engineer", company: "Vercel", stage: "Applied", accent: false },
  { role: "AI Product Engineer", company: "Anthropic", stage: "Shortlisted", accent: true },
  { role: "Founding Engineer", company: "Raycast", stage: "Offer", accent: true },
  { role: "Staff UI Engineer", company: "Figma", stage: "Technical", accent: false },
  { role: "Platform Engineer", company: "Stripe", stage: "Applied", accent: false },
  { role: "ML Systems Eng", company: "OpenAI", stage: "Interviewing", accent: true },
  { role: "Design Engineer", company: "Loom", stage: "Saved", accent: false },
];

/**
 * Framer Multi-Image Warp-inspired Z-axis radial warp projection
 * displaying flying job application cards instead of photos.
 */
export default function ApplicationWarp({
  speed = 0.24,
  totalCards = 14,
  centerSpace = 0.22,
  className = "",
  style,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Deterministic seeded particles staggered in depth z ∈ [0, 1]
    const cards = Array.from({ length: totalCards }, (_, i) => {
      const angle = ((i * 137.508) % 360) * (Math.PI / 180);
      const app = SAMPLE_APPLICATIONS[i % SAMPLE_APPLICATIONS.length];
      return {
        angle,
        z: i / totalCards,
        app,
      };
    });

    const drawAppCard = (x, y, scale, alpha, app) => {
      const w = 138 * scale;
      const h = 64 * scale;
      if (w < 18 || alpha <= 0.01) return;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x - w * 0.5, y - h * 0.5);

      const radius = Math.max(4, 10 * scale);
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, radius);
      ctx.fillStyle = "rgba(18, 18, 22, 0.9)";
      ctx.fill();

      ctx.strokeStyle = app.accent ? "rgba(255, 106, 43, 0.55)" : "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = Math.max(0.75, 1 * scale);
      ctx.stroke();

      if (w > 46) {
        const pad = 10 * scale;
        // Company initial square
        const box = 18 * scale;
        ctx.beginPath();
        ctx.roundRect(pad, pad, box, box, 5 * scale);
        ctx.fillStyle = app.accent ? "#ff6a2b" : "rgba(255, 255, 255, 0.12)";
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = `700 ${Math.max(7, 9 * scale)}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(app.company[0], pad + box * 0.5, pad + box * 0.52);

        // Company + Role text
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
        ctx.font = `600 ${Math.max(7, 9.5 * scale)}px Inter, sans-serif`;
        ctx.fillText(app.role, pad + box + 7 * scale, pad + 9 * scale, w - pad * 2 - box - 7 * scale);

        ctx.fillStyle = "rgba(161, 161, 170, 0.95)";
        ctx.font = `500 ${Math.max(6, 8 * scale)}px Inter, sans-serif`;
        ctx.fillText(app.company, pad + box + 7 * scale, pad + 20 * scale, w - pad * 2 - box - 7 * scale);

        // Stage pill at bottom-left
        const pillY = h - pad - 12 * scale;
        const pillW = Math.min(w - pad * 2, 62 * scale);
        ctx.beginPath();
        ctx.roundRect(pad, pillY, pillW, 13 * scale, 999);
        ctx.fillStyle = app.accent ? "rgba(255, 106, 43, 0.18)" : "rgba(255, 255, 255, 0.08)";
        ctx.fill();

        ctx.fillStyle = app.accent ? "#ff8a57" : "rgba(255, 255, 255, 0.78)";
        ctx.font = `600 ${Math.max(5.5, 7.2 * scale)}px Inter, sans-serif`;
        ctx.fillText(app.stage, pad + 7 * scale, pillY + 9 * scale, pillW - 10 * scale);
      }

      ctx.restore();
    };

    const draw = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const w = canvas.clientWidth || 380;
      const h = canvas.clientHeight || 460;
      const cx = w * 0.5;
      const cy = h * 0.48;
      const maxR = Math.hypot(w, h) * 0.62;
      const minR = Math.min(w, h) * centerSpace;

      // Deep monochrome canvas with subtle ember radial depth
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, w, h);
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 0.75);
      glow.addColorStop(0, "rgba(255, 106, 43, 0.16)");
      glow.addColorStop(0.5, "rgba(255, 106, 43, 0.04)");
      glow.addColorStop(1, "rgba(9, 9, 11, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Sort back-to-front so closer cards draw over distant ones
      cards.sort((a, b) => a.z - b.z);

      for (const card of cards) {
        if (!reduced) {
          card.z += dt * speed;
          if (card.z > 1) card.z -= 1;
        }
        // Exponential radial warp outward from hollow center
        const eased = Math.pow(card.z, 1.65);
        const r = minR + eased * (maxR - minR);
        const x = cx + Math.cos(card.angle) * r;
        const y = cy + Math.sin(card.angle) * r;
        const scale = 0.34 + eased * 0.92;
        const fadeIn = Math.min(1, card.z / 0.22);
        const fadeOut = card.z > 0.86 ? Math.max(0, (1 - card.z) / 0.14) : 1;
        const alpha = fadeIn * fadeOut * 0.95;

        drawAppCard(x, y, scale, alpha, card.app);
      }

      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [speed, totalCards, centerSpace]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: "100%", height: "100%", display: "block", ...style }}
      aria-hidden="true"
    />
  );
}
