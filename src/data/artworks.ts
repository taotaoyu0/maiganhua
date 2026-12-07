import { bi } from '../i18n/lang'
import type { Bi } from '../i18n/lang'

/** Motif drives the procedural SVG renderer — no image assets, fully offline. */
export type Motif =
  | 'crane'
  | 'peony'
  | 'landscape'
  | 'koi'
  | 'camel'
  | 'portrait'
  | 'botanical'
  | 'geometric'
  | 'architecture'

export type Category = 'hospitality' | 'gifting' | 'private' | 'museum' | 'fashion'

export interface Artwork {
  id: string
  title: Bi
  client: Bi
  country: string
  flag: string
  category: Category
  motif: Motif
  /** Base straw tone + accent tones used by the renderer. */
  palette: [string, string, string]
  size: string
  ratio: number
  leadDays: number
  priceFrom: number
  route: Bi
  studio: Bi
  story: Bi
}

export const categories: { key: Category | 'all'; label: Bi }[] = [
  { key: 'all', label: bi('全部', 'All') },
  { key: 'hospitality', label: bi('酒店 / 空间', 'Hospitality') },
  { key: 'gifting', label: bi('企业礼赠', 'Corporate gifting') },
  { key: 'private', label: bi('私人定制', 'Private commission') },
  { key: 'museum', label: bi('展陈 / 收藏', 'Museum & collection') },
  { key: 'fashion', label: bi('时尚联名', 'Fashion collab') },
]

