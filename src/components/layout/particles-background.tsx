"use client";

import { useEffect, useRef } from "react";

interface ParticlesProps {
  particleColors?: string[];
  particleCount?: number;
  particleSpread?: number;
  speed?: number;
  particleBaseSize?: number;
  alphaParticles?: boolean;
  disableRotation?: boolean;
}

/**
 * Global singleton WebGL particles background.
 * Fixed at bottom layer, pointer-events: none, low opacity.
 * Respects prefers-reduced-motion.
 */
export function ParticlesBackground({
  particleColors = ["#D5894A", "#6688FF", "#FFFFFF"],
  particleCount = 42,
  particleSpread = 12,
  speed = 0.025,
  particleBaseSize = 42,
  alphaParticles = true,
  disableRotation = false,
}: ParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const isMobile = window.innerWidth < 1024;
    const count = isMobile ? 18 : particleCount;
    const ratio = Math.min(window.devicePixelRatio, 1.5);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let w = window.innerWidth;
    let h = window.innerHeight;

    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    interface Particle { x: number; y: number; vx: number; vy: number; size: number; color: string; alpha: number; }
    const particles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * speed * 2,
        vy: (Math.random() - 0.5) * speed * 2,
        size: Math.random() * particleBaseSize + 8,
        color: particleColors[Math.floor(Math.random() * particleColors.length)]!,
        alpha: Math.random() * 0.18 + 0.03,
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -particleSpread) p.x = w + particleSpread;
        if (p.x > w + particleSpread) p.x = -particleSpread;
        if (p.y < -particleSpread) p.y = h + particleSpread;
        if (p.y > h + particleSpread) p.y = -particleSpread;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alphaParticles ? p.alpha : 0.08;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      animId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [particleColors, particleCount, particleSpread, speed, particleBaseSize, alphaParticles, disableRotation]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      aria-hidden="true"
    />
  );
}
