---
version: alpha
name: "Neutral"
description: "Bean Club 的 UI 設計系統，由 Tiny UI Design 匯出。"
omitted:
  - section: motion
    reason: "元件為靜態設計稿，沒有定義動態"
colors:
  primary: "#171717"
  primary-foreground: "#FAFAFA"
  secondary: "#F5F5F5"
  secondary-foreground: "#171717"
  background: "#FFFFFF"
  surface: "#FAFAFA"
  text: "#0A0A0A"
  text-muted: "#737373"
  border: "#E5E5E5"
  success: "#16A34A"
  warning: "#D97706"
  danger: "#DC2626"
  info: "#2563EB"
typography:
  h1:
    fontFamily: "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, \"Noto Sans TC\", sans-serif"
    fontSize: 31px
    fontWeight: 600
    lineHeight: 1.2
  h2:
    fontFamily: "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, \"Noto Sans TC\", sans-serif"
    fontSize: 25px
    fontWeight: 600
    lineHeight: 1.25
  h3:
    fontFamily: "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, \"Noto Sans TC\", sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, \"Noto Sans TC\", sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, \"Noto Sans TC\", sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, \"Noto Sans TC\", sans-serif"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.25
  label-lg:
    fontFamily: "system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, \"Noto Sans TC\", sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
rounded:
  sm: 4px
  md: 8px
  lg: 12px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
components:
  alert-warning:
    backgroundColor: "#FDF2EA"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "16px"
    typography: "{typography.small}"
  avatar-circle:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
    rounded: "{rounded.full}"
    typography: "{typography.body}"
    size: "40px"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    padding: "16px"
    typography: "{typography.label}"
  card-default:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "20px"
  card-outlined:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "20px"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "12px"
    typography: "{typography.small}"
  tabs-underline:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.label}"
---

# Bean Club

## Overview

「Bean Club」的設計系統。Theme 為「Neutral」，內建預設 theme。

整體風格：淺色背景、中等圓角（md 8px）、以陰影區分層次，字型氣質為 system-sans。

## Colors

| Token | 值 | 用途 |
| --- | --- | --- |
| `colors.primary` | `\#171717` | 主要動作（主按鈕、選取中的核取方塊與開關、focus 外框） |
| `colors.primary-foreground` | `\#FAFAFA` | 放在 primary 上的文字與圖示 |
| `colors.secondary` | `\#F5F5F5` | 次要按鈕、hover 底色、Tabs pills 底色、頭像底色 |
| `colors.secondary-foreground` | `\#171717` | 放在 secondary 上的文字 |
| `colors.background` | `\#FFFFFF` | 頁面與畫板底色、輸入框底色 |
| `colors.surface` | `\#FAFAFA` | 卡片等浮在背景上的容器 |
| `colors.text` | `\#0A0A0A` | 主要文字 |
| `colors.text-muted` | `\#737373` | 說明文字、placeholder、未選取的 Tab |
| `colors.border` | `\#E5E5E5` | 輸入框、卡片與分隔線的邊框 |
| `colors.success` | `\#16A34A` | 成功狀態（Badge、Alert） |
| `colors.warning` | `\#D97706` | 警告狀態（Badge、Alert） |
| `colors.danger` | `\#DC2626` | 錯誤與破壞性動作（destructive 按鈕、欄位錯誤） |
| `colors.info` | `\#2563EB` | 一般提示（Alert info） |

## Typography

內文字型 `system-sans`，標題字型 `system-sans`；基準字級 16px，級距倍率 1.25。字重只用 400（一般）與 600（粗體）。

| Token | 字級 | 字重 | 行高 | 用途 |
| --- | --- | --- | --- | --- |
| `typography.h1` | 31px | 600 | 1.2 | 頁面主標題 |
| `typography.h2` | 25px | 600 | 1.25 | 區塊標題、大頭像文字 |
| `typography.h3` | 20px | 600 | 1.3 | 卡片標題、Alert 標題 |
| `typography.body` | 16px | 400 | 1.5 | 內文 |
| `typography.small` | 13px | 400 | 1.4 | 說明文字、表單欄位、Badge |
| `typography.label` | 13px | 600 | 1.25 | 按鈕、欄位標籤、Tabs |
| `typography.label-lg` | 16px | 600 | 1.25 | 大尺寸按鈕 |

