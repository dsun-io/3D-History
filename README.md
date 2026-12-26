<div align="center">

![史脉沙盘 · 1914—2026 全球历史地缘 3D 沙盘](assets/banner.svg)

# 史脉沙盘 · 1914—2026

**以全球 3D 地形沙盘，回放一百一十二年的世界格局与中国脉络**

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.188-000000?logo=threedotjs&logoColor=white)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
<br/>
![88 个历史大事件](https://img.shields.io/badge/88-历史大事件-d4a853)
![8 个地缘时代](https://img.shields.io/badge/8-地缘时代-d4a853)
![6 大历史领域](https://img.shields.io/badge/6-大历史领域-d4a853)
![5 组镜头预设](https://img.shields.io/badge/5-组镜头预设-d4a853)

[快速开始](#快速开始) · [操作指南](#操作指南) · [数据体系](#数据体系) · [项目结构](#项目结构) · [技术实现](#技术实现)

</div>

---

## 这是什么

史脉沙盘是一台**可交互的 3D 历史纪录片机器**。它把 1914 年萨拉热窝的枪声到 2026 年圣诞节之间的世界史，铺展在一张可旋转、可缩放的全球地形沙盘上：国界按时代归属重新着色并抬升成浮雕，重大事件以微缩模型、光弧、浮标和专属动画在经纬坐标上逐帧上演。

与单向度的年表不同，它坚持**中外双线叙事**——每个事件都同时给出「世界格局」「全球影响」「同期中国脉络」「领土变迁」四层解读，并用金色联动弧线把中国坐标与世界现场连起来。你可以拖时间轴、按领域筛选、检索档案，也可以交给「电影连播」自动巡航，让镜头与程序化音效带着你走完整个世纪。

> 时间轴范围：`1914.5` — `2026.98`（1914 年 6 月 — 2026 年 12 月 25 日圣诞节）

---

## 核心看点

| 模块 | 内容 |
| --- | --- |
| **3D 地形沙盘** | 基于 `world-atlas` 110m 国界数据拉伸出的立体陆块，配程序化沙盘纹理、三点博物馆式布光、ACES Filmic 色调映射与软阴影；可旋转 / 缩放 / 平移 |
| **时代版图重绘** | 8 个地缘时代各自维护阵营配色与 ISO 3166-1 国家分组，切换时代即重绘协约国、轴心国、两大阵营、北约华约、一带一路伙伴等格局，中国核心区始终高亮 |
| **88 个大事件** | 每条含日期、战区、领域、坐标、微缩模型、摘要、全球影响、中国脉络、领土变迁与可选联动弧线，并映射为 14 种定制 3D 动画（核爆蘑菇云、诺曼底登陆、舰队对决、火箭升空、柏林墙倒塌、圣诞终章等） |
| **领域筛选** | 战争军事 / 地缘政治 / 科技航天 / 经济金融 / 文化体育 / 公卫灾难六色筛选，点击单个领域即聚焦，时间轴与事件队列实时重排 |
| **纪录片式巡航** | 自动连播、0.75× / 1× / 1.5× / 2× 倍速、事件步进、镜头自动跟随目标坐标、中外双线实时字幕 |
| **镜头预设** | 全球沙盘、中国与东亚、欧洲战区、亚太海权、中东枢轴五组机位，一键切换或由事件自动飞往 |
| **历史档案** | 三个页签：事件详情、88 事件全表（支持按事件 / 年份 / 中国脉络搜索）、时代概览（世界格局 + 同期中国）；另有阵营领土图例 |
| **程序化音效** | 纯 Web Audio 合成，无任何音频素材：战鼓与冲击波、电报铃、火箭轰鸣、金融钟声、文化和弦、警戒脉冲、圣诞钟声 |
| **图层开关** | 领土阵营、航线弧光、中外联动、3D 浮标、音效均可独立开关；HUD 可整体收起 |

---

## 快速开始

### 环境要求

- **Bun**（推荐，仓库自带 `bun.lock`）；或 **Node.js ≥ 20.19 / ≥ 22.12**（Vite 8 的要求）+ npm
- 支持 **WebGL** 的现代浏览器（Chrome / Edge / Safari / Firefox）；无 WebGL 时会显示降级提示

### 启动

```bash
git clone https://github.com/dsun-io/3D-History.git
cd 3D-History

bun install        # 推荐，与 bun.lock 一致
bun run dev        # http://localhost:3000
```

使用 npm 时请加 `--legacy-peer-deps`：

```bash
npm install --legacy-peer-deps
npm run dev
```

> `devDependencies` 中的 `esbuild@^0.25.0` 与 Vite 8 所需的 `esbuild@^0.27 || ^0.28` peer 范围冲突，npm 严格解析会报 `ERESOLVE`；`bun install` 不受影响，`npm install --legacy-peer-deps` 已验证可正常完成安装、类型检查、测试与构建。

开发服务器以 `--host=0.0.0.0` 启动，便于在局域网或云预览环境中访问；若 3000 端口被占用，Vite 会自动顺延到其他端口并在终端打印实际地址。

### 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务器（端口 3000） |
| `npm run build` | 生产构建，输出到 `dist/` |
| `npm run preview` | 预览生产构建 |
| `npm run lint` | `tsc --noEmit` 类型检查 |
| `npm run clean` | 清理 `dist/` 与 `server.js` |
| `node --import tsx --test src/utils/geopolitics.test.ts` | 运行投影与地缘逻辑单元测试 |

### 环境变量

复制 `.env.example` 为 `.env.local` 是可选的。`GEMINI_API_KEY` / `APP_URL` 来自 AI Studio 应用模板，用于云端注入；**当前沙盘代码并未读取这两个变量**，本地运行无需任何密钥。`.gitignore` 已排除所有 `.env*` 文件（仅保留 `.env.example`）。

---

## 操作指南

### 沙盘交互

| 操作 | 效果 |
| --- | --- |
| 左键拖拽 / 滚轮 / 右键拖拽 | 旋转 / 缩放（6.2 — 42）/ 平移镜头，阻尼平滑 |
| 悬停事件浮标 | 显示事件标题、日期与战区提示 |
| 点击 3D 事件浮标 | 聚焦该事件，镜头飞往其经纬度并触发对应动画与音效 |
| 拖动时间轴 | 跳转到任意年份，自动吸附最近事件并切换时代 |
| 点击时代胶囊 | 跳到该时代代表年份，镜头回到全球视角 |

### 键盘快捷键

| 按键 | 功能 |
| --- | --- |
| `Space` | 播放 / 暂停 3D 电影连播 |
| `H` | 收起 / 展开沙盘控制栏 |
| `Esc` | 关闭档案面板与图例 |

### 控制栏

播放 / 暂停、前后事件步进、倍速切换、六色领域筛选、五组镜头预设、四个图层开关（领土阵营 / 航线弧光 / 中外联动 / 3D 浮标）、音效开关、图例、88 事件表。点击播放时会自动解锁浏览器音频上下文（浏览器要求用户手势），并开启镜头跟随。

---

## 数据体系

### 八个地缘时代

| 时代 | 覆盖年份 | 格局主线 |
| --- | --- | --- |
| `ww1` 第一次世界大战与旧帝国崩解 | 1914.5–1918 | 协约国与同盟国殊死搏杀 · 四大帝国瓦解前夜 |
| `interwar` 凡尔赛-华盛顿体系与风暴前夜 | 1919–1938 | 新帝国版图重划 · 大萧条与东方抗战先声 |
| `ww2` 第二次世界大战与反法西斯胜利 | 1939–1945 | 世界反法西斯同盟协同决战 · 联合国秩序奠基 |
| `coldwar_early` 冷战铁幕、亚非独立与新中国屹立 | 1946–1971 | 北约与华约两极对峙 · 殖民体系崩塌 |
| `reform_detente` 中美破冰、改革开放与冷战终结 | 1972–1991 | 大三角战略重塑 · 柏林墙倒塌与苏联解体 |
| `globalization` 超级全球化、欧盟一体化与中国入世 | 1992–2012 | 单极时刻与多极萌芽 · 世界工厂重塑供应链 |
| `bri_shift` "一带一路"、科技竞合与百年变局 | 2013–2021 | 陆海丝路互联互通 · 大国博弈与全球大流行冲击 |
| `christmas_2026` 多极重构与 2026 年圣诞节的当下世界 | 2022–2026 | 多极世界、人工智能革命与绿色互联新纪元 |

### 六大领域

| 领域 | 标识色 | 视觉特效 |
| --- | --- | --- |
| 战争军事 `war` | `#E05347` | 冲击波与战线弧光 |
| 地缘政治 `geopolitics` | `#E5BE6D` | 星盘光环与版图重绘 |
| 科技航天 `science` | `#4EC3F7` | 火箭光柱与轨道卫星 |
| 经济金融 `economy` | `#4CC997` | 贸易流光与金融波峰 |
| 文化体育 `culture` | `#C084FC` | 圣火礼花与文明涟漪 |
| 公卫灾难 `crisis` | `#F59E0B` | 警戒穹顶与驰援弧线 |

### 事件结构

`HistoricalEvent` 以 `seq` 排序，核心字段：`id`、`eraId`、`year`（小数年份，支持月级精度）、`dateLabel`、`title` / `shortTitle`、`theater`、`domain`、`miniature`、`sfx`、`coords: [lat, lon]`、可选的 `chinaAnchorCoords` / `chinaAnchorName`，以及四段叙述 `summary` / `globalImpact` / `chinaNexus` / `territoryChange`；`arcs` 描述进攻、海权、中外联动或走廊四类弧线。

---

## 项目结构

```text
3D-History/
├── index.html                    # 页面骨架、字体与 OG 元信息
├── metadata.json                 # 应用名称与能力声明
├── vite.config.ts                # React + Tailwind 插件、依赖预打包、静态资源拷贝
├── src/
│   ├── App.tsx                   # 时间轴 / 领域 / 镜头 / 连播导演的状态中枢
│   ├── index.css                 # 深空底色与黄铜主题、字体、时间轴滑块样式
│   ├── components/
│   │   └── ChronicleHud.tsx      # 控制栏、时间轴、档案面板、图例、字幕
│   ├── data/
│   │   ├── events88.ts           # 88 条事件原始数据、领域与类型定义
│   │   └── historyData.ts        # 8 时代、阵营分组、镜头预设、时间轴边界
│   ├── scene/
│   │   ├── SandTableCanvas.tsx   # Three.js 渲染循环、光照、相机、拾取、图层
│   │   ├── worldGeometry.ts      # TopoJSON → 立体国界网格
│   │   ├── textures.ts           # 程序化 Canvas 纹理
│   │   ├── miniatures.ts         # 8 类事件微缩模型
│   │   └── eventAnimations.ts    # 14 种定制事件动画
│   └── utils/
│       ├── projection.ts         # 经纬度 → 沙盘平面坐标、弧线插值、地形起伏
│       ├── geopolitics.ts        # 时代判定、阵营配色、事件筛选、动画归类
│       ├── geopolitics.test.ts   # node:test 单元测试
│       └── soundscape.ts         # Web Audio 程序化音效引擎
└── .env.example                  # 模板环境变量（当前功能不依赖）
```

### 数据流

```mermaid
flowchart LR
  A["events88.ts<br/>88 事件 · 6 领域"] --> B["historyData.ts<br/>8 时代 · 镜头预设"]
  B --> C["geopolitics.ts<br/>筛选 / 时代 / 阵营 / 动画归类"]
  C --> D["App.tsx<br/>时间轴与导演状态"]
  D --> E["SandTableCanvas.tsx<br/>Three.js 场景"]
  D --> F["ChronicleHud.tsx<br/>控制栏 / 档案 / 字幕"]
  D --> G["soundscape.ts<br/>Web Audio 音效"]
  P["projection.ts<br/>经纬 → 沙盘坐标"] --> C
  P --> E
  E --> H["worldGeometry · textures<br/>miniatures · eventAnimations"]
  E -. 点击 / 悬停 .-> D
  F -. 操作事件 .-> D
```

---

## 技术实现

- **底图与地形**：`topojson-client` 解析 `world-atlas/countries-110m.json`，按 ISO 3166-1 数字码生成挤出网格；`computeTerrainRelief` 与 `latLonToSandTable` 把真实经纬度映射到有限沙盘平面，保证事件、国界与弧线共用同一坐标系。
- **色彩与材质**：每个时代按 `countryGroups` 给国家分配阵营色与抬升高度；`RoomEnvironment` + `PMREMGenerator` 提供环境反射，`ACESFilmicToneMapping`、sRGB 输出与 `PCFSoftShadowMap` 营造博物馆展台质感；纹理全部由 Canvas 程序化生成，无外部图片资源。
- **交互拾取**：`OrbitControls` 负责相机，`Raycaster` 对事件碰撞代理做悬停提示与点击选中；通过 `pointerDown` / `pointerUp` 位移阈值区分拖拽与点击，`cinematicFollow` 在用户手动操控后自动让出镜头控制权。
- **动画与音效**：`resolveEventAnimationKind` 依据事件标题与 ID 归类到 14 种场景；`soundscape` 用振荡器、噪声缓冲与包络实时合成 7 类音效，无音频文件、无需打包资源。
- **可检视性**：`App.tsx` 把当前时代、年份、事件序号、播放状态与动画类型写入 `document.body.dataset`，便于调试、自动化测试与截图比对；软件渲染 / WebGL 丢失时自动降级并给出提示。

### 已知边界

- 国界底图采用**现代** `world-atlas` 110m 数据，历史疆域以「阵营着色 + 抬升」近似表达，属于地缘叙事可视化，**不是精确的历史 GIS 复原**。
- 音效依赖浏览器用户手势解锁；GPU 为软件渲染时会关闭抗锯齿、阴影与阻尼以保帧率。
- 生产构建的主 JS chunk 约 1.12 MB（gzip 约 326 KB），主要来自 Three.js 与国界数据；如需优化可考虑动态导入与代码分割。
- 仓库目前未提供 `LICENSE` 文件，商用或再分发前请先与仓库所有者确认授权。

---

## 参与完善

欢迎通过 Issue / Pull Request 补充史实、修正坐标或改进渲染。

- **补一个事件**：在 `src/data/events88.ts` 的 `RAW_EVENTS_88` 中按 `RawEventInput` 追加条目（`seq` 与 `sfx` 会自动生成），如需弧线一并填写 `arcs`；动画类型由 `resolveEventAnimationKind` 按标题关键词自动匹配，特殊场景可扩展其规则。
- **加一个时代**：在 `src/data/historyData.ts` 中扩展 `EraId` 与 `HISTORICAL_ERAS`，补齐 `blocs`、`countryGroups` 与 `ambientArcs`。
- 提交前请运行 `npm run lint` 与 `node --import tsx --test src/utils/geopolitics.test.ts`。

---

## 致谢

[Three.js](https://threejs.org/) · [world-atlas / TopoJSON](https://github.com/topojson/world-atlas) · [React](https://react.dev/) · [Vite](https://vite.dev/) · [Tailwind CSS](https://tailwindcss.com/) · [Lucide](https://lucide.dev/) · 以及 Google Fonts 提供的 Noto Serif SC / Noto Sans SC / Cinzel / JetBrains Mono。

<div align="center">

*史脉沙盘 —— 把一百一十二年的风云，放在一张可以转动的桌上。*

</div>
