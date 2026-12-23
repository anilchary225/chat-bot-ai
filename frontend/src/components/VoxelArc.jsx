import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

const VERT_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision highp float;
  varying vec2 v_uv;

  uniform vec2 u_res;
  uniform float u_time;
  uniform float u_horizon;
  uniform float u_curvature;
  uniform vec3 u_color;
  uniform vec3 u_accent;
  uniform vec3 u_bg;
  uniform vec2 u_mouse;
  uniform float u_mouseActive;
  uniform vec4 u_ripple; // xy = uv, z = age, w = active

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float waveHeight(vec2 xz, float t) {
    float w = 0.0;
    w += sin(xz.x * 0.55 + t * 0.95) * cos(xz.y * 0.42 - t * 0.65) * 0.52;
    w += sin(xz.x * 1.15 - xz.y * 0.72 + t * 0.78) * 0.28;
    w += cos(xz.x * 0.35 + xz.y * 1.1 - t * 0.52) * 0.24;
    w += sin(xz.x * 2.1 + xz.y * 1.6 + t * 1.15) * 0.08;
    return w;
  }

  float roundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 uv = v_uv;
    float aspect = u_res.x / max(u_res.y, 1.0);

    // Horizon line (v_uv.y = 0 is bottom, 1 is top)
    float baseHorizon = 1.0 - u_horizon;
    float nx = (uv.x - 0.5) * 2.0;
    float horizonY = baseHorizon - (nx * nx) * 0.14 * u_curvature;

    // Atmospheric sky + horizon haze
    vec3 col = u_bg;
    float distAbove = max(0.0, uv.y - horizonY);
    float centerFocus = exp(-nx * nx * 1.65);
    float skyHaze = exp(-distAbove * 5.8) * (0.28 + 0.52 * centerFocus);
    col += mix(u_color, u_accent, 0.55 * centerFocus) * skyHaze * 0.55;

    // Perspective ground plane below curved horizon
    if (uv.y < horizonY + 0.04) {
      float depth = max(0.004, horizonY - uv.y + 0.012);
      float z = 0.32 / depth;
      float x = (uv.x - 0.5) * aspect * z;

      vec2 planeXZ = vec2(x, z);
      float h = waveHeight(planeXZ, u_time);

      // Pointer wake
      if (u_mouseActive > 0.5) {
        float md = length((uv - u_mouse) * vec2(aspect, 1.0));
        h += exp(-md * md * 28.0) * 0.45;
      }

      // Click concentric ripple
      if (u_ripple.w > 0.5) {
        float rd = length((uv - u_ripple.xy) * vec2(aspect, 1.0));
        float ring = rd - u_ripple.z * 0.48;
        float fade = max(0.0, 1.0 - u_ripple.z / 2.2);
        h += exp(-ring * ring * 180.0) * sin(ring * 24.0) * fade * 0.55;
      }

      // Displace apparent screen y by wave height
      float dispY = uv.y + h * 0.055 / (1.0 + z * 0.26);

      if (dispY < horizonY + 0.008) {
        float d2 = max(0.004, horizonY - dispY + 0.012);
        float z2 = 0.32 / d2;
        float x2 = (uv.x - 0.5) * aspect * z2;
        vec2 gridCoord = vec2(x2, z2) * 16.5;

        // Compute surface normal via finite differences for crisp crest/trough shading
        float eps = 0.14;
        float hx = waveHeight(vec2(x2 + eps, z2), u_time) - waveHeight(vec2(x2 - eps, z2), u_time);
        float hz = waveHeight(vec2(x2, z2 + eps), u_time) - waveHeight(vec2(x2, z2 - eps), u_time);
        vec3 normal = normalize(vec3(-hx * 2.2, 1.0, -hz * 1.9));
        vec3 lightDir = normalize(vec3(0.08, 0.52, 0.85));
        float diff = max(0.0, dot(normal, lightDir));

        // Crest highlight & deep trough shadow
        float hFinal = waveHeight(vec2(x2, z2), u_time);
        float crest = smoothstep(-0.35, 0.72, hFinal);
        float shade = pow(crest, 1.45) * (0.45 + 0.75 * diff);

        // Voxel square grid mask (fades smoothly into luminous bands near horizon)
        vec2 cellUV = fract(gridCoord) - 0.5;
        float boxDist = roundedBox(cellUV, vec2(0.36), 0.09);
        float softness = 0.06 + smoothstep(3.5, 18.0, z2) * 0.28;
        float voxelMask = 1.0 - smoothstep(-softness, softness, boxDist);
        float farBlend = smoothstep(7.0, 24.0, z2);
        voxelMask = mix(voxelMask, 0.82, farBlend * 0.72);

        // Color ramp: deep dark troughs -> #5227FF slopes -> #B19EEF / white crests
        vec3 voxelCol = mix(u_bg, u_color, smoothstep(0.04, 0.52, shade));
        voxelCol = mix(voxelCol, u_accent, smoothstep(0.45, 0.92, shade));
        voxelCol = mix(voxelCol, vec3(0.96, 0.94, 1.0), smoothstep(0.86, 1.15, shade) * 0.65);

        // Edge vignette + horizon bloom
        float edgeVignette = smoothstep(1.22, 0.28, abs(nx));
        float horizonRidge = exp(-pow((horizonY - dispY) * 26.0, 2.0)) * (0.35 + 0.65 * centerFocus);

        vec3 seaCol = voxelCol * voxelMask * (0.32 + 0.68 * edgeVignette);
        seaCol += mix(u_color, u_accent, 0.75) * horizonRidge * 0.85;

        float blendMask = smoothstep(horizonY + 0.008, horizonY - 0.008, dispY);
        col = mix(col, max(col, seaCol), blendMask);
      }
    }

    // Subtle film grain (0.25)
    float grain = (hash(gl_FragCoord.xy + fract(u_time) * 100.0) - 0.5) * 0.032;
    col = clamp(col + grain, 0.0, 1.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function hexToNormRgb(hex) {
  const clean = (hex || "#5227FF").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.32, 0.15, 1.0];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

/**
 * Voxel Arc background (WebGL shader matching React Bits Pro voxel-arc-tw Horizon preset):
 * Dense perspective sea of rounded square voxels below a curved glowing horizon,
 * with strong crest-to-trough chiaroscuro lighting, horizon haze, pointer wake, and click ripples.
 */
export default function VoxelArc({
  color = "#5227FF",
  accent = "#B19EEF",
  backgroundColor = "#0A0A0A",
  horizon = 0.56,
  curvature = 0.5,
  speed = 0.5,
  className = "",
}) {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();
  const mouseRef = useRef({ x: 0.5, y: 0.5, active: 0 });
  const rippleRef = useRef({ x: 0.5, y: 0.5, age: 0, active: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
    if (!gl) return undefined;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uHorizon = gl.getUniformLocation(prog, "u_horizon");
    const uCurvature = gl.getUniformLocation(prog, "u_curvature");
    const uColor = gl.getUniformLocation(prog, "u_color");
    const uAccent = gl.getUniformLocation(prog, "u_accent");
    const uBg = gl.getUniformLocation(prog, "u_bg");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    const uMouseActive = gl.getUniformLocation(prog, "u_mouseActive");
    const uRipple = gl.getUniformLocation(prog, "u_ripple");

    const colorRgb = hexToNormRgb(color);
    const accentRgb = hexToNormRgb(accent);
    const bgRgb = hexToNormRgb(backgroundColor);

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    };

    resize();

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const render = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!reduce) elapsed += dt * speed;

      if (rippleRef.current.active) {
        rippleRef.current.age += dt;
        if (rippleRef.current.age > 2.2) rippleRef.current.active = 0;
      }

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uHorizon, horizon);
      gl.uniform1f(uCurvature, curvature);
      gl.uniform3fv(uColor, colorRgb);
      gl.uniform3fv(uAccent, accentRgb);
      gl.uniform3fv(uBg, bgRgb);
      gl.uniform2f(uMouse, mouseRef.current.x, mouseRef.current.y);
      gl.uniform1f(uMouseActive, mouseRef.current.active);
      gl.uniform4f(
        uRipple,
        rippleRef.current.x,
        rippleRef.current.y,
        rippleRef.current.age,
        rippleRef.current.active
      );

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reduce) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    const parent = canvas.parentElement;
    const onMove = (e) => {
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      mouseRef.current = {
        x: (e.clientX - rect.left) / Math.max(1, rect.width),
        y: 1 - (e.clientY - rect.top) / Math.max(1, rect.height),
        active: 1,
      };
    };
    const onLeave = () => {
      mouseRef.current.active = 0;
    };
    const onClick = (e) => {
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      rippleRef.current = {
        x: (e.clientX - rect.left) / Math.max(1, rect.width),
        y: 1 - (e.clientY - rect.top) / Math.max(1, rect.height),
        age: 0,
        active: 1,
      };
    };

    window.addEventListener("resize", resize);
    parent?.addEventListener("pointermove", onMove, { passive: true });
    parent?.addEventListener("pointerleave", onLeave);
    parent?.addEventListener("click", onClick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      parent?.removeEventListener("pointermove", onMove);
      parent?.removeEventListener("pointerleave", onLeave);
      parent?.removeEventListener("click", onClick);
    };
  }, [color, accent, backgroundColor, horizon, curvature, speed, reduce]);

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
