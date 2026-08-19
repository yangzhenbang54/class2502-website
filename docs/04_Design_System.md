# 04 — Design System

> 版本：v1.0
> 最后更新：2026-07-25
> 适用范围：Class2502 数字班级平台全部页面

---

## Design Reference

### 参考来源

| 来源 | 类型 | 借鉴方向 |
|------|------|----------|
| **Apple Human Interface** | 平台设计语言 | 材质感、大留白、圆角体系、SF-style 字体排版、微妙的阴影层级 |
| **Linear** | SaaS 产品 | 极简侧边栏、Command Palette、键盘快捷键、状态徽章、暗色模式一致性 |
| **Notion** | 生产力工具 | 信息层级、侧边栏导航、Block 编辑器风格、统一间距体系 |
| **shadcn/ui** | 组件库 | 组件基础结构，进行品牌化定制（颜色/圆角/阴影均已覆盖） |
| **Design Taste Skill** | 设计方法论 | 色彩校准（单强调色+中性基底）、Anti-AI-Tell 规则、动效克制原则、形状一致性锁 |

### 适配说明

本项目是 **SaaS 产品型仪表盘**（非营销官网），对上述参考做了以下裁剪：

| 原参考特征 | 本项目的调整 |
|------------|-------------|
| Landing page hero 大标题 | 替换为 Dashboard 信息卡片网格 |
| 滚动叙事动画 | 降级为微交互（hover/active/entrance） |
| 极低信息密度（画廊风） | 提升到中等密度，适合日常高频使用 |
| 营销向 Bento 布局 | 保留卡片网格逻辑，用于 Dashboard 小部件 |
| 品牌营销文案 | 替换为功能性标题和操作引导 |

---

## 1. Design Philosophy

### 1.1 设计理念

**"安静的工具，不喧宾夺主。"**

Class2502 是一个学生每天使用的数字空间，设计需要：

- **平静**：中性色调，不制造视觉疲劳
- **清晰**：信息层级明确，一眼找到需要的内容
- **高效**：减少点击深度，常用操作触手可及
- **可靠**：一致的交互模式，不让学生困惑

### 1.2 设计原则

| 原则 | 含义 | 实践 |
|------|------|------|
| **Content First** | 内容优先于装饰 | 去除无意义装饰元素 |
| **Breathing Room** | 充足的留白 | 卡片内 padding 慷慨，模块间距清晰 |
| **One Thing Well** | 每个区域只做一件事 | 通知列表就是列表，不做卡片嵌套卡片 |
| **Predictable** | 可预测的交互 | 同类操作总是出现在相同位置 |
| **Fast to Scan** | 支持快速扫读 | 标题短小，列表紧凑，图标辅助识别 |

### 1.3 反模式（明确禁止）

| 禁止 | 原因 |
|------|------|
| 霓虹发光/外发光按钮 | 廉价感，不符合校园产品调性 |
| 大面积渐变背景 | 增加视觉噪音 |
| 装饰性几何图形 | 分散注意力 |
| 三列等宽功能卡片 | 模板化，页面缺乏节奏 |
| 纯黑 `#000000` | 刺眼，用 off-black |
| 过大标题（`text-6xl` 以上） | 不是营销官网 |
| 图片叠加文字标签 | 粗糙 |
| 滚动提示文字 | 用户知道如何滚动 |
| `Fraunces` / `Instrument_Serif` | AI 模板衬线体 |
| Em-dash (`—`) 作为设计元素 | AI 模板特征，统一使用连字符 `-` |
| 装饰性状态圆点（彩色小圆点） | 非必要不添加 |
| 拟物化/渐变字/毛玻璃泛滥 | 不符合产品调性 |

### 1.4 用户体验目标

```
学生打开平台
    │
    ▼
0.5s ─ 页面加载完成（骨架屏）
    │
    ▼
1s   ─ 扫描 Dashboard 获取关键信息
    │     ├── 今天有什么课？
    │     ├── 有新通知吗？
    │     └── 最近有什么活动？
    │
    ▼
2s   ─ 定位到目标模块，点击进入
    │
    ▼
全程 ─ 无困惑、无等待、无视觉疲劳
```

---

## 2. Brand Identity

### 2.1 品牌核心

| 维度 | 定义 |
|------|------|
| **名称** | Class2502 / 金工2502 |
| **类型** | 数字班级平台 |
| **所属** | 南京财经大学梅西学院金融工程 2502 班 |
| **视觉关键词** | Academic · Modern · Digital · Community · Clean |
| **品牌性格** | 理性、温暖、可靠、年轻 |

### 2.2 Logo 方向

**推荐方案：** 文字标（Wordmark）+ 简洁图形标

- **图形标：** 抽象化的 "2502" 数字连笔，或简约书形/盾形几何
- **文字标：** "金工2502" 使用 Geist 字体的 Medium weight
- **组合：** 图形标在左，文字标在右，水平排列

**使用规则：**
- Sidebar 顶部：图形标 + 文字标
- Login 页：居中大字
- Favicon：纯图形标

### 2.3 品牌色

参见 Section 3 — Color System，Primary 沿用 PRD 指定的 `#2563EB`。

---

## 3. Color System

### 3.1 设计决策

遵循 Design Taste Skill 的 **单强调色（One Accent）** 原则：

