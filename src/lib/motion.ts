/**
 * 校园坐标系 — 统一动效系统（第二轮修正）
 *
 * ExamCrafts 已验证的动效参数（来自 DaisyUI CSS 实际规则）:
 *   Route transition:   0.2s ease opacity fade
 *   Dropdown:           0.2s opacity fade
 *   Tooltip:            0.2s opacity + transform
 *   Modal enter:        0.3s translate + 0.3s scale + 0.2s opacity (50ms delay)
 *   Modal exit:         0.3s/0.1s allow-discrete
 *   Card hover:         0.2s ease-in-out outline
 *   Knowledge graph:    0.3s linear node transitions / 0.1s linear edge
 *   Skeleton:           1.8s ease-in-out background-position
 *
 * 未在 ExamCrafts 页面验证的动效标记为"本项目独立设计"。
 * 所有参数由 useReducedMotion() 统一接管。
 */

import type { Transition, Variants } from "motion/react";

// ─── Duration Tokens ────────────────────────────────────────

export const motionDuration = {
  /** 微交互: 背景色切换、图标反馈 */
  instant: 0.12,
  /** Dropdown / Tooltip (DaisyUI 0.2s) */
  fast: 0.18,
  /** 卡片 / 按钮 / 导航 (DaisyUI 0.2s-0.3s) */
  normal: 0.22,
  /** Modal / Dialog (DaisyUI modal-box 0.3s) */
  modal: 0.3,
  /** 页面路由切换 (DaisyUI page-leave 0.2s) */
  route: 0.2,
} as const;

// ─── Easing Curves ──────────────────────────────────────────

/** DaisyUI default: cubic-bezier(.4,0,.2,1) (Material Design standard ease-out) */
export const motionEase = {
  standard: [0.4, 0, 0.2, 1] as const,
  /** ease-out: 0,0,.2,1 = cubic-bezier(0,0,.2,1) */
  easeOut: [0, 0, 0.2, 1] as const,
  /** 退场用 */
  exit: [0.4, 0, 1, 1] as const,
} as const;

// ─── Spring Presets ─────────────────────────────────────────

export const springPresets = {
  gentle: { type: "spring" as const, stiffness: 280, damping: 24 },
  bouncy: { type: "spring" as const, stiffness: 300, damping: 20 },
  snappy: { type: "spring" as const, stiffness: 400, damping: 30 },
} as const;

// ─── Transition Helpers ─────────────────────────────────────

export const trans = {
  route: (): Transition => ({
    duration: motionDuration.route,
    ease: motionEase.easeOut,
  }),
  fast: (props?: Partial<Transition>): Transition => ({
    duration: motionDuration.fast,
    ease: motionEase.standard,
    ...props,
  }),
  normal: (props?: Partial<Transition>): Transition => ({
    duration: motionDuration.normal,
    ease: motionEase.standard,
    ...props,
  }),
  modal: (props?: Partial<Transition>): Transition => ({
    duration: motionDuration.modal,
    ease: motionEase.easeOut,
    ...props,
  }),
  gentle: (props?: Partial<Transition>): Transition => ({
    ...springPresets.gentle,
    ...props,
  }),
} as const;

// ─── Semantic Variants ──────────────────────────────────────

/**
 * 页面路由切换 — 0.2s easeOut fade (已验证: DaisyUI page-leave-active 0.2s ease)
 */
export const pageRoute: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: motionDuration.route, ease: motionEase.easeOut },
  },
  exit: {
    opacity: 0,
    transition: { duration: motionDuration.route, ease: motionEase.easeOut },
  },
};

/**
 * 下拉展开 — Dropdown / Select (已验证: DaisyUI dropdown-content 0.2s)
 */
export const dropdownIn: Variants = {
  hidden: { opacity: 0, y: -2 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: motionDuration.fast, ease: motionEase.standard },
  },
  exit: {
    opacity: 0,
    y: -2,
    transition: { duration: motionDuration.instant, ease: motionEase.exit },
  },
};

/**
 * 模态框 — Dialog / Modal
 * 基于 DaisyUI modal-box: translate 0.3s ease-out + scale 0.3s ease-out + opacity 0.2s ease-out 50ms
 * (依赖中存在，推测为 DaisyUI 默认 modal 行为)
 */
export const modalIn: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: motionDuration.modal,
      ease: motionEase.easeOut,
    },
  },
  exit: {
    opacity: 0,
    y: 8,
    scale: 0.97,
    transition: { duration: motionDuration.instant, ease: motionEase.exit },
  },
};

/**
 * 卡片 Hover — 极轻微反馈（本项目独立设计，ExamCrafts 使用 opacity+border 变化）
 */
export const cardHover = {
  y: -1,
  transition: { duration: motionDuration.fast, ease: motionEase.standard },
};

/**
 * 按钮 Tap — 极轻微压缩（本项目独立设计）
 */
export const btnTap = {
  scale: 0.985,
  transition: { duration: motionDuration.instant },
};
