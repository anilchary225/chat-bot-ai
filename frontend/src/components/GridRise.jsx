import { useEffect, useRef } from "react";

/**
 * Deterministic hash in [0, 1) for any integer grid coordinate (r, c).
 */
function tileNoise(r, c) {
  let n = Math.imul(r, 374761393) + Math.imul(c, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function readIsDark() {
  return document.documentElement.dataset.theme === "dark";
}

/**
 * Full-viewport interactive isometric 3D rising-tile field (`grid-rise-tw`).
 * Supports both Light Mode and Dark Mode seamlessly and fills all 4 corners at any zoom level.
 */
export default function GridRise({ className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const heights = new Map();
    const pointer = { x: 0.56, y: 0.48, active: false };
    let isDark = readIsDark();
    let rafId = 0;
    let width = 0;
    let height = 0;

    const onThemeChange = () => {
      isDark = readIsDark();
    };

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = rect ? rect.width : window.innerWidth;
      height = rect ? rect.height : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = (e.clientX - rect.left) / rect.width;
      pointer.y = (e.clientY - rect.top) / rect.height;
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    resize();
    window.addEventListener("zenoxi:theme-change", onThemeChange);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerleave", onPointerLeave);

    const draw = (time) => {
      ctx.clearRect(0, 0, width, height);

      const tileW = 68;
      const tileH = 34;
      const hw = tileW * 0.5;
      const hh = tileH * 0.5;
      const originX = width * 0.5;

      const uMin = Math.floor((-tileW - originX) / hw) - 2;
      const uMax = Math.ceil((width + tileW - originX) / hw) + 2;
      const vMin = Math.floor(-tileH / hh) - 2;
      const vMax = Math.ceil((height + tileH * 4) / hh) + 2;

      const rMin = Math.floor((vMin - uMax) * 0.5) - 1;
      const rMax = Math.ceil((vMax - uMin) * 0.5) + 1;
      const cMin = Math.floor((uMin + vMin) * 0.5) - 1;
      const cMax = Math.ceil((uMax + vMax) * 0.5) + 1;

      const idleX = 0.52 + Math.sin(time * 0.0007) * 0.08;
      const idleY = 0.45 + Math.cos(time * 0.00055) * 0.06;
      const px = (pointer.active ? pointer.x : idleX) * width;
      const py = (pointer.active ? pointer.y : idleY) * height;

      const radius = 260;
      const maxH = 64;

      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          const sx = originX + (c - r) * hw;
          const sy = (c + r) * hh;

          if (sx < -tileW || sx > width + tileW || sy < -tileH || sy > height + tileH * 3) {
            continue;
          }

          const key = `${r},${c}`;
          const dx = sx - px;
          const dy = sy - py;
          const pDist = Math.sqrt(dx * dx + dy * dy);
          const cursorBoost = Math.max(0, 1 - pDist / radius);

          const noise = tileNoise(r, c);
          const ambientWave = (Math.sin(time * 0.0016 + r * 0.38 + c * 0.38) + 1) * 0.5;
          const target =
            6 +
            cursorBoost * maxH * (0.45 + 0.65 * noise) +
            (4 + ambientWave * 10) * noise;

          const prev = heights.get(key) ?? target;
          const h = prev + (target - prev) * 0.14;
          heights.set(key, h);

          const intensity = Math.min(1, 0.14 + cursorBoost * 0.82 + noise * 0.08);
          let topV, leftV, rightV, strokeStyle;

          if (isDark) {
            // Keep matte dark obsidian tones in dark mode without bright pointer spotlight
            const darkShade = 0.12 + noise * 0.1;
            topV = Math.round(18 + darkShade * 42);
            leftV = Math.round(topV * 0.72);
            rightV = Math.round(topV * 0.48);
            strokeStyle = `rgba(255, 255, 255, ${0.045 + noise * 0.03})`;
          } else {
            topV = Math.round(248 - (1 - intensity) * 14);
            leftV = Math.round(236 - intensity * 40);
            rightV = Math.round(222 - intensity * 62);
            strokeStyle = `rgba(9, 9, 11, ${0.045 + intensity * 0.075})`;
          }

          const topY = sy - h;

          // Left face
          ctx.fillStyle = `rgb(${leftV}, ${leftV + 2}, ${leftV + 6})`;
          ctx.beginPath();
          ctx.moveTo(sx - hw, topY + hh);
          ctx.lineTo(sx, topY + tileH);
          ctx.lineTo(sx, sy + tileH);
          ctx.lineTo(sx - hw, sy + hh);
          ctx.closePath();
          ctx.fill();

          // Right face
          ctx.fillStyle = `rgb(${rightV}, ${rightV + 3}, ${rightV + 8})`;
          ctx.beginPath();
          ctx.moveTo(sx + hw, topY + hh);
          ctx.lineTo(sx, topY + tileH);
          ctx.lineTo(sx, sy + tileH);
          ctx.lineTo(sx + hw, sy + hh);
          ctx.closePath();
          ctx.fill();

          // Top face
          ctx.fillStyle = `rgb(${topV}, ${topV}, ${Math.min(255, topV + 2)})`;
          ctx.beginPath();
          ctx.moveTo(sx, topY);
          ctx.lineTo(sx + hw, topY + hh);
          ctx.lineTo(sx, topY + tileH);
          ctx.lineTo(sx - hw, topY + hh);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = strokeStyle;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("zenoxi:theme-change", onThemeChange);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className={`grid-rise-canvas ${className}`} aria-hidden="true" />;
}