- **Neutral Base:** Zinc（锌色，中性偏冷灰，比 Slate 更干净，比 Stone 更现代）
- **Accent:** Blue `#2563EB`（PRD 指定 Primary）
- **单色锁定：** 整个平台所有强调色统一使用此蓝色，不出现第二种强调色

### 3.2 色板

#### Light Mode

| Token | Hex | Tailwind | 用途 |
|-------|-----|----------|------|
| **Background** | `#FAFAFA` | `zinc-50` | 页面底色 |
| **Surface** | `#FFFFFF` | `white` | 卡片、侧边栏 |
| **Surface Elevated** | `#FFFFFF` | `white` | 弹窗、下拉菜单 |
| **Border** | `#E4E4E7` | `zinc-200` | 边框、分割线 |
| **Border Focus** | `#2563EB` | `blue-600` | 聚焦边框 |
| **Text Primary** | `#18181B` | `zinc-900` | 标题、正文 |
| **Text Secondary** | `#52525B` | `zinc-600` | 副标题、描述 |
| **Text Tertiary** | `#A1A1AA` | `zinc-400` | 辅助信息、占位符 |
| **Primary** | `#2563EB` | `blue-600` | 主按钮、选中态、链接 |
| **Primary Hover** | `#1D4ED8` | `blue-700` | 主按钮悬停 |
| **Primary Light** | `#EFF6FF` | `blue-50` | 选中背景、信息提示 |
| **Success** | `#16A34A` | `green-600` | 成功状态、签到 |
| **Warning** | `#F59E0B` | `amber-500` | 警告、待处理 |
| **Error** | `#DC2626` | `red-600` | 错误、删除 |
| **Info** | `#0EA5E9` | `sky-500` | 信息提示 |

#### Dark Mode (Preview - V2 实现)

| Token | Hex | Tailwind |
|-------|-----|----------|
| Background | `#09090B` | `zinc-950` |
| Surface | `#18181B` | `zinc-900` |
| Surface Elevated | `#27272A` | `zinc-800` |
| Border | `#3F3F46` | `zinc-700` |
| Text Primary | `#FAFAFA` | `zinc-50` |
| Text Secondary | `#A1A1AA` | `zinc-400` |
| Text Tertiary | `#71717A` | `zinc-500` |

### 3.3 色彩使用规则

| 规则 | 说明 |
|------|------|
| 单页单强调色 | 全站只用 `blue-600` 一个强调色 |
| 中性色占比 > 90% | 页面视觉面积的 90%+ 是 zinc 中性色系 |
| 功能色仅用于其语义 | green = 成功/签到, red = 错误/删除, amber = 警告 |
| 卡片纯白 | 所有卡片背景统一 `white`，不设彩色卡片背景 |
| 禁止渐变背景 | 任何区域不出现渐变背景 |

### 3.4 Tailwind 配置映射

```typescript
// tailwind.config.ts (shadcn/ui 格式 - CSS Variables)
colors: {
  background: "hsl(0 0% 98%)",        // zinc-50
  foreground: "hsl(240 6% 10%)",       // zinc-900
  card: "hsl(0 0% 100%)",
  border: "hsl(240 5% 84%)",           // zinc-200
  primary: {
    DEFAULT: "hsl(221 83% 53%)",       // blue-600
    foreground: "hsl(0 0% 100%)",
  },
  secondary: {
    DEFAULT: "hsl(240 5% 96%)",        // zinc-100
    foreground: "hsl(240 6% 10%)",     // zinc-900
  },
  muted: {
    DEFAULT: "hsl(240 5% 96%)",        // zinc-100
    foreground: "hsl(240 4% 46%)",     // zinc-500
  },
  destructive: {
    DEFAULT: "hsl(0 72% 51%)",         // red-600
    foreground: "hsl(0 0% 100%)",
  },
}
```

---

## 4. Typography System

### 4.1 字体选择

遵循 Design Taste Skill Section 4.1：**不使用 Inter 作为默认字体**，选择 Geist 作为主字体。

| 用途 | 字体 | 来源 | 理由 |
|------|------|------|------|
| **Sans (主字体)** | **Geist** | Vercel / `next/font` | 现代、清晰、Inter 的优良替代。Linear 风格适配 |
| **Mono (代码/数字)** | **Geist Mono** | Vercel / `next/font` | 与 Geist 完美配对，用于学号、统计数据 |

**加载方式（`next/font`）：**

```typescript
// app/layout.tsx
import { Geist, Geist_Mono } from 'next/font/google';

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
});
```

### 4.2 字号体系

| Scale | Size | Line Height | Weight | 用途 |
|-------|------|-------------|--------|------|
| **h1** | `text-2xl` (24px) | `leading-tight` (1.25) | `font-semibold` (600) | 页面主标题 |
| **h2** | `text-xl` (20px) | `leading-tight` (1.25) | `font-semibold` (600) | Section 标题 |
| **h3** | `text-lg` (18px) | `leading-snug` (1.375) | `font-medium` (500) | 卡片标题 |
| **body-lg** | `text-base` (16px) | `leading-relaxed` (1.625) | `font-normal` (400) | 正文（通知内容） |
| **body** | `text-sm` (14px) | `leading-relaxed` (1.625) | `font-normal` (400) | 列表项、描述 |
| **body-sm** | `text-xs` (13px) | `leading-normal` (1.5) | `font-normal` (400) | 辅助信息、时间戳 |
| **caption** | `text-[11px]` (11px) | `leading-normal` (1.5) | `font-medium` (500) | 标签、徽章 |
| **mono** | `text-sm` (14px) | `leading-normal` (1.5) | `font-normal` (400) | 学号、统计数据 |

