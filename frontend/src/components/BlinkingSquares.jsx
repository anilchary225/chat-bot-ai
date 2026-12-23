import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec2 v_uv;

uniform vec2 u_res;
uniform float u_time;
uniform float u_gridSize;
uniform float u_squareSize;
uniform float u_fadeStart;
uniform float u_fadeEnd;
uniform float u_falloff;
uniform float u_minBrightness;
uniform float u_twinkleSpeed;
uniform float u_twinkleStrength;
uniform float u_intensity;
uniform float u_opacity;
uniform int u_direction; // 0=right, 1=left, 2=top, 3=bottom
uniform vec3 u_squareColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  float longAxis = max(u_res.x, u_res.y);
  float cellPx = longAxis / max(u_gridSize, 1.0);
  vec2 px = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);

  vec2 cell = floor(px / cellPx);
  vec2 local = fract(px / cellPx);

  float margin = (1.0 - clamp(u_squareSize, 0.05, 0.98)) * 0.5;
  if (
    local.x < margin || local.x > 1.0 - margin ||
    local.y < margin || local.y > 1.0 - margin
  ) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float tDir = v_uv.x;
  if (u_direction == 1) tDir = 1.0 - v_uv.x;
  else if (u_direction == 2) tDir = v_uv.y; // top: v_uv.y=1 at top -> 0 at bottom
  else if (u_direction == 3) tDir = 1.0 - v_uv.y;

  float span = max(u_fadeEnd - u_fadeStart, 0.0001);
  float density = clamp((tDir - u_fadeStart) / span, 0.0, 1.0);
  density = pow(density, max(u_falloff, 0.01));

  float rOcc = hash12(cell + vec2(17.3, 41.9));
  if (rOcc > density) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float rBase = hash12(cell + vec2(93.1, 11.7));
  float rPhase = hash12(cell + vec2(5.4, 77.2)) * 6.2831853;
  float rFreq = 0.7 + hash12(cell + vec2(31.8, 64.1)) * 0.6;

  float baseBright = mix(u_minBrightness, 1.0, rBase);
  float wave = 0.5 + 0.5 * sin(u_time * u_twinkleSpeed * rFreq * 2.5 + rPhase);
  float twinkle = mix(1.0, wave, u_twinkleStrength);

  float alpha = clamp(baseBright * twinkle * u_intensity * u_opacity, 0.0, 1.0);
  vec3 shineColor = mix(u_squareColor, vec3(1.0, 0.78, 0.58), smoothstep(0.65, 1.0, wave) * 0.45);
  gl_FragColor = vec4(shineColor * alpha, alpha);
}
`;

function hexToVec3(hex) {
  const clean = (hex || "#ffffff").replace("#", "");
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.padEnd(6, "f");
  const num = parseInt(full, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

const DIR_MAP = { right: 0, left: 1, top: 2, bottom: 3 };

/**
 * WebGL `blinking-squares-tw` background matching the 14-prop React Bits Pro API:
 * sparse occupancy-density falloff, zero unlit outlines, and smooth per-cell twinkle.
 */
export default function BlinkingSquares({
  direction = "top",
  gridSize = 76,
  squareSize = 0.57,
  fadeStart,
  fadeEnd = 1,
  falloff = 1.35,
  minBrightness = 0.55,
  twinkleSpeed = 1.4,
  twinkleStrength = 0.94,
  intensity = 1.15,
  opacity = 1,
  squareColor,
  backgroundColor,
  dpr = 1.5,
  className = "",
}) {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();
  const [isDark, setIsDark] = useState(() => document.documentElement.dataset.theme === "dark");
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false
  );

  useEffect(() => {
    const sync = () => setIsDark(document.documentElement.dataset.theme === "dark");
    window.addEventListener("zenoxi:theme-change", sync);
    const mq = window.matchMedia("(max-width: 768px)");
    const onMq = (e) => setIsMobile(e.matches);
    mq.addEventListener("change", onMq);
    return () => {
      window.removeEventListener("zenoxi:theme-change", sync);
      mq.removeEventListener("change", onMq);
    };
  }, []);

  const resolvedFadeStart = fadeStart ?? (isMobile ? 0.68 : 0.66);
  const resolvedSquareColor = squareColor ?? "#ff6a2b";
  const resolvedBg = backgroundColor ?? (isDark ? "#09090b" : "#ffffff");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return undefined;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uGridSize = gl.getUniformLocation(prog, "u_gridSize");
    const uSquareSize = gl.getUniformLocation(prog, "u_squareSize");
    const uFadeStart = gl.getUniformLocation(prog, "u_fadeStart");
    const uFadeEnd = gl.getUniformLocation(prog, "u_fadeEnd");
    const uFalloff = gl.getUniformLocation(prog, "u_falloff");
    const uMinBright = gl.getUniformLocation(prog, "u_minBrightness");
    const uTwinkleSpeed = gl.getUniformLocation(prog, "u_twinkleSpeed");
    const uTwinkleStrength = gl.getUniformLocation(prog, "u_twinkleStrength");
    const uIntensity = gl.getUniformLocation(prog, "u_intensity");
    const uOpacity = gl.getUniformLocation(prog, "u_opacity");
    const uDirection = gl.getUniformLocation(prog, "u_direction");
    const uSquareColor = gl.getUniformLocation(prog, "u_squareColor");

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, dpr);
      const w = Math.max(1, Math.floor((rect?.width || window.innerWidth) * ratio));
      const h = Math.max(1, Math.floor((rect?.height || window.innerHeight) * ratio));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
    };

    resize();
    window.addEventListener("resize", resize);

    const [r, g, b] = hexToVec3(resolvedSquareColor);
    gl.uniform1f(uGridSize, gridSize);
    gl.uniform1f(uSquareSize, squareSize);
    gl.uniform1f(uFadeStart, resolvedFadeStart);
    gl.uniform1f(uFadeEnd, fadeEnd);
    gl.uniform1f(uFalloff, falloff);
    gl.uniform1f(uMinBright, minBrightness);
    gl.uniform1f(uTwinkleSpeed, twinkleSpeed);
    gl.uniform1f(uTwinkleStrength, twinkleStrength);
    gl.uniform1f(uIntensity, intensity);
    gl.uniform1f(uOpacity, opacity);
    gl.uniform1i(uDirection, DIR_MAP[direction] ?? 2);
    gl.uniform3f(uSquareColor, r, g, b);

    let rafId = 0;
    const start = performance.now();
    const HOLD_SEC = 0.25;
    const RETRACT_SEC = 1.15;

    const render = (now) => {
      const elapsed = (now - start) * 0.001;
      const t = reduce ? 1 : Math.min(1, Math.max(0, elapsed - HOLD_SEC) / RETRACT_SEC);
      const eased = 1 - Math.pow(1 - t, 3);
      const animatedFadeStart = 0.25 + (resolvedFadeStart - 0.25) * eased;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uFadeStart, animatedFadeStart);
      gl.uniform1f(uTime, reduce ? 0 : elapsed);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!reduce) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [
    direction,
    gridSize,
    squareSize,
    resolvedFadeStart,
    fadeEnd,
    falloff,
    minBrightness,
    twinkleSpeed,
    twinkleStrength,
    intensity,
    opacity,
    resolvedSquareColor,
    dpr,
    reduce,
  ]);

  return (
    <div
      className={`blinking-squares-bg ${className}`}
      style={{ backgroundColor: resolvedBg }}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="blinking-squares-canvas" />
    </div>
  );
}