## Layout

匯出的 HTML 是絕對定位的視覺參考，只代表各斷點的設計畫面。實作時依本段的群組結構改用 flex／grid 排版，並在斷點之間做 responsive 過渡，不要沿用絕對座標。

### 斷點

- desktop：1440px
- mobile：390px

### 間距系統

基本單位 4px，密度 comfortable，每級 4px。Token：`spacing.xs` 4px、`spacing.sm` 8px、`spacing.md` 16px、`spacing.lg` 24px、`spacing.xl` 32px。

### 群組結構

每個畫板依閱讀順序（由上而下、由左而右）列出元素。粗體為群組，標示排列方向、間距、對齊與窄螢幕行為；子層縮排列在群組下。

#### Landing

本頁有 2 個斷點的畫板：Desktop（1440px）、Mobile（390px）。不同畫板中名稱相同的元素是同一個元素，實作時只寫一份，用 media query 切換排列。
- Mobile（390px）隱藏：Nav

Desktop（desktop，1440×1024，`@landing/desktop-1440.html`）：

- **Header**：橫向（row），間距 24px，對齊 center，窄螢幕：維持相同排列（x 24、y 20、1392×40）。備註：Logo 靠左、CTA 靠右；窄螢幕隱藏 Nav
  - Logo（Avatar，x 0、y 0、40×40）
  - Nav（Tabs，x 456、y 0、480×40）
  - CTA（Button，x 1272、y 0、120×40）
- Hero（Card，x 24、y 100、1392×280）
- **Features**：橫向（row），間距 24px，對齊 stretch，窄螢幕：改為直向堆疊（x 24、y 412、1392×200）
  - Feature 1（Card，x 0、y 0、448×200）
  - Feature 2（Card，x 472、y 0、448×200）
  - Feature 3（Card，x 944、y 0、448×200）
- **Signup**：橫向（row），間距 16px，對齊 end，窄螢幕：改為直向堆疊（x 24、y 644、576×64）
  - Email（Input，x 0、y 0、400×64）
  - Subscribe（Button，x 416、y 24、160×40）
- Notice（Alert，x 24、y 740、1392×80）

Mobile（mobile，390×1260，`@landing/mobile-390.html`）：

- **Header**：橫向（row），間距 16px，對齊 center，窄螢幕：未指定（x 16、y 16、358×40）
  - Logo（Avatar，x 0、y 0、40×40）
  - CTA（Button，x 238、y 0、120×40）
- Hero（Card，x 16、y 80、358×240）
- **Features**：直向（column），間距 24px，窄螢幕：未指定（x 16、y 344、358×564）
  - Feature 1（Card，x 0、y 0、358×172）
  - Feature 2（Card，x 0、y 196、358×172）
  - Feature 3（Card，x 0、y 392、358×172）
- **Signup**：直向（column），間距 12px，窄螢幕：未指定（x 16、y 932、358×120）
  - Email（Input，x 0、y 0、358×64）
  - Subscribe（Button，x 0、y 76、358×44）
- Notice（Alert，x 16、y 1076、358×112）

## Elevation & Depth

| 層級 | CSS box-shadow | 使用時機 |
| --- | --- | --- |
| sm | `0 1px 2px rgba(0, 0, 0, 0.05)` | 卡片（default） |
| md | `0 4px 12px rgba(0, 0, 0, 0.08)` | 浮起的卡片（elevated） |
| lg | `0 12px 32px rgba(0, 0, 0, 0.12)` | 彈出層、選單等最上層元素 |

## Shapes