### 4.3 排版规则

| 规则 | 说明 |
|------|------|
| 行宽限制 | 正文最大宽度 `max-w-[65ch]` |
| 标题不换行 | 页面标题 ≤ 20 字，卡片标题 ≤ 15 字 |
| 间距大于字号 | 标题与正文间距 ≥ 标题字号 |
| mono 仅用于数据 | 学号、统计数字、代码片段使用 Geist Mono |
| 不用衬线体 | 全站使用 Geist Sans，不混用衬线体 |
| 禁止 em-dash (`—`) | 全站使用连字符 `-`，参见 Design Taste Skill 9.G |
| 斜体下伸部保护 | 如使用斜体且含 `y g j p q`，最小 `leading-[1.1]` + `pb-1` |

---

## 5. Spacing System

### 5.1 间距量表

基于 4px 基准（Tailwind 默认）：

| Token | 值 | Tailwind | 用途 |
|-------|-----|----------|------|
| `space-1` | 4px | `gap-1` / `p-1` | 图标与文字的紧凑间距 |
| `space-2` | 8px | `gap-2` / `p-2` | 表单组件内部间距 |
| `space-3` | 12px | `gap-3` / `p-3` | 卡片内紧凑内容间距 |
| `space-4` | 16px | `gap-4` / `p-4` | **默认组件间距** |
| `space-5` | 20px | `gap-5` / `p-5` | 卡片内标准 padding |
| `space-6` | 24px | `gap-6` / `p-6` | 卡片 padding、列表间距 |
| `space-8` | 32px | `gap-8` / `p-8` | Section 区块间距 |
| `space-12` | 48px | `gap-12` / `py-12` | 页面大区块间距 |
| `space-16` | 64px | `py-16` | 页面顶部/底部留白 |

### 5.2 布局级间距

| 区域 | 间距 | Tailwind |
|------|------|----------|
| 主内容区最大宽度 | 1400px | `max-w-[1400px]` |
| 主内容区水平 padding | 24px | `px-6` |
| 移动端水平 padding | 16px | `px-4` |
| Sidebar 与 Main 间距 | 0（紧贴） | — |
| 页面顶部 padding | 32px | `pt-8` |
| 页面底部 padding | 64px | `pb-16` |

### 5.3 间距使用原则

- **模块间距 > 组件间距：** 不同功能区之间用 `space-8`，同一功能区内用 `space-4`
- **相关靠拢：** 标题与属于它的内容间距 < 标题与上方内容的间距
- **移动端收紧：** 移动端所有间距降低一档（`space-8` → `space-6`）

---

## 6. Border Radius System

### 6.1 形状一致性锁

遵循 Design Taste Skill Section 4.4：全站统一圆角体系。

| 组件类型 | Radius | Tailwind | 说明 |
|----------|--------|----------|------|
| **Button** | 10px | `rounded-[10px]` | 所有按钮统一 |
| **Card** | 16px | `rounded-2xl` | 卡片统一 |
| **Input / Select** | 10px | `rounded-[10px]` | 与按钮统一 |
| **Dialog / Modal** | 20px | `rounded-[20px]` | 弹窗 |
| **Badge** | 9999px | `rounded-full` | 标签全圆 |
| **Avatar** | 9999px | `rounded-full` | 头像全圆 |
| **Dropdown** | 12px | `rounded-xl` | 下拉菜单 |
| **Sidebar** | 0 | `rounded-none` | 侧边栏直角 |
| **Toast** | 12px | `rounded-xl` | 提示消息 |

### 6.2 规则

- **不在同一页面混用多种圆角风格。** 按钮要么全用 `rounded-[10px]`，要么全用 `rounded-full`，不能部分方部分圆。
- 卡片始终使用 `rounded-2xl`（16px），不设例外。

---

## 7. Shadow System

### 7.1 阴影量表

遵循 Design Taste Skill Section 4.4：阴影带背景色调，不用纯黑。

| Level | 用途 | Tailwind | 说明 |
|-------|------|----------|------|
| **None** | 侧边栏、表格、列表 | 无 shadow | 通过 `border` 或留白区分 |
| **Card** | 卡片、面板 | `shadow-sm` | `0 1px 2px 0 rgb(0 0 0 / 0.05)` |
| **Card Hover** | 卡片悬停 | `shadow-md` | `0 4px 6px -1px rgb(0 0 0 / 0.07)` |
| **Dropdown** | 下拉菜单、Popover | `shadow-lg` | `0 10px 15px -3px rgb(0 0 0 / 0.08)` |
| **Dialog** | 弹窗、Modal | `shadow-xl` | `0 20px 25px -5px rgb(0 0 0 / 0.1)` |

### 7.2 规则

- **不用 `shadow-2xl`**（过于浮夸）
- **阴影仅用于 elevation 需求**：同一平面上的信息用 border/留白区分，不用阴影
- **Card 默认无阴影**：`shadow-sm` 即可，不要每个卡片都有大阴影
- **禁止彩色阴影**：不出现 `shadow-blue-500` 等

---

## 8. Component Design

