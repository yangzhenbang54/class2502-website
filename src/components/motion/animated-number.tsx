"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useReducedMotion } from "motion/react";

interface AnimatedNumberProps {
  value: number;
  duration?: number;
  className?: string;
}

/**
 * AnimatedNumber — 数字递增动画
 *
 * 用于 Dashboard 统计卡片中的计数。
 * 使用 requestAnimationFrame 而非 Framer Motion，
 * 避免 layout 跳动，性能更优。
 *
 * 受 useReducedMotion() 控制：reduce 时直接显示终值。
 */
export function AnimatedNumber({
  value,
  duration = 800,
  className,
}: AnimatedNumberProps) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);
  const frameRef = useRef(0);
  const startTime = useRef(0);
  const prevValue = useRef(value);
  const currentDisplay = useRef(reduce ? value : 0);

  const animate = useCallback(() => {
    const elapsed = performance.now() - startTime.current;
    const progress = Math.min(elapsed / duration, 1);
    // easeOutCubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const next = Math.round(prevValue.current + (value - prevValue.current) * eased);

    if (next !== currentDisplay.current) {
      currentDisplay.current = next;
      setDisplay(next);
    }

    if (progress < 1) {
      frameRef.current = requestAnimationFrame(animate);
    }
  }, [value, duration]);

  useEffect(() => {
    if (reduce) {
      setDisplay(value);
      return;
    }

    prevValue.current = currentDisplay.current;
    startTime.current = performance.now();
    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [value, reduce]);

  return <span className={className}>{display}</span>;
}
