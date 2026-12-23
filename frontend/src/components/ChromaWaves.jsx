import { useEffect, useRef } from "react";

function hexToRgb(hex) {
  const clean = String(hex || "#ffffff").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [1, 1, 1];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uGlow;
uniform vec3 uBg;
uniform float uFreq;
uniform float uAmp;
uniform float uDistortion;
uniform float uChroma;
uniform float uNoise;
uniform float uFlatness;
uniform float uOpacity;
uniform vec2 uMouse;
uniform float uMouseActive;
uniform float uCursorStrength;
uniform float uCursorRadius;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

float waveField(vec2 p, float t) {
  float n1 = fbm(p * 1.15 + vec2(t * 0.28, -t * 0.21));
  float n2 = fbm(p * 1.85 + vec2(-t * 0.19, t * 0.24) + n1 * 0.65);
  vec2 warped = p + vec2(n1 - 0.5, n2 - 0.5) * uDistortion;
  float r = length(warped) * (1.2 + uFreq * 3.8);
  float phase = r - t * 1.35 + (n2 - 0.5) * (1.5 + uAmp * 2.0);
  float s = 0.5 + 0.5 * sin(phase);
  // Flatten crests smoothly as uFlatness increases
  float shaped = pow(s, 1.0 / (1.0 + uFlatness * 0.45));
  return smoothstep(0.18, 0.96, shaped);
}

void main() {
  vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
  vec2 p = (vUv - 0.5) * aspect * 2.0;

  // Soft magnifying prism lens around pointer
  float cursorBoost = 0.0;
  if (uMouseActive > 0.01) {
    vec2 m = (uMouse - 0.5) * aspect * 2.0;
    vec2 d = p - m;
    float radiusNorm = (uCursorRadius / max(uRes.y, 1.0)) * 2.0;
    float dist = length(d);
    float falloff = exp(-(dist * dist) / max(radiusNorm * radiusNorm * 0.45, 0.001)) * uMouseActive;
    p -= d * (0.22 * uCursorStrength * falloff);
    cursorBoost = falloff * 0.28 * uCursorStrength;
  }

  float shift = uChroma * 0.032 * (1.0 + cursorBoost * 1.5);
  vec2 dispDir = normalize(p + vec2(0.0001));

  float wR = waveField(p + dispDir * shift, uTime);
  float wG = waveField(p, uTime);
  float wB = waveField(p - dispDir * shift, uTime);

  vec3 crestR = mix(uBg, uGlow, smoothstep(0.0, 0.68, wR));
  crestR = mix(crestR, uColor, smoothstep(0.55, 1.0, wR));

  vec3 crestG = mix(uBg, uGlow, smoothstep(0.0, 0.68, wG));
  crestG = mix(crestG, uColor, smoothstep(0.55, 1.0, wG));

  vec3 crestB = mix(uBg, uGlow, smoothstep(0.0, 0.68, wB));
  crestB = mix(crestB, uColor, smoothstep(0.55, 1.0, wB));

  vec3 col = vec3(crestR.r, crestG.g, crestB.b);
  col += uColor * cursorBoost * 0.35;

  // Fine editorial film grain
  float g = (hash21(gl_FragCoord.xy + fract(uTime * 17.0) * 100.0) - 0.5) * uNoise;
  col = clamp(col + g, 0.0, 1.0);

  gl_FragColor = vec4(col, uOpacity);
}
`;

/**
 * ReactBits-inspired Chroma Waves WebGL shader:
 * broad velvety wave crests with chromatic dispersion, film grain, and cursor prism lens.
 */
export default function ChromaWaves({
  color = "#FFF5F0",
  glowColor = "#FF6A2B",
  backgroundColor = "#08070C",
  speed = 0.5,
  waveFrequency = 0.2,
  waveAmplitude = 0.3,
  distortion = 1.5,
  chromaShift = 0.25,
  noiseLevel = 0.1,
  flatness = 1.0,
  opacity = 1.0,
  cursorInteraction = true,
  cursorStrength = 1.0,
  cursorRadius = 200,
  className = "",
  style,
}) {
  const canvasRef = useRef(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) return undefined;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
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
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uColor = gl.getUniformLocation(prog, "uColor");
    const uGlow = gl.getUniformLocation(prog, "uGlow");
    const uBg = gl.getUniformLocation(prog, "uBg");
    const uFreq = gl.getUniformLocation(prog, "uFreq");
    const uAmp = gl.getUniformLocation(prog, "uAmp");
    const uDistortion = gl.getUniformLocation(prog, "uDistortion");
    const uChroma = gl.getUniformLocation(prog, "uChroma");
    const uNoise = gl.getUniformLocation(prog, "uNoise");
    const uFlatness = gl.getUniformLocation(prog, "uFlatness");
    const uOpacity = gl.getUniformLocation(prog, "uOpacity");
    const uMouse = gl.getUniformLocation(prog, "uMouse");
    const uMouseActive = gl.getUniformLocation(prog, "uMouseActive");
    const uCursorStrength = gl.getUniformLocation(prog, "uCursorStrength");
    const uCursorRadius = gl.getUniformLocation(prog, "uCursorRadius");

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onMove = (e) => {
      if (!cursorInteraction) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.x = (e.clientX - rect.left) / rect.width;
      pointerRef.current.y = 1 - (e.clientY - rect.top) / rect.height;
      pointerRef.current.active = 1;
    };
    const onLeave = () => {
      pointerRef.current.active = 0;
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cMain = hexToRgb(color);
    const cGlow = hexToRgb(glowColor);
    const cBg = hexToRgb(backgroundColor);

    let raf = 0;
    let start = performance.now();
    let smoothActive = 0;

    const render = (now) => {
      const elapsed = reduced ? 0 : ((now - start) / 1000) * speed;
      smoothActive += (pointerRef.current.active - smoothActive) * 0.08;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform3f(uColor, cMain[0], cMain[1], cMain[2]);
      gl.uniform3f(uGlow, cGlow[0], cGlow[1], cGlow[2]);
      gl.uniform3f(uBg, cBg[0], cBg[1], cBg[2]);
      gl.uniform1f(uFreq, waveFrequency);
      gl.uniform1f(uAmp, waveAmplitude);
      gl.uniform1f(uDistortion, distortion);
      gl.uniform1f(uChroma, chromaShift);
      gl.uniform1f(uNoise, noiseLevel);
      gl.uniform1f(uFlatness, flatness);
      gl.uniform1f(uOpacity, opacity);
      gl.uniform2f(uMouse, pointerRef.current.x, pointerRef.current.y);
      gl.uniform1f(uMouseActive, smoothActive);
      gl.uniform1f(uCursorStrength, cursorStrength);
      gl.uniform1f(uCursorRadius, cursorRadius);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!reduced) raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [
    color, glowColor, backgroundColor, speed, waveFrequency, waveAmplitude,
    distortion, chromaShift, noiseLevel, flatness, opacity,
    cursorInteraction, cursorStrength, cursorRadius,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: "100%", height: "100%", display: "block", ...style }}
      aria-hidden="true"
    />
  );
}