> 基于 shadcn/ui 组件进行品牌化定制。以下所有规格覆盖 shadcn/ui 默认值。

### 8.1 Button

| 变体 | 背景 | 文字 | 边框 | Hover |
|------|------|------|------|-------|
| **Primary** | `bg-blue-600` | `text-white` | 无 | `bg-blue-700` |
| **Secondary** | `bg-zinc-100` | `text-zinc-900` | 无 | `bg-zinc-200` |
| **Ghost** | 透明 | `text-zinc-600` | 无 | `bg-zinc-100` |
| **Outline** | 透明 | `text-zinc-700` | `border-zinc-200` | `bg-zinc-50` |
| **Destructive** | `bg-red-600` | `text-white` | 无 | `bg-red-700` |

**尺寸：**

| Size | Height | Padding X | Font | Radius |
|------|--------|-----------|------|--------|
| **sm** | 36px (`h-9`) | `px-3` | `text-sm` | `rounded-[10px]` |
| **default** | 40px (`h-10`) | `px-4` | `text-sm` | `rounded-[10px]` |
| **lg** | 44px (`h-11`) | `px-6` | `text-base` | `rounded-[10px]` |
| **icon** | 40px (`h-10 w-10`) | — | — | `rounded-[10px]` |

**状态：**

| 状态 | 表现 |
|------|------|
| **Default** | 标准样式 |
| **Hover** | 背景加深 1 档 |
| **Active** | `scale-[0.98]`（微按下效果） |
| **Focus** | `ring-2 ring-blue-500 ring-offset-2` |
| **Disabled** | `opacity-50 cursor-not-allowed` |
| **Loading** | 图标旋转 + disabled |

**CTA 按钮文本检查（Design Taste 4.5）：**
- 按钮文本必须在桌面端一行显示（不换行）
- 主 CTA ≤ 3 个词
- 按钮文字与背景对比度 ≥ WCAG AA（4.5:1）

---

### 8.2 Card

**统一规格：**

```css
bg-white
rounded-2xl
p-6
shadow-sm
border border-zinc-100
```

**变体：**

| 变体 | 差异 |
|------|------|
| **Default** | 标准规格 |
| **Hoverable** | + `hover:shadow-md transition-shadow duration-200` |
| **Flat** | `shadow-none border-zinc-200` |
| **Interactive** | + `cursor-pointer hover:border-zinc-300` |

**使用场景：**

| 页面 | 卡片用途 |
|------|----------|
| Dashboard | 今日课程 / 最近通知 / 最近活动 / 统计卡片 |
| 通知列表 | 通知条目（Flat 变体） |
| 课程详情 | 课件列表、课程信息 |
| 活动详情 | 活动信息、参与者列表 |
| 个人中心 | 资料卡片 |

**卡片内布局规则：**
- 卡片内容区域不嵌套子卡片
- 卡片标题使用 `text-lg font-medium`
- 卡片描述使用 `text-sm text-zinc-600`

---

### 8.3 Input

**规格：**

```css
h-10
px-4
rounded-[10px]
border border-zinc-200
bg-white
text-sm
placeholder:text-zinc-400
```

**状态：**

| 状态 | 边框 |
|------|------|
| Default | `border-zinc-200` |
| Hover | `border-zinc-300` |
| Focus | `border-blue-500 ring-2 ring-blue-100` |
| Error | `border-red-500 ring-2 ring-red-50` |
| Disabled | `bg-zinc-50 opacity-50 cursor-not-allowed` |

**文件上传 Input：**

```css
border-2 border-dashed border-zinc-200
hover:border-blue-400
rounded-2xl
p-8
text-center
cursor-pointer
```

**规则：**
- Label 始终位于 Input 上方（不侧置）
- 不依赖 placeholder 作为 label
- 错误信息在 Input 下方，使用 `text-red-600 text-xs`

---

### 8.4 Badge

**规格：**

```css
inline-flex items-center
rounded-full
px-2.5 py-0.5
text-[11px] font-medium
```

**变体：**

| 变体 | 背景 | 文字 |
|------|------|------|
| **Default** | `bg-zinc-100` | `text-zinc-700` |
| **Primary** | `bg-blue-50` | `text-blue-700` |
| **Success** | `bg-green-50` | `text-green-700` |
| **Warning** | `bg-amber-50` | `text-amber-700` |
| **Danger** | `bg-red-50` | `text-red-700` |

**使用场景：**

| Badge | 含义 |
|-------|------|
| `紧急` (Warning) | 紧急通知 |
| `活动` (Primary) | 活动类通知 |
| `学术` (Primary) | 学业类通知 |
| `已报名` (Success) | 活动报名状态 |
| `进行中` (Success) | 活动进行中 |
| `必修` / `选修` (Default) | 课程类型 |
| `班委` (Primary) | 成员角色标识 |

---

### 8.5 Dialog

**规格：**

```css
bg-white
rounded-[20px]
p-6
shadow-xl
max-w-md
w-[calc(100%-2rem)]
```

**结构：**
```
┌─────────────────────────────┐
│  Title (text-lg font-medium)│
│  Description (text-sm zinc) │
│                             │
│  [Body Content]             │
│                             │
│        [Cancel]  [Confirm]  │
└─────────────────────────────┘
```

**动画：** 使用 Framer Motion `AnimatePresence` + `scale`/`opacity` 过渡。

---

### 8.6 Dropdown

