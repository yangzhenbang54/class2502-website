"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionDuration, motionEase } from "@/lib/motion";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** 入场延迟 (s) */
  delay?: number;
  /** 是否延用 stagger delay（由 StaggerGroup 注入） */
  _staggerDelay?: number;
  y?: number;
}

/**
 * Reveal — 单个元素入场动画
 *
 * ExamCrafts 无 scroll-triggered reveals，DaisyUI 内容直接呈现。
 * 班级平台添加轻度 blur-to-sharp 以增强信息逐级出现感。
 */
export function Reveal({ children, className, delay = 0, _staggerDelay, y = 8 }: RevealProps) {
  const reduce = useReducedMotion();
  const d = _staggerDelay ?? delay;

  if (reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{
        duration: motionDuration.entrance,
        ease: motionEase.entrance,
        delay: d,
      }}
    >
      {children}
    </motion.div>
  );
}
