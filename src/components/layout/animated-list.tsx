"use client";

import { type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionDuration, motionEase } from "@/lib/motion";

interface AnimatedListProps {
  children: ReactNode[];
  className?: string;
  delay?: number;
}

/**
 * Animated List — inspired by React Bits Animated List.
 * Staggered fade-in + slide-up entrance for list children.
 * Falls back to static display when reduced motion is preferred.
 */
export function AnimatedList({ children, className, delay = 0.04 }: AnimatedListProps) {
  const reduce = useReducedMotion();

  if (reduce) return <div className={className}>{children}</div>;

  return (
    <div className={className}>
      {children.map((child, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: motionDuration.entrance,
            delay: i * delay,
            ease: motionEase.entrance,
          }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}