**规格：**

```css
bg-white
rounded-xl
shadow-lg
border border-zinc-100
p-1
min-w-[160px]
```

---

### 8.7 Table

**规格：**

| 部位 | 样式 |
|------|------|
| 表头 | `bg-zinc-50 text-xs font-medium text-zinc-500 uppercase tracking-wider` |
| 行 | `border-b border-zinc-100` |
| 行 Hover | `bg-zinc-50/50` |
| 单元格 | `px-4 py-3 text-sm` |
| 圆角 | `rounded-2xl` (表格外层容器) |

**使用场景：** 管理后台学员列表、活动参与者列表。

---

### 8.8 Sidebar 导航项

**规格：**

```css
flex items-center gap-3
px-3 py-2
rounded-[10px]
text-sm font-medium
text-zinc-600
hover:bg-zinc-100 hover:text-zinc-900
transition-colors duration-150
```

**Active 态：**

```css
bg-zinc-100
text-zinc-900
font-medium
```

**Sidebar 底部用户区：**

```css
border-t border-zinc-200
p-4
flex items-center gap-3
```

---

### 8.9 Empty State

**规格：**

```css
flex flex-col items-center justify-center
py-16 px-4
text-center
```

**内容：**
- 图标：`text-zinc-300` 的 Lucide 图标（48px）
- 标题：`text-lg font-medium text-zinc-600`
- 描述：`text-sm text-zinc-400`
- 操作按钮：引导用户创建第一条数据

---

### 8.10 Loading Skeleton

**规则：** 不使用通用圆形 spinner。Skeleton 形状需匹配最终内容的布局。

```css
bg-zinc-200
animate-pulse
rounded
```

**示例：**

| 加载内容 | Skeleton |
|----------|----------|
| 通知列表 | 3 行 `h-4 w-full` + `h-4 w-3/4` 重复 |
| 课程卡片 | `h-32 w-full rounded-2xl` |
| 头像 | `h-10 w-10 rounded-full` |
| 标题 | `h-6 w-2/3 rounded` |

---

## 9. Layout System

### 9.1 Desktop Layout (≥ 1024px)

```
┌──────┬──────────────────────────────────────────────┐
│      │                                              │
│      │  Header (optional page title area)            │
│      │                                              │
│ Side │ ──────────────────────────────────────────── │
│ bar  │                                              │
│      │                                              │
│ 240px│  Main Content Area                           │
│      │  max-w-[1400px] (total)                      │
│      │  px-6                                        │
│      │                                              │
│      │                                              │
│      │                                              │
└──────┴──────────────────────────────────────────────┘
```

**Sidebar 规格：**

```css
w-[240px]
min-h-screen
bg-white
border-r border-zinc-200
flex flex-col
```

**Sidebar 结构：**

```
┌──────────────┐
│  Logo        │  ← 顶部品牌区
│  (图形+文字)  │
├──────────────┤
│  Dashboard   │  ← 主导航
│  通知         │
│  课程         │
│  学习资源     │
│  班级成员     │
│  班级相册     │
│  活动         │
│  文件中心     │
├──────────────┤
│  后台管理     │  ← 仅管理员/班委可见
├──────────────┤
│  spacer      │  ← flex-1 自动撑开
├──────────────┤
│  用户信息     │  ← 底部用户区
└──────────────┘
```

### 9.2 Mobile Layout (< 1024px)

```
┌───────────────────────────┐
│  Top Bar (48px)           │
│  [hamburger] Title  [···]│
├───────────────────────────┤
│                           │
│  Main Content             │
│  px-4                     │
│                           │
│  (full width, single col) │
│                           │
│                           │
├───────────────────────────┤
│  Bottom Nav (64px)        │
│  首页 通知 课程 活动 我的   │
└───────────────────────────┘
```

**Bottom Navigation 规格：**

```css
fixed bottom-0 left-0 right-0
h-16
bg-white
border-t border-zinc-200
flex items-center justify-around
px-2
safe-area-inset-bottom
z-40
```

**移动端规则：**
- 卡片在移动端始终全宽
- 表格变为卡片列表展示
- 多列 Grid 强制单列
- Sidebar 变为可滑出的 Drawer

### 9.3 响应式断点

| 断点 | 宽度 | 布局 |
|------|------|------|
| **Mobile** | < 640px | 单列 + 底部导航 |
| **Tablet** | 640px - 1023px | 单列 + 可选侧边栏 |
| **Desktop** | ≥ 1024px | Sidebar + 主内容区 |

### 9.4 主内容区 Grid

**Dashboard 卡片 Grid：**

```css
grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6
```

**列表页布局：**

```css
flex flex-col gap-4
max-w-4xl          /* 列表页不铺满，中间收窄 */
mx-auto
```

**详情页布局：**

```css
max-w-3xl          /* 内容阅读最佳宽度 */
mx-auto
```

---

## 10. Page Templates

### 10.1 Login Page

