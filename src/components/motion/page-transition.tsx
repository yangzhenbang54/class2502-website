"use client";

import type { ReactNode } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { pageEnter } from "@/lib/motion";

interface PageTransitionProps {
  children: ReactNode;
  /** 路由 key — 通常用 pathname */
  routeKey: string;
}

/**
 * PageTransition — 页面切换包装器
 *
 * ExamCrafts 使用 Vue <Transition> + .page-leave-active { 0.2s ease }
 * 校园坐标系扩展为 fade + blur + Y offset (entrance: 520ms + 退场: 180ms)
 * 不拖慢导航——退场极短，入场从 blur 到 sharp 有信息感。
 */
export function PageTransition({ children, routeKey }: PageTransitionProps) {
  const reduce = useReducedMotion();

  if (reduce) return <>{children}</>;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={routeKey}
        variants={pageEnter}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
