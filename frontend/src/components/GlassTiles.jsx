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
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uBg;
uniform float uDensity;
uniform float uWarp;
uniform float uSharpness;
uniform float uSpread;
uniform float uCorner;
uniform float uSeam;
uniform float uGrain;
uniform float uCursorLight;
uniform float uOpacity;
uniform vec2 uMouse;
uniform float uMouseActive;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float causticField(vec2 p, float t) {
  float sum = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float ang = fi * 1.0471975 + 0.35;
    vec2 dir = vec2(cos(ang), sin(ang));
    float freq = 3.2 + fi * 0.85;
    float ph = t * (0.9 + fi * 0.14) + fi * 1.7;
    sum += sin(dot(p, dir) * freq - ph);
  }
  float norm = 0.5 + 0.5 * (sum / 6.0);
  // Folded caustic bands
  float fold = 1.0 - abs(sin(norm * 3.14159265 * 2.0));
  return pow(clamp(fold, 0.0, 1.0), max(uSharpness, 0.5));
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 gridUv = vec2(vUv.x * aspect, vUv.y) * uDensity;
  vec2 cellId = floor(gridUv);
  vec2 tileUv = fract(gridUv);

  // Rounded-square SDF mask with crisp dark seams
  vec2 centered = tileUv - 0.5;
  float halfSize = 0.5 - uSeam;
  float d = sdRoundedBox(centered, vec2(halfSize), uCorner);
  float mask = 1.0 - smoothstep(-0.008, 0.008, d);

  // Refract toward bottom-left interior rim of each tile (signature glass-block bevel)
  vec2 inv = 1.0 - tileUv;
  vec2 bevelWarp = inv * inv * uWarp;
  vec2 refracted = (cellId + tileUv - bevelWarp) / uDensity;

  // Extra caustic light around hovered tiles
  float cursorBoost = 0.0;
  if (uMouseActive > 0.01) {
    vec2 mouseGrid = vec2(uMouse.x * aspect, uMouse.y) * uDensity;
    vec2 tileCenter = cellId + 0.5;
    float tileDist = length(tileCenter - mouseGrid);
    cursorBoost = exp(-(tileDist * tileDist) * 0.65) * uCursorLight * uMouseActive;
  }

  float fR = causticField(refracted + vec2(uSpread * 0.02, 0.0), uTime);
  float fG = causticField(refracted, uTime);
  float fB = causticField(refracted - vec2(uSpread * 0.02, 0.0), uTime);

  // Add subtle bottom-left rim specular highlight inside each tile
  float rim = pow(clamp((inv.x + inv.y) * 0.5, 0.0, 1.0), 3.0) * 0.22;

  vec3 evalR = mix(uBg, uColorA, smoothstep(0.05, 0.62, fR + rim + cursorBoost));
  evalR = mix(evalR, uColorB, smoothstep(0.58, 1.0, fR + cursorBoost * 1.15));

  vec3 evalG = mix(uBg, uColorA, smoothstep(0.05, 0.62, fG + rim + cursorBoost));
  evalG = mix(evalG, uColorB, smoothstep(0.58, 1.0, fG + cursorBoost * 1.15));

  vec3 evalB = mix(uBg, uColorA, smoothstep(0.05, 0.62, fB + rim + cursorBoost));
  evalB = mix(evalB, uColorB, smoothstep(0.58, 1.0, fB + cursorBoost * 1.15));

  vec3 tileCol = vec3(evalR.r, evalG.g, evalB.b);
  vec3 col = mix(uBg, tileCol, mask);

  // Static subtle grain in colored transitions
  float g = (hash21(gl_FragCoord.xy) - 0.5) * uGrain;
  col = clamp(col + g, 0.0, 1.0);

  gl_FragColor = vec4(col, uOpacity);
}
`;

/**
 * ReactBits-inspired Glass Tiles WebGL shader:
 * stationary rounded-square glass blocks refracting animated caustic waves toward bottom-left rims.
 */
export default function GlassTiles({
  colorA = "#C2410C",
  colorB = "#FFD6C2",
  backgroundColor = "#0A0A0A",
  tileDensity = 4,
  warpStrength = 0.33,
  bandSharpness = 3,
  chromaticSpread = 0,
  cornerRadius = 0.07,
  seamWidth = 0.012,
  speed = 0.34,
  grain = 0.04,
  cursorLight = 0.35,
  opacity = 1,
  cursorInteraction = true,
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
    const uColorA = gl.getUniformLocation(prog, "uColorA");
    const uColorB = gl.getUniformLocation(prog, "uColorB");
    const uBg = gl.getUniformLocation(prog, "uBg");
    const uDensity = gl.getUniformLocation(prog, "uDensity");
    const uWarp = gl.getUniformLocation(prog, "uWarp");
    const uSharpness = gl.getUniformLocation(prog, "uSharpness");
    const uSpread = gl.getUniformLocation(prog, "uSpread");
    const uCorner = gl.getUniformLocation(prog, "uCorner");
    const uSeam = gl.getUniformLocation(prog, "uSeam");
    const uGrain = gl.getUniformLocation(prog, "uGrain");
    const uCursorLight = gl.getUniformLocation(prog, "uCursorLight");
    const uOpacity = gl.getUniformLocation(prog, "uOpacity");
    const uMouse = gl.getUniformLocation(prog, "uMouse");
    const uMouseActive = gl.getUniformLocation(prog, "uMouseActive");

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
    const cA = hexToRgb(colorA);
    const cB = hexToRgb(colorB);
    const cBg = hexToRgb(backgroundColor);

    let raf = 0;
    let start = performance.now();
    let smoothActive = 0;

    const render = (now) => {
      const elapsed = reduced ? 0 : ((now - start) / 1000) * speed;
      smoothActive += (pointerRef.current.active - smoothActive) * 0.08;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform3f(uColorA, cA[0], cA[1], cA[2]);
      gl.uniform3f(uColorB, cB[0], cB[1], cB[2]);
      gl.uniform3f(uBg, cBg[0], cBg[1], cBg[2]);
      gl.uniform1f(uDensity, tileDensity);
      gl.uniform1f(uWarp, warpStrength);
      gl.uniform1f(uSharpness, bandSharpness);
      gl.uniform1f(uSpread, chromaticSpread);
      gl.uniform1f(uCorner, cornerRadius);
      gl.uniform1f(uSeam, seamWidth);
      gl.uniform1f(uGrain, grain);
      gl.uniform1f(uCursorLight, cursorLight);
      gl.uniform1f(uOpacity, opacity);
      gl.uniform2f(uMouse, pointerRef.current.x, pointerRef.current.y);
      gl.uniform1f(uMouseActive, smoothActive);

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
    colorA, colorB, backgroundColor, tileDensity, warpStrength, bandSharpness,
    chromaticSpread, cornerRadius, seamWidth, speed, grain, cursorLight,
    opacity, cursorInteraction,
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