```
┌─────────────────────────────────────────────┐
│                                             │
│             [Logo + 金工2502]                │
│                                             │
│         ┌─────────────────────┐             │
│         │  学号               │             │
│         │  ┌─────────────────┐│             │
│         │  │ 输入6位学号      ││             │
│         │  └─────────────────┘│             │
│         │                     │             │
│         │  密码               │             │
│         │  ┌─────────────────┐│             │
│         │  │ ··············· ││             │
│         │  └─────────────────┘│             │
│         │                     │             │
│         │  [      登 录     ] │             │
│         │                     │             │
│         │  忘记密码? 联系管理员 │             │
│         └─────────────────────┘             │
│                                             │
└─────────────────────────────────────────────┘

页面背景: bg-zinc-50
卡片居中: min-h-screen flex items-center justify-center
Logo: 48px 图形标 + text-xl 文字标
卡片: bg-white rounded-2xl shadow-sm p-8 w-[400px] max-w-[calc(100%-2rem)]
间距: gap-4
```

### 10.2 Dashboard

```
┌──────────────────────────────────────────────────┐
│  Dashboard                    [搜索框] [头像]    │
│                                                   │
│  ┌── Welcome Banner ──────────────────────────┐  │
│  │  下午好，张三  今天是2026年7月25日 星期三     │  │
│  │  今日有 3 节课                               │  │
│  └────────────────────────────────────────────┘  │
│                                                   │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐    │
│  │ 今日   │ │ 本周   │ │ 本月   │ │ 最近   │    │
│  │ 课程   │ │ 通知   │ │ 活动   │ │ 文件   │    │
│  │  3 门  │ │  5 条  │ │  2 个  │ │ 12 个  │    │
│  └────────┘ └────────┘ └────────┘ └────────┘    │
│                                                   │
│  ┌── 今日课程 ────────┐ ┌── 最近通知 ────────┐   │
│  │ 高等数学 1-3节     │ │ [紧急] 期末考试... │   │
│  │ Python   4-5节     │ │ [活动] 班级聚会... │   │
│  │ 金融学   6-7节     │ │ [通知] 调课通知... │   │
│  └────────────────────┘ └────────────────────┘   │
│                                                   │
│  ┌── 最近活动 ─────────────────────────────────┐  │
│  │  班级团建  7月30日  已报名 25人             │  │
│  │  运动会    8月5日   报名中                  │  │
│  └────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────┘
```

**Dashboard 布局规则：**
- Stats Cards: `grid-cols-2 lg:grid-cols-4 gap-4`
- 主区域: `grid-cols-1 lg:grid-cols-2 gap-6`
- 全宽区域: 底部活动/通知可跨全宽

### 10.3 List Page（通知列表为例）

```
┌────────────────────────────────────┐
│  通知中心                          │
│  [全部] [紧急] [活动] [学术] [其他]│
│                       [+发布通知]  │
├────────────────────────────────────┤
│  ┌──────────────────────────────┐  │
│  │ [📌] 期末考试安排            │  │
│  │ 2026-01-15 · 教务处 · [紧急] │  │
│  └──────────────────────────────┘  │
│  ┌──────────────────────────────┐  │
│  │ 关于调课的通知               │  │
│  │ 2026-01-14 · 辅导员 · [通知] │  │
│  └──────────────────────────────┘  │
│  ┌──────────────────────────────┐  │
│  │ 班级聚会活动通知             │  │
│  │ 2026-01-13 · 班长 · [活动]   │  │
│  └──────────────────────────────┘  │
│                   ← 1  2  3 ... → │
└────────────────────────────────────┘
```

**列表页组件：**
- 顶部：标题 + 分类 Tab/Filter + 操作按钮
- 主体：`flex flex-col gap-3`
- 条目：Flat Card 变体，含标题/摘要/时间/分类标签
- 底部：分页器

### 10.4 Detail Page（课程详情为例）

```
┌──────────────────────────────────────────┐
│  ← 返回课程列表                          │
│                                          │
│  ┌── 课程信息 ─────────────────────────┐  │
│  │ 高等数学 · MATH201                   │  │
│  │ 授课教师：王教授                     │  │
│  │ 学分：4.0 · 必修                    │  │
│  │ 周一 1-3节 · 教学楼A201             │  │
│  └────────────────────────────────────┘  │
│                                          │
│  课件资料                    [上传课件]  │
│  ┌────────────────────────────────────┐  │
│  │ 📄 第一章-函数与极限.pdf   2.3MB   │  │
│  │ 📄 第二章-导数.pdf         1.8MB   │  │
│  │ 📊 第三章-积分.pptx        5.1MB   │  │
│  └────────────────────────────────────┘  │
└──────────────────────────────────────────┘
```

### 10.5 Admin Page

与主 Layout 一致（Desktop Sidebar），但 Sidebar 中增加"后台管理"入口。

**Admin 特有页面：**
- 学生管理 → Table 布局
- 角色管理 → Table 布局
- 回收站 → 列表 + 恢复/永久删除操作

---

## 11. Animation System

### 11.1 动画哲学

遵循 Design Taste Skill：**MOTION_INTENSITY = 4（Fluid CSS）**。

- 动画必须有明确目的（层级/反馈/状态转换/叙事），不因为"好看"而加
- 默认无动画
- 仅用 `transform` 和 `opacity`（GPU 加速）
- 尊重 `prefers-reduced-motion`

### 11.2 Framer Motion 使用规范

