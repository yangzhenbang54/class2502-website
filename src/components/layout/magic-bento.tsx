"use client";

import { type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { cardHover, btnTap, motionDuration, motionEase } from "@/lib/motion";

interface BentoCardProps {
  children: ReactNode;
  className?: string;
  glow?: boolean;
  highlight?: boolean;
}

/**
 * MagicBento card — glass card with subtle copper spotlight effect on hover.
 * 映射 ExamCrafts DaisyUI card: outline 0.2s ease-in-out + hover:opacity-80
 * 校园坐标系版本: y:-2px + shadow 扩散 + 虚线圆光晕
 */
export function BentoCard({ children, className, glow = false, highlight = false }: BentoCardProps) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0C111A] p-6 shadow-sm transition-shadow hover:border-white/[0.10] hover:shadow-md",
        highlight && "ring-1 ring-accent/20",
        className
      )}
      whileHover={reduce ? undefined : cardHover}
      whileTap={reduce ? undefined : btnTap}
    >
      {glow && (
        <div
          className="pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity group-hover:opacity-100"
          style={{
            background: "radial-gradient(400px circle at 50% 0%, rgba(213,137,74,0.06), transparent 60%)",
            transitionDuration: `${motionDuration.slow * 1000}ms`,
            transitionTimingFunction: `cubic-bezier(${motionEase.standard.join(",")})`,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

interface BentoGridProps {
  children: ReactNode;
  className?: string;
}

export function BentoGrid({ children, className }: BentoGridProps) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4", className)}>
      {children}
    </div>
  );
}
