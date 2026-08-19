"use client";

import { useReducedMotion } from "motion/react";

/**
 * AmbientGlow — 静态径向光晕装饰
 *
 * ExamCrafts 的暖白画布通过 oklch(97.788% .004 56.375) 底色产生温暖感。
 * 校园坐标系暗色主题版本：用松绿（右上）和琥珀（左下）径向渐变
 * 替代动画背景光晕，保持干净、不干扰阅读。
 *
 * 不包含任何动画——仅 CSS 静态渐变。
 * Reduced motion 下不渲染（避免任何视觉负担）。
 */
export function AmbientGlow() {
  const reduce = useReducedMotion();
  if (reduce) return null;

  return (
    <>
      {/* 松绿色光晕 — 右上角 */}
      <div
        className="pointer-events-none fixed top-0 right-0 z-0 h-[600px] w-[600px] opacity-[0.04]"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 600px 400px at 80% 0%, rgba(71,186,154,1), transparent 70%)",
        }}
      />
      {/* 琥珀色光晕 — 左下角 */}
      <div
        className="pointer-events-none fixed bottom-0 left-0 z-0 h-[500px] w-[500px] opacity-[0.03]"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 500px 350px at 20% 100%, rgba(213,137,74,1), transparent 70%)",
        }}
      />
    </>
  );
}
