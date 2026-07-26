# OptionWheel 轮盘导航改造 — 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将侧边栏 OptionWheel 改造为大尺寸、无分割线、毛玻璃 + 粒子背景的轮盘导航

**Architecture:** ParticlesBackground 从全屏 fixed 改为可控 className 的 contained 组件 → 嵌入 sidebar 作为背景层 → OptionWheel 加大至 88px 去掉分割线改用渐变 Pill active 态 → sidebar 叠加 backdrop-blur

**Tech Stack:** React, TypeScript, Tailwind CSS, ogl (已有), Framer Motion (已有), Lucide React (已有)

---

### Task 1: ParticlesBackground 支持 className prop

**Files:**
- Modify: `src/components/layout/particles-background.tsx`

- [ ] **Step 1: 在 Props 接口添加 className**

找到第 63-76 行的 `ParticlesProps` 接口，添加 `className?: string`：

```typescript
interface ParticlesProps {
  particleColors?: string[];
  particleCount?: number;
  particleSpread?: number;
  speed?: number;
  moveParticlesOnHover?: boolean;
  particleHoverFactor?: number;
  alphaParticles?: boolean;
  particleBaseSize?: number;
  sizeRandomness?: number;
  cameraDistance?: number;
  disableRotation?: boolean;
  pixelRatio?: number;
  className?: string;  // ← 新增
}
```

- [ ] **Step 2: 解构 className 并应用到容器**

找到第 78-90 行的函数签名，解构 `className`：

```typescript
export function ParticlesBackground({
  particleColors = ["#D5894A", "#6688FF", "#FFFFFF"],
  particleCount = 80,
  particleSpread = 10,
  speed = 0.05,
  moveParticlesOnHover = false,
  particleHoverFactor = 1,
  alphaParticles = true,
  particleBaseSize = 80,
  sizeRandomness = 1,
  cameraDistance = 20,
  disableRotation = false,
  className,  // ← 新增解构
}: ParticlesProps) {
```

- [ ] **Step 3: 将 className 传给容器 div**

找到第 203 行的 return 语句，改为：

```tsx
return (
  <div
    ref={containerRef}
    className={`pointer-events-none z-0 ${className ?? "fixed inset-0"}`}
    aria-hidden="true"
  />
);
```

> **说明：** 如果不传 className，默认行为不变（`fixed inset-0` 全屏背景）。传入 className 时覆盖默认定位，让粒子限定在某个容器内。

- [ ] **Step 4: 验证改动**

运行 `npm run build` 确保编译通过，无类型错误。

---

### Task 2: OptionWheel 尺寸、无分割线、新 Active 态

**Files:**
- Modify: `src/components/layout/option-wheel.tsx`

- [ ] **Step 1: 调整尺寸常量**

找到第 22-24 行，修改常量：

```typescript
const ITEM_HEIGHT = 88;       // 原 64
const VISIBLE_COUNT = 4;      // 原 5
const CONTAINER_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT; // = 352
```

- [ ] **Step 2: 去掉分割线**

找到第 112-137 行的 button 渲染部分，移除 `border-b` 相关样式（当前代码中未显式设 border-b，但需要确认并移除任何分隔线样式）。

在容器（第 99-105 行的可滚动 div）上增加 `flex flex-col gap-1`：

```tsx
<div
  className="absolute left-0 right-0 flex flex-col gap-1 transition-[transform] duration-700 ease-out"
  style={{
    transform: `translateY(${-scrollOffset}px)`,
    transitionDuration: isDragging ? "0ms" : "700ms",
    transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
  }}
>
```

- [ ] **Step 3: 重写 Active 态为全圆角 Pill + 渐变左边**

将 button 的 className 和 style 替换为：

```tsx
{ITEMS.map((item, i) => {
  const isActive = i === activeIdx;
  const style = getItemStyle(i);

  return (
    <button
      key={item.href}
      onClick={() => { if (!isDragging) router.push(item.href); }}
      className={`flex w-full items-center gap-4 px-6 text-left transition-all duration-500 ${
        isActive
          ? "mx-2 rounded-[14px] font-medium text-[#F3F5F8]"
          : "text-[#6F7A8C]"
      }`}
      style={{
        height: ITEM_HEIGHT,
        opacity: style.opacity,
        transform: `scale(${style.scale})`,
        ...(isActive ? {
          background: "linear-gradient(90deg, rgba(212,137,74,0.12) 0%, rgba(255,255,255,0.06) 30%, rgba(255,255,255,0.06) 100%)",
        } : {}),
      }}
    >
      <item.icon
        className={`h-5 w-5 shrink-0 transition-all duration-500 ${
          isActive ? "text-accent" : "text-[#6F7A8C]"
        }`}
        strokeWidth={isActive ? 2 : 1.5}
      />
      <span className="truncate text-[15px]">
        {item.label}
      </span>
    </button>
  );
})}
```

