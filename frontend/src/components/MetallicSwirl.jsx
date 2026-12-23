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
  uniform float u_zoom;
  uniform float u_sampleGap;
  uniform float u_tangentForce;
  uniform float u_gradientForce;
  uniform vec3 u_phase;
  uniform float u_colorRange;
  uniform float u_colorBias;
  uniform float u_brightness;
  uniform float u_opacity;
  uniform vec2 u_mouse;
  uniform float u_cursorIntensity;

  float field(vec2 p, float t) {
    float v = sin(p.x * 1.3 + t * 0.65) * cos(p.y * 1.1 - t * 0.52);
    v += 0.55 * sin((p.x + p.y) * 1.7 - t * 0.45);
    v += 0.35 * cos((p.x - p.y) * 2.1 + t * 0.38);
    return v;
  }

  void main() {
    vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
    vec2 p = (v_uv - 0.5) * aspect * u_zoom;
    float t = u_time;

    if (u_cursorIntensity > 0.0) {
      vec2 m = (u_mouse - 0.5) * aspect * u_zoom;
      float d = length(p - m);
      float push = exp(-d * 1.35) * u_cursorIntensity * 0.45;
      p += normalize(p - m + 0.0001) * push;
    }

    float eps = u_sampleGap;
    for (int i = 0; i < 12; i++) {
      float f0 = field(p, t);
      float fx = field(p + vec2(eps, 0.0), t) - f0;
      float fy = field(p + vec2(0.0, eps), t) - f0;
      vec2 grad = vec2(fx, fy) / eps;
      vec2 tang = vec2(-grad.y, grad.x);
      p += tang * (u_tangentForce * 0.14) + grad * (u_gradientForce * 0.14);
    }

    float val = field(p, t * 0.85);
    vec3 col = u_colorBias + u_colorRange * sin(val * 2.4 + u_phase);
    col = clamp(col * u_brightness, 0.0, 1.0);

    gl_FragColor = vec4(col, u_opacity);
  }
`;

function compileShader(gl, type, src) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * WebGL liquid-chrome Metallic Swirl background (`metallic-swirl-tw`):
 * Iterative tangent + gradient advection shader with optional pointer turbulence.
 */
export default function MetallicSwirl({
  speed = 0.65,
  zoom = 4.8,
  sampleGap = 0.095,
  tangentForce = 0.75,
  gradientForce = 0.15,
  colorPhaseR = 3.11,
  colorPhaseG = 3.11,
  colorPhaseB = 3.11,
  colorRange = 0.75,
  colorBias = 0.5,
  brightness = 1.0,
  opacity = 1.0,
  cursorInteraction = true,
  cursorIntensity = 0.9,
  className = "",
}) {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    if (!gl) return undefined;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return undefined;

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const locs = {
      res: gl.getUniformLocation(program, "u_res"),
      time: gl.getUniformLocation(program, "u_time"),
      zoom: gl.getUniformLocation(program, "u_zoom"),
      sampleGap: gl.getUniformLocation(program, "u_sampleGap"),
      tangentForce: gl.getUniformLocation(program, "u_tangentForce"),
      gradientForce: gl.getUniformLocation(program, "u_gradientForce"),
      phase: gl.getUniformLocation(program, "u_phase"),
      colorRange: gl.getUniformLocation(program, "u_colorRange"),
      colorBias: gl.getUniformLocation(program, "u_colorBias"),
      brightness: gl.getUniformLocation(program, "u_brightness"),
      opacity: gl.getUniformLocation(program, "u_opacity"),
      mouse: gl.getUniformLocation(program, "u_mouse"),
      cursorIntensity: gl.getUniformLocation(program, "u_cursorIntensity"),
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    const onMove = (e) => {
      if (!cursorInteraction) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: 1 - (e.clientY - rect.top) / rect.height,
      };
    };

    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    const start = performance.now();

    const draw = (now) => {
      resize();
      const elapsed = reduce ? 0 : ((now - start) * 0.001) * speed;
      gl.useProgram(program);
      gl.uniform2f(locs.res, canvas.width, canvas.height);
      gl.uniform1f(locs.time, elapsed);
      gl.uniform1f(locs.zoom, zoom);
      gl.uniform1f(locs.sampleGap, sampleGap);
      gl.uniform1f(locs.tangentForce, tangentForce);
      gl.uniform1f(locs.gradientForce, gradientForce);
      gl.uniform3f(locs.phase, colorPhaseR, colorPhaseG, colorPhaseB);
      gl.uniform1f(locs.colorRange, colorRange);
      gl.uniform1f(locs.colorBias, colorBias);
      gl.uniform1f(locs.brightness, brightness);
      gl.uniform1f(locs.opacity, opacity);
      gl.uniform2f(locs.mouse, mouseRef.current.x, mouseRef.current.y);
      gl.uniform1f(
        locs.cursorIntensity,
        cursorInteraction && !reduce ? cursorIntensity : 0
      );
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!reduce) raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("pointermove", onMove);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [
    speed,
    zoom,
    sampleGap,
    tangentForce,
    gradientForce,
    colorPhaseR,
    colorPhaseG,
    colorPhaseB,
    colorRange,
    colorBias,
    brightness,
    opacity,
    cursorInteraction,
    cursorIntensity,
    reduce,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: "100%", height: "100%", display: "block" }}
      aria-hidden="true"
    />
  );
}