export const artworks: Artwork[] = [
  {
    id: 'SV-0142',
    title: bi('《沙漠驼铃》大幅浮雕', 'Caravan in the Dunes — high relief'),
    client: bi('迪拜 · 精品酒店大堂', 'Boutique hotel lobby, Dubai'),
    country: 'AE',
    flag: '🇦🇪',
    category: 'hospitality',
    motif: 'camel',
    palette: ['#c9a25e', '#8c5f2c', '#f0dfbd'],
    size: '2400 × 800 mm',
    ratio: 3,
    leadDays: 46,
    priceFrom: 9800,
    route: bi('海运拼箱 + 木架恒温柜', 'Sea LCL, crated climate box'),
    studio: bi('三门峡 · 卢氏工坊', 'Sanmenxia studio'),
    story: bi(
      '客户要求把本地商队记忆用中国麦秆表现。难点是 2.4 米幅面的翘曲：改为铝蜂窝基材并分三片现场拼接，海运全程放调湿内衬与温湿度记录仪。',
      'The client wanted local caravan memory rendered in Chinese straw. The challenge was warp across 2.4 m: solved with an aluminium honeycomb substrate in three site-assembled slices, plus humidity buffer and a data logger for the sea leg.',
    ),
  },
  {
    id: 'SV-0198',
    title: bi('家族肖像 · 三代同框', 'Family portrait, three generations'),
    client: bi('旧金山 · 私人买家', 'Private buyer, San Francisco'),
    country: 'US',
    flag: '🇺🇸',
    category: 'private',
    motif: 'portrait',
    palette: ['#b98a45', '#5c3f26', '#f7ecd6'],
    size: '600 × 900 mm',
    ratio: 0.667,
    leadDays: 28,
    priceFrom: 2400,
    route: bi('空运专线 · DHL', 'Air lane · DHL'),
    studio: bi('华县 · 麦艺工坊', 'Hua County studio'),
    story: bi(
      '买家上传一张 1970 年代的老照片。系统先转成限制在 14 色染料色卡内的贴块图，再由手工者用烫烙补出面部明暗 —— 这是 AI 出稿 + 人工复勾的典型流程。',
      'The buyer uploaded a 1970s photograph. It was converted into an application map clamped to the 14-dye card, then the maker rebuilt facial tone with pyrography — the standard AI-draft, hand-refine flow.',
    ),
  },
  {
    id: 'SV-0221',
    title: bi('二十四节气 · 挂屏组', 'Twenty-four Solar Terms screen set'),
    client: bi('京都 · 茶室', 'Tea room, Kyoto'),
    country: 'JP',
    flag: '🇯🇵',
    category: 'museum',
    motif: 'botanical',
    palette: ['#a8925c', '#4e5c46', '#f2ead8'],
    size: '240 × 320 mm × 24',
    ratio: 0.75,
    leadDays: 34,
    priceFrom: 5600,
    route: bi('空运 · 顺丰国际', 'Air · SF International'),
    studio: bi('广元 · 秸秆画合作社', 'Guangyuan cooperative'),
    story: bi(
      '拆成 24 幅小品由合作社内六位手工者并行完成，工期从连续制作的 90 天压到 34 天。模块化小尺寸也让整体可用普通国际小包分批寄出。',
      'Split into 24 small panels worked in parallel by six cooperative members, cutting lead time from 90 sequential days to 34. Modular small sizes also let the set ship in batches as ordinary parcels.',
    ),
  },
  {
    id: 'SV-0263',
    title: bi('《狮城·昇克拳》企业纪念', 'Lion City — listing commemoration'),
    client: bi('新加坡 · 上市公司', 'Listed company, Singapore'),
    country: 'SG',
    flag: '🇸🇬',
    category: 'gifting',
    motif: 'geometric',
    palette: ['#cba46a', '#7a3b30', '#fbf3e2'],
    size: '400 × 400 mm × 60',
    ratio: 1,
    leadDays: 30,
    priceFrom: 6100,
    route: bi('空运专线 + 独立礼盒', 'Air lane, individual gift box'),
    studio: bi('商丘 · 麦香工坊', 'Shangqiu studio'),
    story: bi(
      '60 件同款礼赠，要求每一件略有手工差异又保持品牌识别。解法是把麦秆拼贴的骨架固定、纹理方向交给手工者自选，兼得标准化与手作感。',
      'Sixty identical gifts, each meant to read handmade yet stay on-brand. The collage armature was fixed while texture direction was left to each maker — standardisation with a human signature.',
    ),
  },
  {
    id: 'SV-0281',
    title: bi('麦秆纹样 · 丝巾与画框联名', 'Straw motifs — scarf & frame collab'),
    client: bi('巴黎 · 买手店', 'Concept store, Paris'),
    country: 'FR',
    flag: '🇫🇷',
    category: 'fashion',
    motif: 'peony',
    palette: ['#d9b477', '#8a6f9c', '#fdf6e8'],
    size: '900 × 900 mm / 丝巾 70 cm',
    ratio: 1,
    leadDays: 24,
    priceFrom: 3200,
    route: bi('空运 · FedEx 电商件', 'Air · FedEx e-commerce'),
    studio: bi('华县 · 麦艺工坊', 'Hua County studio'),
    story: bi(
      '把一幅原版牡丹麦秆画扫描矢量化，纹样转印到真丝，同时保留一幅原作随货寄出 —— 一件作品卖两次，是提升单件毛利的可行路径。',
      'An original peony panel was vectorised, the motif printed onto silk, and one original shipped with the goods. Selling one artwork twice is a workable route to gross margin.',
    ),
  },
  {
    id: 'SV-0305',
    title: bi('《江畔晨光》屏风', 'River Morning — folding screen'),
    client: bi('温哥华 · 私人住宅', 'Private residence, Vancouver'),
    country: 'CA',
    flag: '🇨🇦',
    category: 'private',
    motif: 'landscape',
    palette: ['#c2a06b', '#3f5a6b', '#f6edda'],
    size: '1800 × 600 mm × 4 扇',
    ratio: 0.75,
    leadDays: 38,
    priceFrom: 7400,
    route: bi('海运整柜拼箱 · 木架', 'Sea LCL, crated'),
    studio: bi('北大荒 · 麦秆画工坊', 'Beidahuang studio'),
    story: bi(
      '买家担心北美冬季暖气房开裂。方案是罩护阶段加调湿内衬、框架留伸缩缝，并附一份湿度维护卡；AR 预览让买家在下单前确认四扇拼合后的实际比例。',
      'The buyer worried about cracking in heated winter rooms. The fix: a humidity-buffer liner, expansion allowances in the frame, a care card, and an AR preview confirming the four-panel proportion before ordering.',
    ),
  },
  {
    id: 'SV-0330',
    title: bi('《锦鲤 · 溯流》双联', 'Koi, Upstream — diptych'),
    client: bi('伦敦 · 中餐厅连锁', 'Restaurant chain, London'),
    country: 'GB',
    flag: '🇬🇧',
    category: 'hospitality',
    motif: 'koi',
    palette: ['#cf9a52', '#a63a2e', '#f9efdc'],
    size: '800 × 600 mm × 2',
    ratio: 1.333,
    leadDays: 26,
    priceFrom: 3900,
    route: bi('空运专线 · UPS', 'Air lane · UPS'),
    studio: bi('三门峡 · 卢氏工坊', 'Sanmenxia studio'),
    story: bi(
      '连锁门店需要可复制的墙面方案。平台把该作设为模板，后续 7 家门店按同一规格单派给不同工坊，色差通过染料色卡编号控制，而非依赖某一位手工者。',
      'A chain needs a repeatable wall. This piece became a template; seven further stores were routed from the same spec to different studios, with colour drift controlled by dye-card codes instead of one maker\'s hand.',
    ),
  },
  {
    id: 'SV-0347',
    title: bi('《麦垛与教堂》在地创作', 'Haystacks & Cathedral — site dialogue'),
    client: bi('科隆 · 非遗展', 'Intangible heritage fair, Cologne'),
    country: 'DE',
    flag: '🇩🇪',
    category: 'museum',
    motif: 'architecture',
    palette: ['#b9873f', '#4a4438', '#f4ead5'],
    size: '1200 × 900 mm',
    ratio: 1.333,
    leadDays: 42,
    priceFrom: 8600,
    route: bi('空运 · 艺术物流门到门', 'Air · art logistics, door to door'),
    studio: bi('广元 · 秸秆画合作社', 'Guangyuan cooperative'),
    story: bi(
      '展览要求作品与在地景观对话。以麦秆堆叠的体量对应哥特立面的光影，配套一物一码溯源：观众扫码可看到十二道工序的实拍与每位手工者工时。',
      'The fair asked for a dialogue with the host city. Straw mass answers Gothic light; a per-piece code lets visitors see all twelve process steps and each maker\'s logged hours.',
    ),
  },
  {
    id: 'SV-0362',
    title: bi('《鹤归》伴手礼系列', 'Cranes Returning — guest gift series'),
    client: bi('多哈 · 会议礼宾', 'Conference protocol, Doha'),
    country: 'QA',
    flag: '🇶🇦',
    category: 'gifting',
    motif: 'crane',
    palette: ['#d3ae74', '#5f7a52', '#fdf7ea'],
    size: '180 × 240 mm × 200',
    ratio: 0.75,
    leadDays: 22,
    priceFrom: 4400,
    route: bi('空运电商件 · 分批', 'Air e-commerce, in batches'),
    studio: bi('商丘 · 麦香工坊', 'Shangqiu studio'),
    story: bi(
      '200 件小尺寸伴手礼，重点是拆件后总体积重。改用无框软包 + 现场装框，体积重下降近一半，普通国际小包即可承运。',
      'Two hundred small gifts where volumetric weight after disassembly was the constraint. Switching to frameless soft pack with local framing cut volumetric weight by roughly half — ordinary parcels then sufficed.',
    ),
  },
]