| 场景 | 实现 | 时长 | Easing |
|------|------|------|--------|
| **页面进入** | `opacity` + `y: 8` → 0 | 0.3s | `[0.16, 1, 0.3, 1]` |
| **列表项进入** | 同上 + `delay: index * 0.03` | 0.3s | 同上 |
| **Card Hover** | `scale: 1.01` + `shadow-md` | 0.2s | `ease-out` |
| **Button Active** | `scale: 0.98` | 0.1s | `ease-out` |
| **Dialog 打开** | `scale: 0.95 → 1` + `opacity` | 0.2s | `[0.16, 1, 0.3, 1]` |
| **Sidebar 展开** | `x: -240 → 0` (Drawer) | 0.3s | `[0.16, 1, 0.3, 1]` |
| **Skeleton Pulse** | CSS `animate-pulse` | 1.5s | CSS default |

### 11.3 禁止的动画

| 禁止 | 原因 |
|------|------|
| 页面滚动动画/视差 | 不是营销页 |
| 无限循环动画（除 Skeleton） | 分散注意力 |
| 大型入场编排 | 浪费加载时间 |
| GSAP ScrollTrigger | 不需要滚动叙事 |
| `window.addEventListener('scroll')` | 性能差，用 Motion `useScroll()` |
| 毛玻璃悬停效果泛滥 | 保持干净 |
| 粒子/3D/Three.js | 过度设计 |

### 11.4 代码示例

```typescript
// 页面进入动画
"use client";
import { motion } from "motion/react";

export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

// 列表项 Stagger
export function ListStagger({ items }: { items: React.ReactNode[] }) {
  return (
    <>
      {items.map((item, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.3,
            delay: i * 0.03,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {item}
        </motion.div>
      ))}
    </>
  );
}

// 按钮微交互（CSS only，不用 Motion）
// className: "active:scale-[0.98] transition-transform duration-100"
```

---

## 12. Responsive Design

### 12.1 断点策略

| 断点 | Tailwind | 策略 |
|------|----------|------|
| Mobile S | `< 640px` | 全宽单列，底部导航 |
| Mobile L | `sm:` 640px | 全宽单列 |
| Tablet | `md:` 768px | 双列卡片 |
| Desktop | `lg:` 1024px | Sidebar + 主内容 + 多列 Grid |
| Wide | `xl:` 1280px | 更多列可用 |
| Ultra-wide | `2xl:` 1536px | 内容居中最大 1400px |

### 12.2 移动端优先规则

```
思考顺序: Mobile First → Tablet → Desktop

1. 先设计 < 640px 单列布局
2. md: 增加列数
3. lg: 增加 Sidebar
4. xl+: 增加内容宽度
```

### 12.3 关键响应式行为

| 组件 | Desktop | Mobile |
|------|---------|--------|
| 导航 | Sidebar (240px) | Bottom Nav (5 项) + Drawer |
| 卡片网格 | 2-4 列 | 1 列全宽 |
| 表格 | `<table>` | 卡片列表替代 |
| Dialog | 居中弹窗 | 底部 Sheet |
| 分页 | 完整分页组件 | 简化（仅上下页） |
| 文件上传区 | 拖拽上传 | 点击上传按钮 |
| 搜索 | 顶部搜索框 | 独立搜索页或顶部栏 |

---

## 13. Accessibility

### 13.1 最低标准

| 标准 | 要求 |
|------|------|
| 颜色对比度 | WCAG AA（正文 4.5:1，大文字 3:1） |
| 键盘导航 | 所有交互元素可通过 Tab/Enter/Escape 操作 |
| Focus 可见 | 所有可聚焦元素有明显 `focus-visible` 环 |
| 语义 HTML | 正确使用 `nav`/`main`/`article`/`section`/`h1-h3` |
| 图片 Alt | 所有 `<Image>` 提供 `alt` 属性 |
| ARIA | 动态内容使用 `aria-label`/`aria-live` |

### 13.2 具体落地

```css
/* Focus ring 统一 */
*:focus-visible {
  @apply outline-none ring-2 ring-blue-500 ring-offset-2;
}

/* Skip to content (键盘用户跳过导航) */
<a href="#main-content" class="sr-only focus:not-sr-only ...">
  跳转到主内容
</a>
```

### 13.3 Reduced Motion

```typescript
// 检测用户偏好
import { useReducedMotion } from "motion/react";

const reduce = useReducedMotion();

// 在动画组件中：
initial={reduce ? false : { opacity: 0, y: 8 }}
```

---

## 14. Frontend Implementation Rules

### 14.1 文件位置

```
components/
├── ui/              # shadcn/ui 基础组件 (button, card, input, badge, dialog...)
├── layout/          # Sidebar, MobileNav, TopBar, Shell
├── common/          # EmptyState, LoadingSkeleton, PageTransition, FileUpload
└── features/        # 业务组件
    ├── notice/      # NoticeCard, NoticeList, NoticeForm
    ├── course/      # CourseCard, CourseGrid, CourseFileList
    ├── activity/    # ActivityCard, ActivityForm, RegistrationList
    ├── album/       # AlbumGrid, PhotoUploader, PhotoViewer
    ├── resource/    # ResourceCard, ResourceFilter
    ├── file/        # FileList, FolderTree, FileUploader
    └── admin/       # StudentTable, StatsCard, ImportDialog

app/
├── (auth)/          # 登录/改密
├── (dashboard)/     # 主布局 (Sidebar + Main)
│   ├── page.tsx     # Dashboard
│   ├── notices/
│   ├── courses/
│   ├── resources/
│   ├── members/
│   ├── albums/
│   ├── activities/
│   ├── files/
│   ├── profile/
│   └── admin/
└── api/
    └── download/    # 文件下载 Route Handler
```

