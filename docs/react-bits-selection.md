# React Bits 组件选型报告

审查日期：2026-07-27

## 浏览过的组件

| 组件 | 分类 | TS+Tailwind | 新依赖 | 许可 |
|------|------|:--:|------|------|
| Specular Button | Buttons | ✅ | motion (已有) | MIT |
| Spotlight Card | Cards | ✅ | motion (已有) | MIT |
| Animated List | Animations | ✅ | motion (已有) | MIT |
| Star Border | Animations | ✅ | motion (已有) | MIT |
| Pill Nav | Navigation | ✅ | motion (已有) | MIT |
| Dock | Navigation | ✅ | motion (已有) | MIT |
| Magnet | Animations | ✅ | motion (已有) | MIT |
| True Focus | Text Effects | ✅ | motion (已有) | MIT |

## 最终选择

| # | 组件 | 位置 | 理由 |
|---|------|------|------|
| 1 | **Spotlight Card** | Dashboard 欢迎卡片 + 统计卡片 | 光标跟随光晕效果，极克制。增加品质感不干扰内容。hover 态用 CSS fallback |
| 2 | **Animated List** | 通知列表、活动列表、文件列表 | 列表项 staggered fade-in。150-200ms 极快动画。reduced-motion 下直接显示 |
| 3 | **Specular Button** | 新建通知/活动/上传/创建按钮 | 仅主 CTA 使用，0 新依赖。普通按钮保持 shadcn/ui |
| 4 | **Star Border** | 登录卡片 | 微妙动态边框，提升登录页第一印象 |

## 放弃的组件及原因

| 组件 | 原因 |
|------|------|
| Pill Nav | 项目已有自定义 CategoryFilter，无需替换 |
| Dock | 桌面端已有 Sidebar，移动端已有 BottomNav。Dock 设计语言不匹配 |
| Magnet | 产品 Dashboard 不适合元素浮动跟随鼠标 |
| True Focus | 文本效果不适合数据密集的 Dashboard |

## 实现计划

1. Spotlight Card → `src/components/ui/animated-card.tsx`
2. Animated List → `src/components/layout/animated-list.tsx`
3. Specular Button → `src/components/ui/animated-button.tsx`
4. Star Border → `src/components/ui/animated-border.tsx` (仅 Login 卡片使用)

全部 0 新依赖（复用现有 motion 包）。

## 性能影响

- motion 包已在项目中（~30KB gzipped）
- 4 个组件总计额外代码 < 10KB
- 全部使用 CSS `will-change` 优化
- reduced-motion 下回退为静态
