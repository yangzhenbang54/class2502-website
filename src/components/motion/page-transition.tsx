"use client";

import type { ReactNode } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { pageRoute } from "@/lib/motion";

interface PageTransitionProps {
  children: ReactNode;
  /** 路由 key — 使用 pathname 确保唯一 */
  routeKey: string;
}

/**
 * PageTransition — 页面路由切换（0.2s easeOut fade）
 *
 * 已验证: ExamCrafts Vue <Transition> + .page-leave-active { 0.2s ease }
 * 无 blur、无 Y offset、无 stagger。
 * Reduced motion → 直接显示。
 */
export function PageTransition({ children, routeKey }: PageTransitionProps) {
  const reduce = useReducedMotion();

  if (reduce) return <>{children}</>;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={routeKey}
        variants={pageRoute}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
