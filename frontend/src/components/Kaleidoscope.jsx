import { useCallback, useEffect, useMemo, useRef } from "react";
import { useInView } from "framer-motion";

const DEFAULT_IMAGE = "https://framerusercontent.com/images/aNsAT3jCvt4zglbWCUoFe33Q.jpg";

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function getIsSafariLike() {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR/i.test(ua);
  const isIOS = /iPad|iPhone|iPod/i.test(ua) || (/(Macintosh)/i.test(ua) && typeof document !== "undefined" && "ontouchend" in document);
  return isSafari || isIOS;
}

function getPerformanceSettings(mode) {
  switch (mode) {
    case "quality":
      return { dpr: 2, sliceCap: 120, maxFps: 60 };
    case "balanced":
      return { dpr: 1.5, sliceCap: 48, maxFps: 45 };
    case "performance":
      return { dpr: 1, sliceCap: 32, maxFps: 30 };
    default:
      return { dpr: 1.5, sliceCap: 48, maxFps: 45 };
  }
}

/**
 * Exact local port of Framer Kaleidoscope (https://framer.com/m/Kaleidoscope-JXPV4w.js@g14AAmM4FW2iJNfmDPvq).
 */
export default function Kaleidoscope({
  image = { src: DEFAULT_IMAGE, alt: "Kaleidoscope source" },
  slices = 24,
  zoom = 0.3,
  radiusMultiplier = 2.62,
  offsetScale = 1,
  baseRotationSpeed = 0.002,
  hoverMoveAmount = 0.4,
  ease = 0.01,
  idleEnabled = true,
  idleMoveAmount = 30,
  idleSpeed = 1,
  maxFps = 60,
  safariSliceCap = 16,
  performanceMode = "quality",
  style,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const inView = useInView(containerRef, { margin: "200px" });
  const imgRef = useRef(null);
  const imgSizeRef = useRef(null);
  const patternRef = useRef(null);
  const patternValidRef = useRef(false);
  const rafRef = useRef(null);
  const lastTRef = useRef(0);
  const txRef = useRef(0);
  const tyRef = useRef(0);
  const targetXRef = useRef(0);
  const targetYRef = useRef(0);
  const rotRef = useRef(0);
  const hoveringRef = useRef(false);
  const idleTRef = useRef(0);

  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const allowMotion = !reduced;
  const isSafariLike = useMemo(() => getIsSafariLike(), []);

  const effectiveMode = useMemo(() => {
    if (performanceMode !== "auto") return performanceMode;
    return isSafariLike ? "performance" : "balanced";
  }, [performanceMode, isSafariLike]);

  const basePerf = useMemo(() => getPerformanceSettings(effectiveMode), [effectiveMode]);
  const effectiveDpr = useMemo(() => (isSafariLike ? 1 : clamp(basePerf.dpr, 1, 2)), [basePerf.dpr, isSafariLike]);
  const effectiveMaxFps = useMemo(() => {
    if (isSafariLike && effectiveMode === "performance") return 24;
    return Math.min(maxFps, basePerf.maxFps);
  }, [basePerf.maxFps, effectiveMode, isSafariLike, maxFps]);

  const effectiveSliceCap = useMemo(() => {
    if (isSafariLike && effectiveMode === "performance") return 16;
    const userCap = Math.max(6, Math.round(safariSliceCap || 0));
    return isSafariLike ? Math.min(userCap, basePerf.sliceCap) : basePerf.sliceCap;
  }, [basePerf.sliceCap, effectiveMode, isSafariLike, safariSliceCap]);

  const effectiveIdleEnabled = useMemo(() => {
    if (isSafariLike && effectiveMode === "performance") return false;
    return idleEnabled;
  }, [effectiveMode, idleEnabled, isSafariLike]);

  const effectiveRotationSpeed = useMemo(() => {
    if (isSafariLike && effectiveMode !== "quality") return 0;
    return baseRotationSpeed;
  }, [baseRotationSpeed, effectiveMode, isSafariLike]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return undefined;
    ctxRef.current = ctx;
    patternValidRef.current = false;
    return () => {
      ctxRef.current = null;
      patternValidRef.current = false;
    };
  }, []);

  const applyCtxDefaults = useCallback(
    (ctx) => {
      ctx.setTransform(effectiveDpr, 0, 0, effectiveDpr, 0, 0);
      ctx.imageSmoothingEnabled = !isSafariLike;
      ctx.imageSmoothingQuality = "low";
    },
    [effectiveDpr, isSafariLike]
  );

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const el = containerRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !el || !ctx) return;
    const rect = el.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const nextW = Math.floor(w * effectiveDpr);
    const nextH = Math.floor(h * effectiveDpr);
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
      patternValidRef.current = false;
      patternRef.current = null;
    }
    applyCtxDefaults(ctx);
  }, [applyCtxDefaults, effectiveDpr]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;
    const img = imgRef.current;
    const imgSize = imgSizeRef.current;
    const wCss = canvas.width / effectiveDpr;
    const hCss = canvas.height / effectiveDpr;
    ctx.clearRect(0, 0, wCss, hCss);
    if (!img || !imgSize) return;
    if (!patternValidRef.current || !patternRef.current) {
      const p = ctx.createPattern(img, "repeat");
      if (!p) return;
      patternRef.current = p;
      patternValidRef.current = true;
    }
    ctx.fillStyle = patternRef.current;
    const radius = (Math.sqrt(wCss * wCss + hCss * hCss) / 2) * radiusMultiplier;
    const cx = wCss / 2;
    const cy = hCss / 2;
    const requestedSlices = Math.max(2, Math.round(slices));
    const nSlices = Math.max(2, Math.min(requestedSlices, effectiveSliceCap));
    const step = (Math.PI * 2) / nSlices;
    const imgMin = Math.max(1, Math.min(imgSize.w, imgSize.h));
    const scale = zoom * (radius / imgMin);
    const imgCx = imgSize.w / 2;

    for (let i = 0; i <= nSlices; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(i * step);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius + 1, step * -0.51, step * 0.51);
      ctx.closePath();
      ctx.rotate(Math.PI / 2);
      ctx.scale(scale, scale);
      ctx.scale(i % 2 ? -1 : 1, 1);
      ctx.translate(txRef.current - imgCx, tyRef.current);
      ctx.rotate(rotRef.current);
      ctx.scale(offsetScale, offsetScale);
      ctx.fill();
      ctx.restore();
    }
  }, [effectiveDpr, effectiveSliceCap, offsetScale, radiusMultiplier, slices, zoom]);

  const imageSrc = typeof image === "string" ? image : image?.src || DEFAULT_IMAGE;

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.loading = "eager";
    img.onload = () => {
      imgRef.current = img;
      imgSizeRef.current = { w: img.width, h: img.height };
      patternValidRef.current = false;
      draw();
    };
    img.onerror = () => {
      imgRef.current = null;
      imgSizeRef.current = null;
      patternValidRef.current = false;
    };
    img.src = imageSrc;
  }, [imageSrc, draw]);

  const updateTargetsFromPointer = useCallback(
    (clientX, clientY) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = clamp((clientX - rect.left) / rect.width, 0, 1);
      const y = clamp((clientY - rect.top) / rect.height, 0, 1);
      const hx = x - 0.1;
      const hy = y - 0.1;
      const radius = (Math.sqrt(rect.width * rect.width + rect.height * rect.height) / 2) * radiusMultiplier;
      targetXRef.current = hx * radius * -0.8 * hoverMoveAmount;
      targetYRef.current = hy * radius * 0.8 * hoverMoveAmount;
    },
    [hoverMoveAmount, radiusMultiplier]
  );

  const pointerQueuedRef = useRef(false);
  const pointerLastRef = useRef(null);
  const lastPointerTRef = useRef(0);
  const pointerThrottleMs = useMemo(() => {
    if (isSafariLike) return 50;
    return effectiveMaxFps <= 30 ? 33 : effectiveMaxFps <= 45 ? 22 : 16;
  }, [effectiveMaxFps, isSafariLike]);

  const tick = useCallback(
    (t) => {
      rafRef.current = null;
      if (!inView || !allowMotion) return;
      const minDt = 1000 / Math.max(1, effectiveMaxFps);
      if (t - lastTRef.current < minDt) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      lastTRef.current = t;
      if (effectiveIdleEnabled && !hoveringRef.current) {
        idleTRef.current += 0.01 * Math.max(0.001, idleSpeed);
        const it = idleTRef.current;
        targetXRef.current = Math.sin(it) * idleMoveAmount;
        targetYRef.current = Math.cos(it * 0.7) * idleMoveAmount;
      }
      if (effectiveRotationSpeed !== 0) {
        rotRef.current -= effectiveRotationSpeed;
      }
      const e = clamp(ease, 1e-4, 0.2);
      const dx = targetXRef.current - txRef.current;
      const dy = targetYRef.current - tyRef.current;
      txRef.current += dx * e;
      tyRef.current += dy * e;
      draw();
      const settled = Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05;
      const needsContinuous = effectiveIdleEnabled || Math.abs(effectiveRotationSpeed) > 0;
      const needsHover = hoveringRef.current && !settled;
      if (needsContinuous || needsHover) {
        rafRef.current = requestAnimationFrame(tick);
      }
    },
    [allowMotion, draw, ease, effectiveIdleEnabled, effectiveMaxFps, effectiveRotationSpeed, idleMoveAmount, idleSpeed, inView]
  );

  const requestLoop = useCallback(() => {
    if (typeof window === "undefined" || !allowMotion || !inView) return;
    if (rafRef.current != null) return;
    lastTRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);
  }, [allowMotion, inView, tick]);

  const onPointerMove = useCallback(
    (e) => {
      if (!allowMotion) return;
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      pointerLastRef.current = { x: e.clientX, y: e.clientY };
      if (now - lastPointerTRef.current < pointerThrottleMs) {
        if (pointerQueuedRef.current) return;
        pointerQueuedRef.current = true;
        requestAnimationFrame(() => {
          pointerQueuedRef.current = false;
          const last = pointerLastRef.current;
          if (!last) return;
          lastPointerTRef.current = typeof performance !== "undefined" ? performance.now() : Date.now();
          updateTargetsFromPointer(last.x, last.y);
          requestLoop();
        });
        return;
      }
      lastPointerTRef.current = now;
      updateTargetsFromPointer(e.clientX, e.clientY);
      requestLoop();
    },
    [allowMotion, pointerThrottleMs, requestLoop, updateTargetsFromPointer]
  );

  const onPointerEnter = useCallback(() => {
    hoveringRef.current = true;
    requestLoop();
  }, [requestLoop]);

  const onPointerLeave = useCallback(() => {
    hoveringRef.current = false;
    requestLoop();
  }, [requestLoop]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    if (!inView || !allowMotion) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      return undefined;
    }
    const needsContinuous = effectiveIdleEnabled || Math.abs(effectiveRotationSpeed) > 0;
    if (needsContinuous) {
      requestLoop();
    } else {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      draw();
    }
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [allowMotion, draw, effectiveIdleEnabled, effectiveRotationSpeed, inView, requestLoop]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    resizeCanvas();
    draw();
    const ro = new ResizeObserver(() => {
      resizeCanvas();
      draw();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [resizeCanvas, draw]);

  const wrapperStyle = useMemo(
    () => ({
      ...style,
      position: "relative",
      width: "100%",
      height: "100%",
      overflow: "hidden",
      background: "#09090b",
      userSelect: "none",
      WebkitUserSelect: "none",
      touchAction: "none",
    }),
    [style]
  );

  return (
    <div
      ref={containerRef}
      style={wrapperStyle}
      aria-label="Kaleidoscope"
      onPointerMove={onPointerMove}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />
    </div>
  );
}
