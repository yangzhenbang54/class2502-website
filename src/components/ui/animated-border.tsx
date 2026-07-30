"use client";

import { type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface AnimatedBorderProps {
  children: ReactNode;
  className?: string;
}

/**
 * Star Border — inspired by React Bits Star Border.
 * Subtle rotating gradient border animation.
 * Only used on the Login card. Falls back to static when reduced motion.
 */
export function AnimatedBorder({ children, className }: AnimatedBorderProps) {
  const reduce = useReducedMotion();

  if (reduce) {
    return (
      <div className={cn("rounded-2xl border border-border bg-card p-8 shadow-sm", className)}>
        {children}
      </div>
    );
  }

  return (
    <div className={cn("relative rounded-2xl p-[1px]", className)}>
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-50"
        style={{
          background: "conic-gradient(from 0deg, hsl(175 35% 48% / 0.12), hsl(175 35% 48% / 0.25), hsl(175 35% 48% / 0.12), hsl(175 35% 48% / 0.03), hsl(175 35% 48% / 0.12))",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      />
      <div className="relative rounded-2xl bg-card p-8 shadow-sm">{children}</div>
    </div>
  );
}