/** Options feeding the commission estimator. */
export const subjectOptions: { key: string; label: Bi; multiplier: number; days: number }[] = [
  { key: 'landscape', label: bi('山水 / 风景', 'Landscape'), multiplier: 1, days: 0 },
  { key: 'flora', label: bi('花鸟 / 牡丹', 'Flora & birds'), multiplier: 1.1, days: 2 },
  { key: 'portrait', label: bi('人像 / 家族肖像', 'Portrait'), multiplier: 1.45, days: 5 },
  { key: 'calligraphy', label: bi('书法 / 文字', 'Calligraphy'), multiplier: 0.9, days: -2 },
  { key: 'architecture', label: bi('建筑 / 地景', 'Architecture'), multiplier: 1.25, days: 3 },
  { key: 'brand', label: bi('品牌纹样 / Logo', 'Brand motif'), multiplier: 1.35, days: 4 },
  { key: 'pet', label: bi('宠物纪念', 'Pet memorial'), multiplier: 1.4, days: 4 },
]

export const sizeOptions: { key: string; label: string; area: number; basePrice: number; baseDays: number }[] = [
  { key: 's', label: '300 × 400 mm', area: 0.12, basePrice: 260, baseDays: 9 },
  { key: 'm', label: '600 × 900 mm', area: 0.54, basePrice: 880, baseDays: 18 },
  { key: 'l', label: '900 × 1500 mm', area: 1.35, basePrice: 2250, baseDays: 30 },
  { key: 'xl', label: '1200 × 2400 mm', area: 2.88, basePrice: 4600, baseDays: 44 },
]

export const toneOptions: { key: string; label: Bi; note: Bi; multiplier: number }[] = [
  {
    key: 'natural',
    label: bi('原色麦香', 'Natural straw'),
    note: bi('保留麦秆本色光泽，最耐看', 'Untouched sheen, most timeless'),
    multiplier: 1,
  },
  {
    key: 'warm',
    label: bi('复古褐调', 'Antique sepia'),
    note: bi('加深烫烙，仿旧家具氛围', 'Deeper pyrography, period mood'),
    multiplier: 1.08,
  },
  {
    key: 'vivid',
    label: bi('重彩染色', 'Vivid dyed'),
    note: bi('完整色卡，时尚联名常用', 'Full dye card, fashion collabs'),
    multiplier: 1.22,
  },
  {
    key: 'mono',
    label: bi('水墨单色', 'Ink monochrome'),
    note: bi('墨阶过渡，适合书法题材', 'Ink gradients, suits calligraphy'),
    multiplier: 1.12,
  },
]

export const framingOptions: { key: string; label: Bi; price: number; note: Bi }[] = [
  { key: 'none', label: bi('无框软包', 'Frameless soft pack'), price: 0, note: bi('最省体积重，当地装框', 'Lowest volumetric weight') },
  { key: 'wood', label: bi('实木框', 'Solid wood frame'), price: 180, note: bi('默认出口配置', 'Default export build') },
  { key: 'float', label: bi('金属悬浮框', 'Metal float frame'), price: 320, note: bi('当代空间偏好', 'Contemporary spaces') },
  { key: 'case', label: bi('恒湿展示柜', 'Climate display case'), price: 940, note: bi('博物馆 / 收藏级', 'Museum / collection grade') },
]