**关键变化：**
- active 项：`mx-2 rounded-[14px]` — 左右留白形成 pill 形状，全圆角无锋利直角
- active 项背景：`linear-gradient(90deg, ...)` — accent 色从左边渗入
- 去掉了非 active 项多余的 `font-medium` 类

- [ ] **Step 4: getItemStyle 调优**

将第 75-87 行的透明度曲线调整（加大尺寸后，非 active 项需要更暗以增强对比）：

```typescript
const getItemStyle = (idx: number) => {
  const itemCenter = idx * ITEM_HEIGHT + ITEM_HEIGHT / 2;
  const viewCenter = scrollOffset + CONTAINER_HEIGHT / 2;
  const dist = Math.abs(itemCenter - viewCenter);
  const maxDist = CONTAINER_HEIGHT / 2 + ITEM_HEIGHT;
  const t = Math.max(0, 1 - dist / maxDist);
  const easedT = t < 0.25 ? t / 0.25 * 0.25 : 0.25 + (t - 0.25) * 0.75 / 0.75;

  return {
    opacity: 0.2 + easedT * 0.8,   // 最远项 0.2，最近项 1.0
    scale: 0.78 + easedT * 0.22,    // 最远项 0.78，最近项 1.0
  };
};
```

- [ ] **Step 5: 容器增加 backdrop-blur**

找到第 90 行的 `<nav>` 标签，添加毛玻璃效果：

```tsx
<nav
  ref={containerRef}
  className="relative h-full select-none overflow-hidden backdrop-blur-sm"
  ...
>
```

- [ ] **Step 6: 验证编译**

运行 `npm run build` 确认无错误。

---

### Task 3: Sidebar 嵌入 ParticlesBackground

**Files:**
- Modify: `src/app/(dashboard)/layout.tsx`

- [ ] **Step 1: 导入组件**

```tsx
import { ParticlesBackground } from "@/components/layout/particles-background";
```

（当前导入的是 `OptionWheel`、`DockNav`、`UserMenu`，新增 ParticlesBackground）

- [ ] **Step 2: 在 sidebar 内嵌入粒子**

找到第 15 行 `<aside>` 标签，在其中添加粒子背景：

```tsx
<aside className="hidden lg:flex lg:w-[248px] lg:flex-col glass-strong border-r-0 relative">
  <ParticlesBackground
    particleColors={["#D5894A", "#F3F5F8"]}
    particleCount={100}
    particleSpread={10}
    speed={0.06}
    alphaParticles={true}
    particleBaseSize={80}
    sizeRandomness={1}
    cameraDistance={20}
    disableRotation={false}
    className="absolute inset-0"
  />
  {/* Logo, OptionWheel, AdminLink, UserMenu 保持不变 */}
  ...
</aside>
```

- [ ] **Step 3: 确认其他子元素在粒子上方**

Logo、OptionWheel、AdminLink、UserMenu 需要 `relative z-10` 确保在粒子之上。检查现有代码 — 这些元素本身没有特殊 z-index，粒子 canvas 设为 `z-0` 已足够。但为安全，给 sidebar 内其他直接子元素包裹层加 `relative z-10`：

```tsx
{/* Logo 区 */}
<div className="relative z-10 flex h-14 items-center gap-2.5 border-b border-white/[0.08] px-5">
  ...
</div>

{/* 导航区 */}
<div className="relative z-10 flex-1 overflow-hidden py-2">
  <OptionWheel />
</div>
```

- [ ] **Step 4: 验证**

运行 `npm run dev`，打开浏览器确认：
- 粒子在 sidebar 内渲染，不溢出到主内容区
- 导航滚动/点击正常
- reduced-motion 下粒子不渲染

---

### Task 4: 最终验证与提交

- [ ] **Step 1: 完整构建**

```bash
npm run build
```

预期：无类型错误、无 ESLint 警告。

- [ ] **Step 2: 功能测试**

在 dev 模式下检查：
- [ ] 侧边栏 8 项显示，88px 高度
- [ ] 无分割线，项目间仅有间距
- [ ] Active 项为渐变 Pill，全圆角
- [ ] 粒子在侧边栏内流动，暖色调
- [ ] 导航区有毛玻璃效果
- [ ] 滚轮/拖拽滚动正常
- [ ] 点击导航项跳转正常
- [ ] 移动端（< 1024px）不受影响（DockNav 正常）

- [ ] **Step 3: reduced-motion 测试**

在系统设置中开启"减少动画"，确认粒子不渲染、导航动画禁用。

- [ ] **Step 4: 提交**

```bash
git add src/components/layout/particles-background.tsx \
        src/components/layout/option-wheel.tsx \
        src/app/\(dashboard\)/layout.tsx
git commit -m "feat(OptionWheel): 88px大尺寸 + 无分割线 + 渐变Pill + 毛玻璃 + 粒子背景"
```
