# 麦香远洋 · 麦秆画跨境定制平台

**Straw Voyage — Wheat Straw Painting Cross-border Customisation Platform**

一个面向麦秆画（straw cut-and-paste / wheat straw painting）非遗手工艺的跨境定制平台原型：
把国内工坊的手工产能与海外买家的定制需求直接连起来，并提供**物流服务查询**与 **AI 客服**两个可交互功能。

---

## 快速开始 / Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

其他命令：

| 命令 | 作用 |
| --- | --- |
| `npm run build` | 生产构建到 `dist/` |
| `npm run typecheck` | TypeScript 检查 |
| `npm run verify` | 业务逻辑校验（物流、定价、客服意图、双语完整性） |
| `npm run smoke` | SSR 渲染冒烟测试（组件挂载、SVG 坐标、双语对等） |
| `npm run check` | 上面四项全跑一遍 |

零外部服务依赖：不需要 API Key，不请求网络，断网可用。

---

## 页面结构 / Site map

| 区块 | 内容 | 位置 |
| --- | --- | --- |
| **背景 Background** | 技艺脉络（隋唐 → 当代）、四个跨境断点、示意行业数据 | `#background` |
| **实例 Work** | 9 个已交付定制案例，可按酒店/礼赠/私人/展陈/时尚筛选，展开看交付要点 | `#showcase` |
| **价值 Value** | 文化 / 经济 / 社会 / 生态 四维价值 | `#value` |
| **创新 Innovation** | 6 项改动：C2M 反向定制、AI 出稿、材料、供应链解耦、一物一码、AR + 拆件包装 | `#innovation` |
| **工序 Process** | 12 道手工工序（选料 → 装框） | `#process` |
| **在线定制 Commission** | 实时报价与工期的规格单生成器 | 独立视图 |
| **物流查询 Track** | 运单查询 + 运价试算 + 线路表 + 清关清单 | 独立视图 |
| **AI 客服** | 悬浮对话面板，右下角常驻 | 全局 |

---

## 功能一：物流服务查询 / Logistics

**入口**：导航「物流查询」、Hero 的「查询我的包裹」、AI 客服里的运单答复。

- **运单查询**：输入单号回车。支持一次粘贴多个单号（逗号/空格分隔），走的是批量查询的真实工作流。
  大小写与空格不敏感，`findShipment` 内部统一 `normalizeNo`。
- **六段节点轨迹**：已揽收 → 出口清关 → 干线运输 → 进口清关 → 末端派送 → 已签收，
  带进度条、扫描历史（倒序，最新高亮）、状态色标（待发货 / 运输中 / 清关中 / 异常滞留 / 已签收）。
- **箱内湿度日志**：SVG 折线，标出 45–55% RH 安全带，越界自动打 ⚠。
  这是麦秆画运输真正要看的指标——麦秆是中空纤维管，湿度剧烈变化会让贴块接缝翘起、染色层开裂。
- **运价与时效试算**：目的国（分 5 个运价区）× 计费重量 × 5 条线路 × 是否加艺术品包装，
  输出基础费 / 包装 / 燃油 / 报关的分项明细。
  计费重量按体积重与实重取大——麦秆画"大而轻"，几乎所有线路都按体积重计费。
- **线路表**：国际快递、艺术品空运专线、空运小包、中欧班列、海运拼箱，标注是否恒湿舱与单件最长边上限。
- **随单清关文件**：商业发票与装箱单、熏蒸 / 植物检疫证明、材质成分表、非遗手工艺说明、一物一码溯源记录。

演示单号（页面上可点击直接查）：

```
SV-2408-DE-0347   清关中（科隆，进口查验）
SV-2411-US-0198   已签收（旧金山）
SV-2410-AE-0142   干线运输中（海运拼箱，延误告警）
SF3261189045JP    末端派送（京都）
SV-2409-GB-0330   异常滞留（伦敦，要求补材质说明）
SV-2412-QA-0362   待发运（多哈，200 件分批）
```

---

## 功能二：AI 客服 / AI Assistant

**入口**：右下角「AI 客服」悬浮按钮，Esc 关闭。

- 名为「麦麦」的跨境顾问，覆盖 **16 类意图**：价格、工期、运单查询、线路选择、运费试算、清关、
  破损理赔、保养、工艺流程、题材可行性、批量代工、非遗背景、产地、作品推荐、转人工、兜底。
- **双语自适应**：`detectLang` 按 CJK / 拉丁字符比例判断提问语言，并用同一语言回答；
  输入框下方实时提示检测到的语言。中英混问也能处理。