| Token | 圓角 | 使用時機 |
| --- | --- | --- |
| `rounded.sm` | 4px | 小按鈕、核取方塊 |
| `rounded.md` | 8px | 按鈕、輸入框、Alert、Tabs pills、圓角頭像 |
| `rounded.lg` | 12px | 卡片、大按鈕 |
| `rounded.full` | 9999px | Badge、圓形頭像、單選按鈕、開關 |

## Components

各元件的 token 見 YAML 前置的 `components`。HTML 檔中元件外層帶 `data-node`（元素名稱）與 `data-component`（元件類型）。

- **Avatar** → `@landing/desktop-1440.html`、`@landing/mobile-390.html` — `avatar-circle`；元素：Logo
- **Tabs** → `@landing/desktop-1440.html` — `tabs-underline`；元素：Nav
- **Button** → `@landing/desktop-1440.html`、`@landing/mobile-390.html` — `button-primary`；元素：CTA、Subscribe
- **Card** → `@landing/desktop-1440.html`、`@landing/mobile-390.html` — `card-default`、`card-outlined`；元素：Hero、Feature 1、Feature 2、Feature 3
- **Input** → `@landing/desktop-1440.html`、`@landing/mobile-390.html` — `input`；元素：Email
- **Alert** → `@landing/desktop-1440.html`、`@landing/mobile-390.html` — `alert-warning`；元素：Notice

## Screens

每個頁面 × 畫板的元素清單。text 類 props 一律列出（畫面上的文字內容），其他 props 只列與預設不同的值；override 是元素自己覆寫 theme 的樣式。

### Landing / Desktop（1440×1024）

檔案：`@landing/desktop-1440.html`

- **Header**（群組）
  - Logo：Avatar（initials: 「BC」）
  - Nav：Tabs（items: 「方案, 產地, 常見問題」）
  - CTA：Button（text: 「立即訂閱」）
- Hero：Card（title: 「手沖咖啡訂閱」；description: 「精品咖啡豆每月寄到家，從產地到杯子不超過 14 天。」）
- **Features**（群組）
  - Feature 1：Card（title: 「每月新豆」；description: 「每月寄送兩款當季單品豆，附風味卡。」；variant: 「outlined」）
  - Feature 2：Card（title: 「彈性暫停」；description: 「出國或喝不完時，隨時暫停下個月的配送。」；variant: 「outlined」）
  - Feature 3：Card（title: 「免運到府」；description: 「台灣本島免運，週三烘焙、週四出貨。」；variant: 「outlined」）
- **Signup**（群組）
  - Email：Input（label: 「Email」；placeholder: 「you@example.com」；helperText: 「請確認輸入內容」）
  - Subscribe：Button（text: 「訂閱電子報」）
- Notice：Alert（title: 「假期公告」；description: 「1/27～2/2 暫停出貨，2/3 起依序寄出。」；variant: 「warning」）

### Landing / Mobile（390×1260）

檔案：`@landing/mobile-390.html`

- **Header**（群組）
  - Logo：Avatar（initials: 「BC」）
  - CTA：Button（text: 「立即訂閱」）
- Hero：Card（title: 「手沖咖啡訂閱」；description: 「精品咖啡豆每月寄到家，從產地到杯子不超過 14 天。」）
- **Features**（群組）
  - Feature 1：Card（title: 「每月新豆」；description: 「每月寄送兩款當季單品豆，附風味卡。」；variant: 「outlined」）
  - Feature 2：Card（title: 「彈性暫停」；description: 「出國或喝不完時，隨時暫停下個月的配送。」；variant: 「outlined」）
  - Feature 3：Card（title: 「免運到府」；description: 「台灣本島免運，週三烘焙、週四出貨。」；variant: 「outlined」）
- **Signup**（群組）
  - Email：Input（label: 「Email」；placeholder: 「you@example.com」；helperText: 「請確認輸入內容」）
  - Subscribe：Button（text: 「訂閱電子報」）
- Notice：Alert（title: 「假期公告」；description: 「1/27～2/2 暫停出貨，2/3 起依序寄出。」；variant: 「warning」）
