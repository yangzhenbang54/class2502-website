# OptionWheel 轮盘导航改造 — 设计文档

> 日期：2026-07-26
> 状态：已确认
> 关联：PRD §18（UI 风格）、Design System §8.8（Sidebar 导航项）

## 1. 目标

将侧边栏 OptionWheel 导航从"列表项 + 分割线"模式改造为**大尺寸、无边界、有深度**的轮盘式导航，并融入粒子背景氛围。

## 2. 改动范围

| 文件 | 改动类型 |
|------|----------|
| `src/components/layout/option-wheel.tsx` | 重写样式与尺寸逻辑 |
| `src/components/layout/particles-background.tsx` | 新增 `className` prop，调整为 sidebar 场景参数 |
| `src/app/(dashboard)/layout.tsx` | 在 sidebar 内嵌入 ParticlesBackground |

## 3. 详细设计

### 3.1 尺寸调整

```
ITEM_HEIGHT:  64 → 88px
VISIBLE_COUNT: 5 → 4
CONTAINER_HEIGHT: 320 → 352px
```

8 项总高 = 704px，在典型 1080p 屏幕侧边栏内需要滚动，通过滚轮/拖拽导航。

### 3.2 去掉分割线

- 删除所有 `border-b border-white/[0.08]` 分割线
- 项目间通过 4px gap 自然区分
- 非 active 项透明度更低（0.35），形成天然层级

### 3.3 Active 态

采用"全圆角 Pill + 渐变左边"方案：

```css
/* Active 项 */
background: linear-gradient(
  90deg,
  rgba(212,137,74,0.12) 0%,
  rgba(255,255,255,0.06) 30%,
  rgba(255,255,255,0.06) 100%
);
border-radius: 14px; /* 全圆角，无锋利直角 */
margin: 0 8px;
```

- 文字色：`#F3F5F8`（亮白）
- 字重：`font-medium`
- 图标色：`text-accent`（#D5894A）

### 3.4 图标

- 保留 Lucide 矢量图标
- 尺寸：`h-5 w-5`（20px）
- active: `strokeWidth={2}`
- inactive: `strokeWidth={1.5}`，颜色 `#6F7A8C`

### 3.5 粒子背景

在 sidebar 内嵌入 ParticlesBackground 组件：

```tsx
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
/>
```

通过 `className` prop 将粒子限制在 sidebar 内（非全屏 fixed）。

**ParticlesBackground 改造：** 新增 `className?: string` prop，允许外部控制容器样式。

### 3.6 毛玻璃

导航区（option-wheel 容器）叠加 backdrop-blur，让粒子从背后透出：

```css
/* option-wheel 容器 */
backdrop-blur-sm
```

sidebar 本身保持 `glass-strong`（已有），粒子 canvas 置于 sidebar 背景层。

### 3.7 层级结构

```
<aside className="glass-strong">  ← sidebar 外壳
  <ParticlesBackground />         ← z-0，粒子 canvas，absolute 填满 sidebar
  <Logo />                        ← z-1
  <OptionWheel />                 ← z-1，backdrop-blur
  <AdminLink />                   ← z-1
  <UserMenu />                    ← z-1
</aside>
```

## 4. 非功能约束

- 尊重 `prefers-reduced-motion`：粒子不渲染，动画降级
- 移动端（< 1024px）不受影响：OptionWheel 仅在 `lg:flex` sidebar 内渲染
- 滚轮/拖拽交互逻辑保持不变
- 不引入新依赖（ogl 已安装）

## 5. 与 Design System 的关系

> Design System §11.3 禁止项中列有"粒子/3D/Three.js — 过度设计"。本设计作为**用户明确指令**覆盖该条款。粒子的使用范围严格限制在 sidebar 背景氛围，不扩散到主内容区。

## 6. 验收标准

- [ ] ITEM_HEIGHT = 88px，8 项可滚动
- [ ] 所有 border-b 分割线已移除
- [ ] Active 项为全圆角 Pill + 渐变左边，无锋利直角
- [ ] 粒子在 sidebar 内渲染，暖色调，慢速流动
- [ ] 导航区有 backdrop-blur 毛玻璃效果
- [ ] reduced-motion 下粒子不渲染
- [ ] 移动端不受影响