- **实体抽取**（不是纯关键词匹配）：
  - `extractTracking` — 从句子中识别 SV / SF / YT / 1Z / EMS 等 7 类单号形态
  - `extractSize` — `60x90`、`600×900mm`、`2 米` 归一到目录内最接近的尺寸
  - `extractCountry` — 国家码、中文名、英文名、城市别名（迪拜/多哈 → AE）
  - `extractLane` — 海运/空运/班列/快递/小包 → 线路枚举
  - `extractSubject` — 人像/山水/花鸟/书法/建筑/品牌/宠物 → 题材枚举
- **答复带结构化数据**：报价表格、要点列表、运单卡片（可直接跳转物流页看完整轨迹）、追问建议 chip。
  追问 chip 会真正改变结果——「人像题材呢」会按人像系数重新报价，而不是重复上一个数字。
- **置信度标注**：每条回答标 `high / indicative / low`，兜底回答明说"没有对应资料，不敢乱答"。

实现见 `src/engine/assistant.ts`：`hit()` 统计**命中的概念条数**（每条正则一个概念，
而非一条大交替式），再乘意图权重取最高分；句中出现可解析的运单号时直接短路到运单答复。

---

## 双语机制 / i18n

没有引入 i18n 库。核心是一个类型：

```ts
interface Bi { zh: string; en: string }
```

所有文案以 `bi('中文', 'English')` 成对存放。好处是**加一条文案就必须同时给两种语言**，
不会漏翻；`npm run verify` 还会扫描：

- `zh` / `en` 是否为空
- `en` 里是否混进了中文
- `zh` 里是否残留 6 个字母以上的英文单词（未翻完的句子）

语言选择存 `localStorage`，首次访问按 `navigator.language` 推断。
章节标题同时显示两种语言（主语言为大字，另一语言为对照行）。

---

## 作品图像 / Procedural artwork

项目不依赖任何图片资源。`src/components/StrawArt.tsx` 按题材**程序化生成 SVG**，
做法本身模仿剪贴工艺：沿引导曲线排布一串四边形"贴块"（麦秆条带），每块带方向性高光渐变。

9 种题材：`crane` 鹤 · `peony` 牡丹 · `landscape` 山水 · `koi` 锦鲤 · `camel` 驼队 ·
`portrait` 人像 · `botanical` 植物 · `geometric` 几何 · `architecture` 建筑。

用固定种子 PRNG（mulberry32），同一张卡片每次渲染完全一致。

---

## 目录结构 / Layout

```
src/
├── i18n/lang.tsx              Bi 类型、LanguageProvider、useLang
├── data/
│   ├── content.ts             背景 / 价值 / 创新 / 工序 文案 + 全部 UI 字符串
│   ├── artworks.ts            9 个定制案例 + 题材/尺寸/色温/装裱选项
│   └── logistics.ts           承运商、运价分区、线路、6 张演示运单、清关清单
├── engine/
│   ├── pricing.ts             定制报价引擎（定制页与客服共用）
│   └── assistant.ts           意图识别、实体抽取、答复生成
├── components/                Nav Hero SectionHeading StrawArt
│                              BackgroundSection ShowcaseSection ValueSection
│                              InnovationSection ProcessSection
│                              CommissionPage TrackPage ShipmentCard
│                              AiAssistant Footer
└── styles/                    tokens.css（暖麦色阶）base.css components.css
scripts/
├── verify.ts                  业务逻辑校验
├── smoke.tsx                  SSR 渲染冒烟测试
└── gallery.tsx                可选：把所有题材导出成一张 SVG 大图，便于肉眼检查程序化图案
```

---

## 接真实服务 / Going from prototype to production

演示数据集中在三个文件，替换点明确：

| 现在 | 生产环境 |
| --- | --- |
| `shipments[]` 静态数组 | 17TRACK / 快递100 / 承运商 API；`findShipment` 换成 async，`ScanNode` 映射各家字段 |
| `lanes[]` 内置费率 | 物流服务商实时询价接口 |
| `respond()` 规则引擎 | 把 `intents` 换成 LLM 调用，`ctx` 已含抽取好的实体；`Reply` 结构可直接作为 function-calling 的返回契约 |
| `estimateSpec()` 前端计算 | 移到后端，避免报价规则外泄 |

---

## 数据说明 / Data disclaimer

**这是产品原型。** 页面中的工坊、订单、运单、费率、行业数字均为虚构的演示数据，
用于表达产品结构与交互逻辑，**不构成商业要约、物流时效承诺或真实统计**。

历史与文化叙述（麦秆画起源、地域产地、"麦秆剪贴"列入国家级非物质文化遗产名录）取自公开资料；
涉及具体年代与产地的表述采用"通常被认为""以……为代表"等非精确口径。
海关商品编号（4602.19 / 9701.10）仅为示意，实际归类以目的国海关为准。