### 14.2 组件命名

| 类型 | 命名 | 示例 |
|------|------|------|
| UI 组件 | PascalCase | `Button`, `Card`, `Dialog` |
| 业务组件 | PascalCase + 功能后缀 | `NoticeCard`, `CourseForm`, `AlbumGrid` |
| Layout 组件 | PascalCase | `Sidebar`, `MobileNav`, `AppShell` |
| Server Action 文件 | camelCase | `notice.ts`, `activity.ts` |
| 页面文件 | page.tsx | Next.js 约定 |

### 14.3 Tailwind 使用规则

| 规则 | 说明 |
|------|------|
| **禁止 inline style** | 所有样式通过 Tailwind class 或 CSS Module |
| **禁止重复 class 组合** | 抽取为组件或 `@apply` |
| **禁止随意增加颜色** | 仅使用 Section 3 定义的色板 |
| **禁止 `!important`** | 通过特异性或组件变体解决 |
| **Class 排序** | 布局 → 间距 → 颜色 → 边框 → 圆角 → 阴影 → 字体 |
| **优先使用语义化 Token** | 用 `bg-primary` 不用 `bg-blue-600`（shadcn 模式） |

### 14.4 禁止事项

| 禁止 | 说明 |
|------|------|
| 裸 `<a>` 标签 | 使用 Next.js `<Link>` |
| 裸 `<img>` 标签 | 使用 Next.js `<Image>` |
| `any` 类型 | TypeScript strict mode |
| `useState` 追踪连续值 | 使用 Motion `useMotionValue` |
| 硬编码字符串 | 抽取为常量或 i18n key |
| 组件超过 300 行 | 拆分 |
| 未处理的 Promise | 使用 `void` 或 `.catch()` |
| 直接操作 DOM | 使用 React 声明式 |

---

## 15. Design Checklist

### 15.1 开发页面前必须检查

- [ ] 颜色是否全部来自色板（Section 3）？没有自定义 hex？
- [ ] 组件是否匹配 Component Design（Section 8）规格？
- [ ] 字号是否匹配 Typography System（Section 4）？
- [ ] 间距是否匹配 Spacing System（Section 5）？
- [ ] 响应式断点是否正确？Mobile/Tablet/Desktop 三种状态都测试过？
- [ ] 是否有 Skeleton 加载态？
- [ ] 是否有 Empty State（空数据时）？
- [ ] 是否有 Error State（请求失败时）？
- [ ] Focus 环是否可见？（`focus-visible:ring-2`）
- [ ] 按钮对比度是否达标？（WCAG AA）
- [ ] 图片有 alt 文本吗？
- [ ] 移动端导航是否正确切换为 Bottom Nav？
- [ ] 动画是否在 `prefers-reduced-motion` 下禁用？
- [ ] 有没有使用 em-dash（`—`）？
- [ ] 有没有装饰性彩色圆点？
- [ ] 没有 Inter 字体？（已替换为 Geist）
- [ ] 没有纯黑 `#000000`？
- [ ] 没有渐变背景？

### 15.2 发布前额外检查

- [ ] Light mode 视觉效果正确？
- [ ] Dark mode 预留的 CSS Variable 结构正确？（V2 实现）
- [ ] Core Web Vitals: LCP < 2.5s, CLS < 0.1?
- [ ] 所有页面 `<title>` + `<meta description>` 已设置？

---

> **下一步：** 进入 `05_Coding_Standard.md` — 开发规范

---

## 16. Campus Daily Dashboard

### 16.1 专用色彩 Token

Campus Daily Dashboard 的侧栏与日刊内容区可使用下列局部 token；它们服务于深墨绿导航、纸张底色和低对比信息分隔，不替代 Section 3 的全站语义色。

| Token | 值 | 用途 |
|------|------|------|
| `--dashboard-forest` | `#173e33` | 深墨绿侧栏、主标题与高权重文字 |
| `--dashboard-forest-soft` | `#28594a` | 次级文字 |
| `--dashboard-paper` | `#f7f5ed` | 日刊主画布 |
| `--dashboard-paper-muted` | `#efeee6` | 列表 hover 与弱层级底色 |
| `--dashboard-sage` | `#7da393` | 统计图标与课程兜底色 |
| `--dashboard-amber` | `#d99a46` | 侧栏当前项、日刊标记与重点提示 |
| `--dashboard-line` | `rgba(29, 43, 38, .13)` | 分隔线与轮廓 |

### 16.2 结构与动效边界

- 首页依次呈现日刊 Masthead、统计 strip、真实的今日课程、最新通知和临近活动；不为版式添加解释性文案。
- Dashboard 使用真实 OGL `ParticlesBackground` 作为主画布内的背景层：仅用 sage `#7da393`、amber `#d99a46`、forest `#1d2b26`，桌面最多 32 个粒子、移动端自动降至 24 个；速度 `0.025`、小粒径、透明粒子、无旋转且不响应悬停。它位于内容下方，不承载信息、不遮挡也不捕获交互。
- 内容错峰入场仅限 Dashboard 首页：按区块递增延迟，单段为 `0.36s`，不用于其他页面或列表刷新。
- 所有上述动效必须遵从 `prefers-reduced-motion`：背景停止、入场无位移且无延迟；加载态保持与最终页面相同的结构层级。
