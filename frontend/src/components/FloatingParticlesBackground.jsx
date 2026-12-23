import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Floating dust particles canvas background with mouse interaction,
 * adapted from Framer's FloatingParticlesBackground module.
 */
export default function FloatingParticlesBackground({
  particleCount = 55,
  particleSize = 2,
  particleOpacity = 0.55,
  glowIntensity = 8,
  movementSpeed = 0.5,
  mouseInfluence = 110,
  backgroundColor = "transparent",
  particleColor = "#FFFFFF",
  mouseGravity = "attract",
  gravityStrength = 45,
  glowAnimation = "ease",
  particleInteraction = false,
  interactionType = "bounce",
  className = "",
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const animationRef = useRef(0);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const particlesRef = useRef([]);
  const reduce = useReducedMotion();
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });

  const initializeParticles = useCallback(
    (width, height) =>
      Array.from({ length: particleCount }, (_, index) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * movementSpeed,
        vy: (Math.random() - 0.5) * movementSpeed,
        size: Math.random() * particleSize + 1,
        opacity: particleOpacity,
        baseOpacity: particleOpacity,
        mass: Math.random() * 0.5 + 0.5,
        glowMultiplier: 1,
        glowVelocity: 0,
        id: index,
      })),
    [particleCount, particleSize, particleOpacity, movementSpeed]
  );

  const redistributeParticles = useCallback((width, height) => {
    particlesRef.current.forEach((particle) => {
      particle.x = Math.random() * width;
      particle.y = Math.random() * height;
    });
  }, []);

  const updateParticles = useCallback(
    (canvas) => {
      const rect = canvas.getBoundingClientRect();
      const mouse = mouseRef.current;

      particlesRef.current.forEach((particle, index) => {
        const dx = mouse.x - particle.x;
        const dy = mouse.y - particle.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < mouseInfluence && distance > 0) {
          const force = (mouseInfluence - distance) / mouseInfluence;
          const normalizedDx = dx / distance;
          const normalizedDy = dy / distance;
          const gravityForce = force * (gravityStrength * 0.001);

          if (mouseGravity === "attract") {
            particle.vx += normalizedDx * gravityForce;
            particle.vy += normalizedDy * gravityForce;
          } else if (mouseGravity === "repel") {
            particle.vx -= normalizedDx * gravityForce;
            particle.vy -= normalizedDy * gravityForce;
          }

          particle.opacity = Math.min(1, particle.baseOpacity + force * 0.4);
          const targetGlow = 1 + force * 2;
          const currentGlow = particle.glowMultiplier || 1;

          if (glowAnimation === "instant") {
            particle.glowMultiplier = targetGlow;
          } else if (glowAnimation === "ease") {
            particle.glowMultiplier = currentGlow + (targetGlow - currentGlow) * 0.15;
          } else if (glowAnimation === "spring") {
            const springForce = (targetGlow - currentGlow) * 0.2;
            particle.glowVelocity = (particle.glowVelocity || 0) * 0.85 + springForce;
            particle.glowMultiplier = currentGlow + particle.glowVelocity;
          }
        } else {
          particle.opacity = Math.max(particle.baseOpacity * 0.3, particle.opacity - 0.02);
          const targetGlow = 1;
          const currentGlow = particle.glowMultiplier || 1;

          if (glowAnimation === "instant") {
            particle.glowMultiplier = targetGlow;
          } else if (glowAnimation === "ease") {
            particle.glowMultiplier = Math.max(
              1,
              currentGlow + (targetGlow - currentGlow) * 0.08
            );
          } else if (glowAnimation === "spring") {
            const springForce = (targetGlow - currentGlow) * 0.15;
            particle.glowVelocity = (particle.glowVelocity || 0) * 0.9 + springForce;
            particle.glowMultiplier = Math.max(1, currentGlow + particle.glowVelocity);
          }
        }

        if (particleInteraction) {
          for (let j = index + 1; j < particlesRef.current.length; j++) {
            const other = particlesRef.current[j];
            const odx = other.x - particle.x;
            const ody = other.y - particle.y;
            const dist = Math.sqrt(odx * odx + ody * ody);
            const minDistance = particle.size + other.size + 5;

            if (dist < minDistance && dist > 0) {
              if (interactionType === "bounce") {
                const normalX = odx / dist;
                const normalY = ody / dist;
                const relativeVx = particle.vx - other.vx;
                const relativeVy = particle.vy - other.vy;
                const speed = relativeVx * normalX + relativeVy * normalY;
                if (speed < 0) continue;

                const impulse = (2 * speed) / (particle.mass + other.mass);
                particle.vx -= impulse * other.mass * normalX;
                particle.vy -= impulse * other.mass * normalY;
                other.vx += impulse * particle.mass * normalX;
                other.vy += impulse * particle.mass * normalY;

                const overlap = minDistance - dist;
                const sepX = normalX * overlap * 0.5;
                const sepY = normalY * overlap * 0.5;
                particle.x -= sepX;
                particle.y -= sepY;
                other.x += sepX;
                other.y += sepY;
              } else if (interactionType === "merge") {
                const mergeForce = (minDistance - dist) / minDistance;
                particle.glowMultiplier = (particle.glowMultiplier || 1) + mergeForce * 0.5;
                other.glowMultiplier = (other.glowMultiplier || 1) + mergeForce * 0.5;
                const attractForce = mergeForce * 0.01;
                particle.vx += odx * attractForce;
                particle.vy += ody * attractForce;
                other.vx -= odx * attractForce;
                other.vy -= ody * attractForce;
              }
            }
          }
        }

        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vx += (Math.random() - 0.5) * 0.001;
        particle.vy += (Math.random() - 0.5) * 0.001;
        particle.vx *= 0.999;
        particle.vy *= 0.999;

        if (particle.x < 0) particle.x = rect.width;
        if (particle.x > rect.width) particle.x = 0;
        if (particle.y < 0) particle.y = rect.height;
        if (particle.y > rect.height) particle.y = 0;
      });
    },
    [
      mouseInfluence,
      mouseGravity,
      gravityStrength,
      glowAnimation,
      particleInteraction,
      interactionType,
    ]
  );

  const drawParticles = useCallback(
    (ctx) => {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      particlesRef.current.forEach((particle) => {
        ctx.save();
        const currentGlowMultiplier = particle.glowMultiplier || 1;
        if (glowIntensity > 0) {
          ctx.shadowColor = particleColor;
          ctx.shadowBlur = glowIntensity * currentGlowMultiplier * 2;
        }
        ctx.globalAlpha = particle.opacity;
        ctx.fillStyle = particleColor;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    },
    [particleColor, glowIntensity]
  );

  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    updateParticles(canvas);
    drawParticles(ctx);
    animationRef.current = window.requestAnimationFrame(animate);
  }, [updateParticles, drawParticles]);

  const handleMouseMove = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    setCanvasSize({ width: rect.width, height: rect.height });
    if (particlesRef.current.length > 0) {
      redistributeParticles(rect.width, rect.height);
    }
  }, [redistributeParticles]);

  useEffect(() => {
    if (reduce) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    particlesRef.current = initializeParticles(
      canvas.width || canvasSize.width,
      canvas.height || canvasSize.height
    );
  }, [particleCount, initializeParticles, reduce, canvasSize.width, canvasSize.height]);

  useEffect(() => {
    if (reduce) return;
    particlesRef.current.forEach((particle) => {
      particle.baseOpacity = particleOpacity;
      particle.opacity = particleOpacity;
      const currentSpeed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy);
      if (currentSpeed > 0) {
        const ratio = movementSpeed / currentSpeed;
        particle.vx *= ratio;
        particle.vy *= ratio;
      }
    });
  }, [particleOpacity, movementSpeed, reduce]);

  useEffect(() => {
    if (reduce) return undefined;
    resizeCanvas();
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("resize", resizeCanvas);

    let observer;
    if (containerRef.current && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(resizeCanvas);
      observer.observe(containerRef.current);
    }

    return () => {
      observer?.disconnect();
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [handleMouseMove, resizeCanvas, reduce]);

  useEffect(() => {
    if (reduce) return undefined;
    animate();
    return () => {
      if (animationRef.current) window.cancelAnimationFrame(animationRef.current);
    };
  }, [animate, reduce]);

  if (reduce) {
    return (
      <div
        className={className}
        style={{
          width: "100%",
          height: "100%",
          backgroundColor,
          position: "relative",
          overflow: "hidden",
        }}
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        width: "100%",
        height: "100%",
        backgroundColor,
        position: "relative",
        overflow: "hidden",
      }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}
