/**
 * 校园坐标系 — 统一动效系统
 *
 * ExamCrafts 审计依据:
 *   DaisyUI 默认 transition: 0.15s cubic-bezier(.4,0,.2,1)
 *   卡片 hover: opacity 变化 + outline 0.2s ease-in-out
 *   模态框: translate + scale + opacity 0.3s/0.2s ease-out
 *   知识图谱过渡: --transition-duration: 0.3s / --transition-function: linear
 *   路由切换: 0.2s ease
 *
 * 本系统在 DaisyUI 基础上微调，适配校园坐标系（松绿 & 琥珀）品牌。
 * 所有参数由 useReducedMotion() 统一接管。
 */

import type { Transition, Variants } from "motion/react";

// ─── Duration Tokens ────────────────────────────────────────

export const motionDuration = {
  /** 微交互: 背景色切换、图标反馈 (DaisyUI 0.15s → 0.12s) */
  instant: 0.12,
  /** 快速反馈: dropdown、tooltip (DaisyUI 0.2s → 0.18s) */
  fast: 0.18,
  /** 标准过渡: 卡片、按钮、导航 (DaisyUI 0.2-0.3s → 0.24s) */
  normal: 0.24,
  /** 稍长过渡: 模态框、背景色 (DaisyUI 0.3-0.4s → 0.4s) */
  slow: 0.4,
  /** 页面入场: 标题、Hero、内容区首次现身 (DaisyUI 路由 0.2s → 0.52s) */
  entrance: 0.52,
} as const;

// ─── Easing Curves ──────────────────────────────────────────

/**
 * 标准缓动曲线
 *
 * ExamCrafts 使用 cubic-bezier(.4,0,.2,1) (Material Design standard)。
 * 校园坐标系采用 [0.2,0,0,1] (emphasized decelerate)，更克制、更现代。
 * 实测差异极小，更多是风格偏好。
 */
export const motionEase = {
  /** 标准进出 (DaisyUI default: .4,0,.2,1 → 映射: .2,0,0,1) */
  standard: [0.2, 0, 0, 1] as const,
  /** 入场专用 (延续现有 easing: .16,1,.3,1 → 微调为 .22,1,.36,1 减少停顿感) */
  entrance: [0.22, 1, 0.36, 1] as const,
  /** 退场用 (急入缓出) */
  exit: [0.4, 0, 1, 1] as const,
} as const;

// ─── Spring Presets ─────────────────────────────────────────

export const springPresets = {
  /** 轻柔弹跳 — 图标 hover 放大 */
  gentle: { type: "spring" as const, stiffness: 280, damping: 24 },
  /** 弹性互动 — Dock 导航放大 / 拖拽反馈 */
  bouncy: { type: "spring" as const, stiffness: 300, damping: 20 },
  /** 快速吸附 — 选中态、切换 */
  snappy: { type: "spring" as const, stiffness: 400, damping: 30 },
} as const;

// ─── Stagger ────────────────────────────────────────────────

export const motionStagger = {
  /** 列表项逐条入场延迟 (延用现有 0.04s，映射 DaisyUI cascade) */
  list: 0.04,
  /** 网格卡片入场 */
  grid: 0.06,
  /** 功能组入场 */
  group: 0.08,
} as const;

// ─── Transition Helpers ─────────────────────────────────────

export const trans = {
  /** 标准快速过渡 */
  fast: (props?: Partial<Transition>): Transition => ({
    duration: motionDuration.fast,
    ease: motionEase.standard,
    ...props,
  }),
  /** 标准过渡 */
  normal: (props?: Partial<Transition>): Transition => ({
    duration: motionDuration.normal,
    ease: motionEase.standard,
    ...props,
  }),
  /** 入场过渡 */
  entrance: (delay = 0): Transition => ({
    duration: motionDuration.entrance,
    ease: motionEase.entrance,
    delay,
  }),
  /** 弹跳弹簧 */
  gentle: (props?: Partial<Transition>): Transition => ({
    ...springPresets.gentle,
    ...props,
  }),
} as const;

// ─── Semantic Variants ──────────────────────────────────────

/**
 * 页面入场 fade + blur + Y
 * ExamCrafts 路由切换使用 0.2s ease opacity fade。
 * 校园坐标系扩展为 blur-to-sharp + Y offset，更细腻但不慢。
 */
export const pageEnter: Variants = {
  hidden: {
    opacity: 0,
    y: 12,
    filter: "blur(6px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: motionDuration.entrance,
      ease: motionEase.entrance,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    filter: "blur(4px)",
    transition: {
      duration: motionDuration.fast,
      ease: motionEase.exit,
    },
  },
};

/**
 * 内容逐条现身 — 轻度 slide-up
 * ExamCrafts 无 stagger 进场，DaisyUI 卡片直接呈现。
 * 班级平台添加轻度 stagger 以增强信息节奏感。
 */
export const listItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
};

/**
 * 卡片 Hover — 轻微上浮
 */
export const cardHover = {
  y: -2,
  transition: { duration: motionDuration.fast, ease: motionEase.standard },
};

/**
 * 按钮 Tap — 轻微压缩
 */
export const btnTap = {
  scale: 0.985,
  transition: { duration: motionDuration.instant },
};

/**
 * 从下方滑入 — 用于 Sheet / Drawer / Toast
 */
export const slideUp: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: motionDuration.normal, ease: motionEase.entrance },
  },
  exit: {
    opacity: 0,
    y: 16,
    scale: 0.97,
    transition: { duration: motionDuration.fast, ease: motionEase.exit },
  },
};

/**
 * 缩放弹入 — 用于 Dialog / Modal
 * 匹配 DaisyUI modal-box: translate 0.3s ease-out, scale 0.3s ease-out, opacity 0.2s ease-out 50ms
 */
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: motionDuration.slow, ease: motionEase.entrance },
  },
  exit: {
    opacity: 0,
    scale: 0.92,
    transition: { duration: motionDuration.fast, ease: motionEase.exit },
  },
};

/**
 * 下拉展开 — 用于 Dropdown / Select
 * 匹配 DaisyUI dropdown-content: 0.2s opacity + scale
 */
export const dropdownIn: Variants = {
  hidden: { opacity: 0, y: -4, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: motionDuration.fast, ease: motionEase.standard },
  },
  exit: {
    opacity: 0,
    y: -4,
    scale: 0.96,
    transition: { duration: motionDuration.instant, ease: motionEase.exit },
  },
};
