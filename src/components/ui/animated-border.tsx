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
      <div className={cn("rounded-2xl border border-white/[0.08]/60 bg-[#0C111A] p-8 shadow-sm", className)}>
        {children}
      </div>
    );
  }

  return (
    <div className={cn("relative rounded-2xl p-[1px]", className)}>
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-2xl opacity-70"
        style={{
          background: "conic-gradient(from 0deg, #3b82f620, #3b82f640, #3b82f620, #3b82f605, #3b82f620)",
        }}
        animate={{ rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      />
      <div className="relative rounded-2xl bg-[#0C111A] p-8 shadow-sm">{children}</div>
    </div>
  );
}
