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
uniform vec3 uPanel;
uniform vec3 uAccent;
uniform vec3 uEdge;
uniform vec3 uBg;
uniform float uDensity;
uniform float uDrift;
uniform float uSeam;
uniform float uEdgeStrength;
uniform float uGlow;
uniform float uAmbient;
uniform float uSweep;
uniform float uSweepAngle;
uniform float uSweepScale;
uniform float uSweepSpeed;
uniform float uRelief;
uniform float uGrain;
uniform float uVignette;
uniform float uOpacity;
uniform vec2 uMouse;
uniform float uMouseActive;
uniform float uCursorGlow;
uniform float uCursorRadius;

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

// 3-axis (60/120 deg) faceted distance metric for interlocking tech panels
float facetDist(vec2 d) {
  float a1 = abs(d.x);
  float a2 = abs(d.x * 0.5 + d.y * 0.8660254);
  float a3 = abs(d.x * 0.5 - d.y * 0.8660254);
  return max(a1, max(a2, a3));
}

void main() {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 p = vec2(vUv.x * aspect, vUv.y) * uDensity;
  vec2 n = floor(p);
  vec2 f = fract(p);

  float d1 = 8.0;
  float d2 = 8.0;
  vec2 bestCell = vec2(0.0);
  vec2 bestVec = vec2(0.0);

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 rnd = hash22(n + g);
      vec2 o = 0.5 + uDrift * 1.8 * sin(uTime * 0.85 + 6.28318 * rnd);
      vec2 r = g + o - f;
      float d = facetDist(r);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        bestCell = n + g;
        bestVec = r;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }

  // Distance to polygonal seam
  float edgeDist = (d2 - d1);
  float seamPx = (uSeam / max(uRes.y, 1.0)) * uDensity * 2.2;
  float seamMask = 1.0 - smoothstep(seamPx * 0.4, seamPx * 1.4, edgeDist);
  float glowMask = exp(-edgeDist * 14.0) * uGlow;

  // Moving diagonal light sweep across panels
  vec2 sweepDir = vec2(cos(uSweepAngle), sin(uSweepAngle));
  vec2 cellPos = bestCell / max(uSweepScale, 0.2);
  float sweepWave = 0.5 + 0.5 * sin(dot(cellPos, sweepDir) * 1.45 - uTime * (1.2 + uSweepSpeed * 2.2));
  float panelLit = pow(sweepWave, 2.4) * uSweep;

  // Cursor illumination
  float cursorLit = 0.0;
  if (uMouseActive > 0.01) {
    vec2 mPos = vec2(uMouse.x * aspect, uMouse.y) * uDensity;
    float cDist = length((bestCell + 0.5) - mPos) / uDensity;
    cursorLit = exp(-(cDist * cDist) / max(uCursorRadius * uCursorRadius * 0.65, 0.001)) * uCursorGlow * uMouseActive;
  }

  // 3D beveled relief shading across each panel face
  float relief = dot(normalize(bestVec + vec2(0.0001)), normalize(vec2(-0.6, 0.8))) * uRelief * 0.35;
  float totalLit = clamp(uAmbient + panelLit + cursorLit + relief, 0.0, 1.0);

  vec3 panelCol = mix(uPanel, uAccent, smoothstep(0.08, 0.92, totalLit));
  vec3 col = mix(panelCol, uBg, seamMask * 0.72);
  col += uEdge * (seamMask * uEdgeStrength * (0.45 + totalLit * 0.65) + glowMask * (0.6 + cursorLit));

  // Vignette & subtle animated grain
  float vig = length(vUv - 0.5) * 1.414;
  col *= 1.0 - vig * vig * uVignette;

  float g = (hash21(gl_FragCoord.xy + fract(uTime * 24.0) * 100.0) - 0.5) * uGrain;
  col = clamp(col + g, 0.0, 1.0);

  gl_FragColor = vec4(col, uOpacity);
}
`;

/**
 * ReactBits-inspired Tech Wall WebGL shader:
 * interlocking faceted panels with diagonal light sweep, glowing seams, relief shading, and cursor glow.
 */
export default function TechWall({
  panelColor = "#1B1210",
  accentColor = "#FF6A2B",
  edgeColor = "#FFB088",
  backgroundColor = "#0A0A0A",
  speed = 1.0,
  density = 5.0,
  drift = 0.11,
  seam = 1.3,
  edgeStrength = 1.1,
  glow = 0.14,
  ambient = 0.16,
  sweep = 0.75,
  sweepAngle = 0.9,
  sweepScale = 1.2,
  sweepSpeed = 0.45,
  relief = 0.3,
  grain = 0.04,
  vignette = 0.25,
  opacity = 1.0,
  cursorInteraction = true,
  cursorGlow = 0.45,
  cursorRadius = 0.28,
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

    const u = (name) => gl.getUniformLocation(prog, name);
    const uRes = u("uRes");
    const uTime = u("uTime");
    const uPanel = u("uPanel");
    const uAccent = u("uAccent");
    const uEdge = u("uEdge");
    const uBg = u("uBg");
    const uDensity = u("uDensity");
    const uDrift = u("uDrift");
    const uSeam = u("uSeam");
    const uEdgeStrength = u("uEdgeStrength");
    const uGlow = u("uGlow");
    const uAmbient = u("uAmbient");
    const uSweep = u("uSweep");
    const uSweepAngle = u("uSweepAngle");
    const uSweepScale = u("uSweepScale");
    const uSweepSpeed = u("uSweepSpeed");
    const uRelief = u("uRelief");
    const uGrain = u("uGrain");
    const uVignette = u("uVignette");
    const uOpacity = u("uOpacity");
    const uMouse = u("uMouse");
    const uMouseActive = u("uMouseActive");
    const uCursorGlow = u("uCursorGlow");
    const uCursorRadius = u("uCursorRadius");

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
    const cPanel = hexToRgb(panelColor);
    const cAccent = hexToRgb(accentColor);
    const cEdge = hexToRgb(edgeColor);
    const cBg = hexToRgb(backgroundColor);

    let raf = 0;
    const start = performance.now();
    let smoothActive = 0;

    const render = (now) => {
      const elapsed = reduced ? 0 : ((now - start) / 1000) * speed;
      smoothActive += (pointerRef.current.active - smoothActive) * 0.08;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform3f(uPanel, cPanel[0], cPanel[1], cPanel[2]);
      gl.uniform3f(uAccent, cAccent[0], cAccent[1], cAccent[2]);
      gl.uniform3f(uEdge, cEdge[0], cEdge[1], cEdge[2]);
      gl.uniform3f(uBg, cBg[0], cBg[1], cBg[2]);
      gl.uniform1f(uDensity, density);
      gl.uniform1f(uDrift, drift);
      gl.uniform1f(uSeam, seam);
      gl.uniform1f(uEdgeStrength, edgeStrength);
      gl.uniform1f(uGlow, glow);
      gl.uniform1f(uAmbient, ambient);
      gl.uniform1f(uSweep, sweep);
      gl.uniform1f(uSweepAngle, sweepAngle);
      gl.uniform1f(uSweepScale, sweepScale);
      gl.uniform1f(uSweepSpeed, sweepSpeed);
      gl.uniform1f(uRelief, relief);
      gl.uniform1f(uGrain, grain);
      gl.uniform1f(uVignette, vignette);
      gl.uniform1f(uOpacity, opacity);
      gl.uniform2f(uMouse, pointerRef.current.x, pointerRef.current.y);
      gl.uniform1f(uMouseActive, smoothActive);
      gl.uniform1f(uCursorGlow, cursorGlow);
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
    panelColor, accentColor, edgeColor, backgroundColor, speed, density,
    drift, seam, edgeStrength, glow, ambient, sweep, sweepAngle, sweepScale,
    sweepSpeed, relief, grain, vignette, opacity, cursorInteraction,
    cursorGlow, cursorRadius,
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
