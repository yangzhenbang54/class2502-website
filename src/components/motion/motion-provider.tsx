"use client";

import { LazyMotion, domAnimation } from "motion/react";
import type { ReactNode } from "react";

/**
 * MotionProvider — 按需加载 motion 特性。
 * 使用 domAnimation（非 domMax）以减小 bundle 体积。
 * 如需 layoutId / drag，按页面手动升级到 domMax。
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <LazyMotion features={domAnimation}>{children}</LazyMotion>;
}
