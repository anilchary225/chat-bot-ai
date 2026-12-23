import { useEffect, useRef } from "react";

/**
 * Framer AI Signal Wall-inspired canvas background:
 * tangled Bezier threads enter a 3D monolith on the left and emerge as clean parallel beams on the right.
 */
export default function SignalWall({
  accent = "#FF4800",
  highlight = "#F5EFEA",
  backgroundColor = "#0a0908",
  threadsCount = 26,
  beamsCount = 9,
  wallPosition = 0.42,
  speed = 1,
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
    let start = performance.now();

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

    // Deterministic tangled threads on the left
    const threads = Array.from({ length: threadsCount }, (_, i) => {
      const r1 = Math.sin(i * 12.9898) * 43758.5453;
      const r2 = Math.sin(i * 78.233) * 43758.5453;
      const frac1 = r1 - Math.floor(r1);
      const frac2 = r2 - Math.floor(r2);
      return {
        yStartRatio: 0.2 + frac1 * 0.6,
        yEndOffset: (frac2 - 0.5) * 0.34,
        c1y: (frac1 - 0.5) * 0.38,
        c2y: (frac2 - 0.5) * 0.32,
        speed: 0.24 + (i % 5) * 0.055,
        phase: frac1,
        alpha: 0.16 + (i % 4) * 0.07,
        width: i % 4 === 0 ? 1.5 : 1,
      };
    });

    // Parallel beams on the right
    const beams = Array.from({ length: beamsCount }, (_, i) => {
      const t = beamsCount === 1 ? 0.5 : i / (beamsCount - 1);
      return {
        ratio: t,
        speed: 0.32 + (i % 4) * 0.06,
        phase: (i * 0.23) % 1,
        width: i % 3 === 1 ? 3.2 : 2,
        alpha: 0.35 + (i % 3) * 0.16,
      };
    });

    const evalCubic = (p0, p1, p2, p3, u) => {
      const inv = 1 - u;
      return (
        inv * inv * inv * p0 +
        3 * inv * inv * u * p1 +
        3 * inv * u * u * p2 +
        u * u * u * p3
      );
    };

    const draw = (now) => {
      const viewW = canvas.clientWidth || 380;
      const viewH = canvas.clientHeight || 460;
      const t = reduced ? 0.4 : ((now - start) / 1000) * speed;

      // 1. Warm near-black backdrop
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, viewW, viewH);

      // Rotate canvas 90deg clockwise so threads flow top -> monolith -> beams bottom
      ctx.save();
      ctx.translate(viewW, 0);
      ctx.rotate(Math.PI / 2);
      const w = viewH;
      const h = viewW;

      const wallX = w * wallPosition;
      const wallW = Math.max(24, w * 0.075);
      const wallH = h * 0.56;
      const wallTop = (h - wallH) * 0.5;
      const wallBottom = wallTop + wallH;
      const wallRight = wallX + wallW;

      // 2. Ambient burnt-orange radial halo behind the monolith
      const halo = ctx.createRadialGradient(
        wallX + wallW * 0.55,
        h * 0.5,
        6,
        wallX + wallW * 0.55,
        h * 0.5,
        Math.max(w, h) * 0.56
      );
      halo.addColorStop(0, "rgba(255, 72, 0, 0.44)");
      halo.addColorStop(0.38, "rgba(255, 72, 0, 0.16)");
      halo.addColorStop(1, "rgba(10, 9, 8, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      // 3. Tangled Bezier threads entering from left -> monolith
      ctx.save();
      threads.forEach((th) => {
        const x0 = -10;
        const y0 = h * th.yStartRatio;
        const x3 = wallX + 2;
        const y3 = h * 0.52 + h * th.yEndOffset;
        const x1 = x0 + (x3 - x0) * 0.36;
        const y1 = y0 + h * th.c1y;
        const x2 = x0 + (x3 - x0) * 0.72;
        const y2 = y3 + h * th.c2y;

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = th.alpha;
        ctx.lineWidth = th.width;
        ctx.stroke();

        // Rightward pulse dash along the thread
        const u = (th.phase + t * th.speed) % 1;
        const uTail = Math.max(0, u - 0.1);
        const px = evalCubic(x0, x1, x2, x3, u);
        const py = evalCubic(y0, y1, y2, y3, u);
        const tx = evalCubic(x0, x1, x2, x3, uTail);
        const ty = evalCubic(y0, y1, y2, y3, uTail);

        const pGrad = ctx.createLinearGradient(tx, ty, px, py);
        pGrad.addColorStop(0, "rgba(255, 72, 0, 0)");
        pGrad.addColorStop(0.6, accent);
        pGrad.addColorStop(1, highlight);

        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.strokeStyle = pGrad;
        ctx.globalAlpha = 0.82;
        ctx.lineWidth = th.width + 0.7;
        ctx.lineCap = "round";
        ctx.stroke();
      });
      ctx.restore();

      // 4. Outgoing straight parallel beams from right edge of monolith
      const bandTop = h * 0.31;
      const bandHeight = h * 0.38;
      const slopeY = -h * 0.045; // subtle upward angle

      ctx.save();
      beams.forEach((b) => {
        const yStart = bandTop + b.ratio * bandHeight;
        const yEnd = yStart + slopeY;

        // Soft orange beam glow
        const bGrad = ctx.createLinearGradient(wallRight, yStart, w + 10, yEnd);
        bGrad.addColorStop(0, accent);
        bGrad.addColorStop(0.45, "rgba(255, 72, 0, 0.38)");
        bGrad.addColorStop(1, "rgba(255, 72, 0, 0.04)");

        ctx.beginPath();
        ctx.moveTo(wallRight - 2, yStart);
        ctx.lineTo(w + 10, yEnd);
        ctx.strokeStyle = bGrad;
        ctx.globalAlpha = b.alpha;
        ctx.lineWidth = b.width;
        ctx.stroke();

        // Moving white/cream signal pulse along beam
        const u = (b.phase + t * b.speed) % 1;
        const u0 = Math.max(0, u - 0.16);
        const sx0 = wallRight + (w + 10 - wallRight) * u0;
        const sy0 = yStart + (yEnd - yStart) * u0;
        const sx1 = wallRight + (w + 10 - wallRight) * u;
        const sy1 = yStart + (yEnd - yStart) * u;

        const sGrad = ctx.createLinearGradient(sx0, sy0, sx1, sy1);
        sGrad.addColorStop(0, "rgba(245, 239, 234, 0)");
        sGrad.addColorStop(0.7, highlight);
        sGrad.addColorStop(1, "#ffffff");

        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.lineTo(sx1, sy1);
        ctx.strokeStyle = sGrad;
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = b.width;
        ctx.lineCap = "round";
        ctx.stroke();
      });
      ctx.restore();

      // 5. Central 3D Monolith ("The Wall")
      ctx.save();
      const sideW = wallW * 0.34;
      const topSkew = 10;

      // Dark-shaded left 3D side
      ctx.beginPath();
      ctx.moveTo(wallX - sideW, wallTop + topSkew);
      ctx.lineTo(wallX, wallTop);
      ctx.lineTo(wallX, wallBottom);
      ctx.lineTo(wallX - sideW, wallBottom - topSkew * 0.6);
      ctx.closePath();
      ctx.fillStyle = "#060505";
      ctx.fill();

      // Subtle top bevel face
      ctx.beginPath();
      ctx.moveTo(wallX - sideW, wallTop + topSkew);
      ctx.lineTo(wallX, wallTop);
      ctx.lineTo(wallRight, wallTop + 3);
      ctx.lineTo(wallRight - sideW, wallTop + topSkew + 3);
      ctx.closePath();
      ctx.fillStyle = "#221612";
      ctx.fill();

      // Front face with warm orange-brown light falloff
      const frontGrad = ctx.createLinearGradient(wallX, wallTop, wallRight, wallBottom);
      frontGrad.addColorStop(0, "#1c130f");
      frontGrad.addColorStop(0.5, "#110d0b");
      frontGrad.addColorStop(1, "#2a1209");
      ctx.fillStyle = frontGrad;
      ctx.fillRect(wallX, wallTop, wallW, wallH);

      // Subtle right-edge rim highlight
      ctx.strokeStyle = "rgba(255, 130, 72, 0.32)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(wallRight, wallTop + 2);
      ctx.lineTo(wallRight, wallBottom);
      ctx.stroke();
      ctx.restore();

      // 6. Vertical exit hotspot sparks on right edge of monolith
      ctx.save();
      beams.forEach((b, idx) => {
        const yStart = bandTop + b.ratio * bandHeight;
        const pulse = 0.72 + 0.28 * Math.sin(t * 2.6 + idx * 0.9);
        const spark = ctx.createRadialGradient(wallRight, yStart, 0, wallRight, yStart, 11);
        spark.addColorStop(0, "#ffffff");
        spark.addColorStop(0.28, accent);
        spark.addColorStop(1, "rgba(255, 72, 0, 0)");
        ctx.fillStyle = spark;
        ctx.globalAlpha = pulse * 0.9;
        ctx.beginPath();
        ctx.arc(wallRight, yStart, 11, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
      ctx.restore();

      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [accent, highlight, backgroundColor, threadsCount, beamsCount, wallPosition, speed]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: "100%", height: "100%", display: "block", ...style }}
      aria-hidden="true"
    />
  );
}
