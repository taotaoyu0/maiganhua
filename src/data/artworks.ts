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

export interface ArtSpec {
  label: Bi
  value: Bi
}

export interface ArtMoment {
  at: Bi
  what: Bi
}

export interface ArtOutcome {
  label: Bi
  value: Bi
  note: Bi
}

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
  /** The brief in the buyer's own words — the first field the commission form collects. */
  brief: Bi
  /** Craft parameters that actually decided price and lead time. */
  constraints: ArtSpec[]
  /** Step numbers out of the twelve that carried the risk on this piece. */
  steps: string[]
  timeline: ArtMoment[]
  outcome: ArtOutcome[]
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
    brief: bi(
      '大堂正中九米高的墙，要一幅让人进门就安静下来的画，最好看得见沙子。',
      'A nine-metre wall in the lobby, something that quiets the room on entry, and sand must be visible in it.',
    ),
    constraints: [
      { label: bi('基材', 'Substrate'), value: bi('铝蜂窝 25 毫米', 'Honeycomb board, 25 mm') },
      { label: bi('分体', 'Segmentation'), value: bi('三片 · 现场拼接', 'Three slices, assembled on site') },
      { label: bi('色域', 'Colour gamut'), value: bi('限 11 支暖色', 'Clamped to 11 warm dyes') },
    ],
    steps: ['1', '4', '8', '10', '11'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('规格单确认，含上墙比例图', 'Spec sheet signed, with a wall-scale mock-up') },
      { at: bi('第 19 天', 'Day 19'), what: bi('三片分别完成剪贴，色差对样', 'All three slices laid; tones matched against the sample') },
      { at: bi('第 31 天', 'Day 31'), what: bi('装木架与记录仪，进港报关', 'Crated with a logger, exported') },
      { at: bi('第 46 天', 'Day 46'), what: bi('现场拼接上墙，湿度曲线交付', 'Assembled on the wall, humidity curve handed over') },
    ],
    outcome: [
      {
        label: bi('翘曲', 'Warp'),
        value: bi('拼接缝 0.4 毫米内', 'Seam within 0.4 mm'),
        note: bi('分片加蜂窝基材把整幅翘曲转成分片公差。', 'Slicing over honeycomb turns panel warp into per-slice tolerance.'),
      },
      {
        label: bi('复购', 'Repeat'),
        value: bi('追加 2 幅', 'Two more ordered'),
        note: bi('大堂方案被同集团第二家酒店沿用为模板。', 'The lobby treatment became a template for the group\'s second hotel.'),
      },
    ],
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
    brief: bi(
      '祖父 1974 年在码头的全家福，照片已经泛黄，希望用一种不会褪色的材料重画一次。',
      'A 1974 wharf photograph of the whole family, badly yellowed — redraw it in something that will not fade.',
    ),
    constraints: [
      { label: bi('出稿', 'Drafting'), value: bi('限制色域 + 人工复勾', 'Gamut clamp, hand-refined') },
      { label: bi('面部', 'Faces'), value: bi('四级烫烙明暗', 'Four-tone pyrography') },
      { label: bi('基材', 'Substrate'), value: bi('无酸卡纸 + 实木框', 'Acid-free board, wood frame') },
    ],
    steps: ['4', '7', '8', '9', '12'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('照片转贴块图，确认色卡', 'Photo to application map, dye card agreed') },
      { at: bi('第 6 天', 'Day 6'), what: bi('面部小样寄出确认', 'Face sample posted for approval') },
      { at: bi('第 22 天', 'Day 22'), what: bi('装框与恒湿内衬', 'Framed with a humidity liner') },
      { at: bi('第 28 天', 'Day 28'), what: bi('签收，箱内湿度正常', 'Delivered, in-box humidity nominal') },
    ],
    outcome: [
      {
        label: bi('稿样往返', 'Proof rounds'),
        value: bi('2 轮', 'Two rounds'),
        note: bi('面部小样比整幅返工便宜得多。', 'A face sample costs far less to redo than a whole panel.'),
      },
      {
        label: bi('衍生订单', 'Derivative'),
        value: bi('同款小幅 3 幅', 'Three small replicas'),
        note: bi('分给三位兄弟姐妹，走普通国际小包。', 'Split among three siblings, shipped as ordinary parcels.'),
      },
    ],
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
    brief: bi(
      '茶室走廊要二十四格，一格一个节气，客人顺着走廊走完一年。',
      'Twenty-four panels down the corridor, one per solar term, so walking it takes you through a year.',
    ),
    constraints: [
      { label: bi('排产', 'Scheduling'), value: bi('六位手工者并行', 'Six makers in parallel') },
      { label: bi('一致性', 'Consistency'), value: bi('同批染秆、同批编号', 'One dye batch, one batch code') },
      { label: bi('交付', 'Delivery'), value: bi('分两批空运', 'Two air batches') },
    ],
    steps: ['1', '5', '7', '8', '12'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('节气分格与色卡定稿', 'Panel grid and dye card fixed') },
      { at: bi('第 12 天', 'Day 12'), what: bi('首批 12 幅完成剪贴', 'First twelve laid and checked') },
      { at: bi('第 26 天', 'Day 26'), what: bi('全部装裱，色差复检', 'All mounted, colour re-checked') },
      { at: bi('第 34 天', 'Day 34'), what: bi('两批分别签收', 'Both batches signed for') },
    ],
    outcome: [
      {
        label: bi('工期', 'Lead time'),
        value: bi('90 → 34 天', '90 → 34 days'),
        note: bi('拆包并行是这张表上唯一有效的压缩手段。', 'Parallel packaging was the only lever that actually compressed this.'),
      },
      {
        label: bi('色差', 'Colour drift'),
        value: bi('同批号 0 投诉', 'Zero claims in-batch'),
        note: bi('跨批次订单会把色差风险放大一倍。', 'Mixing batches doubles the drift risk.'),
      },
    ],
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
    brief: bi(
      '上市纪念送给六十位创始股东，不能像批量礼品，也不能贵到无法复制。',
      'Sixty founding shareholders, something that is not a batch gift yet repeatable at a sane price.',
    ),
    constraints: [
      { label: bi('骨架', 'Armature'), value: bi('固定纹样', 'Fixed motif') },
      { label: bi('纹理', 'Texture'), value: bi('手工者自选方向', 'Direction left to the maker') },
      { label: bi('礼盒', 'Boxing'), value: bi('单件独立盒 + 编号卡', 'Individual box and number card') },
    ],
    steps: ['5', '7', '8', '11', '12'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('纹样骨架与色号锁定', 'Motif armature and colour codes locked') },
      { at: bi('第 9 天', 'Day 9'), what: bi('首批 12 件抽检', 'First twelve sampled') },
      { at: bi('第 24 天', 'Day 24'), what: bi('全部装箱，分批贴单', 'All boxed, labels batched') },
      { at: bi('第 30 天', 'Day 30'), what: bi('签收与验收报告', 'Received with an acceptance report') },
    ],
    outcome: [
      {
        label: bi('单价', 'Unit price'),
        value: bi('随量降 14%', 'Down 14% at volume'),
        note: bi('工序包报价让批量真的能压到工时上。', 'Per-package bidding pushes the saving onto actual labour.'),
      },
      {
        label: bi('差异', 'Variation'),
        value: bi('纹理 8 种', 'Eight texture directions'),
        note: bi('同一骨架下的手工差异，是卖点不是缺陷。', 'Differences under one armature read as craft, not defect.'),
      },
    ],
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
    brief: bi(
      '要一条能讲清楚来源的丝巾，而不是一件印着东方图案的商品。',
      'A scarf whose origin can be explained, not another print with an Oriental motif.',
    ),
    constraints: [
      { label: bi('授权', 'Licence'), value: bi('纹样单次授权', 'Single-use motif licence') },
      { label: bi('原图', 'Source'), value: bi('扫描矢量化', 'Scanned and vectorised') },
      { label: bi('随货', 'Pairing'), value: bi('原作 + 编号丝巾', 'Original plus numbered silk') },
    ],
    steps: ['7', '8', '9', '11'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('原作扫描与矢量化', 'Original scanned and vectorised') },
      { at: bi('第 7 天', 'Day 7'), what: bi('丝巾打样与对色', 'Silk proof and colour match') },
      { at: bi('第 18 天', 'Day 18'), what: bi('原作加固涂层并包装', 'Original coated and packed') },
      { at: bi('第 24 天', 'Day 24'), what: bi('两票分开发货签收', 'Two consignments delivered') },
    ],
    outcome: [
      {
        label: bi('单件毛利', 'Margin per piece'),
        value: bi('×2.4', 'Roughly ×2.4'),
        note: bi('同一劳动成果卖两次，是提价最干净的方式。', 'Selling one result twice is the cleanest way to lift price.'),
      },
      {
        label: bi('合规', 'Compliance'),
        value: bi('授权范围写死', 'Scope written down'),
        note: bi('只授权丝巾印花，不授权衍生品类。', 'Silk print only, derivatives excluded.'),
      },
    ],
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
    brief: bi(
      '客厅与餐厅之间要一道能挡风的东西，冬天房里很干，不能裂。',
      'Something between living and dining room that screens the draught — and must not crack in a dry winter house.',
    ),
    constraints: [
      { label: bi('伸缩', 'Movement'), value: bi('框架留 3 毫米缝', '3 mm allowance in the frame') },
      { label: bi('内衬', 'Liner'), value: bi('调湿纸基 + 维护卡', 'Humidity-buffer board and a care card') },
      { label: bi('预览', 'Preview'), value: bi('四扇拼合模拟', 'Four-panel assembly preview') },
    ],
    steps: ['1', '6', '8', '11', '12'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('尺寸与拼合比例确认', 'Size and assembly confirmed') },
      { at: bi('第 14 天', 'Day 14'), what: bi('四扇分别完成', 'All four leaves complete') },
      { at: bi('第 27 天', 'Day 27'), what: bi('装箱与干燥剂布点', 'Packed with desiccant mapped out') },
      { at: bi('第 38 天', 'Day 38'), what: bi('上门安装并交底湿度', 'Installed with a humidity briefing') },
    ],
    outcome: [
      {
        label: bi('交付后 6 个月', 'Six months on'),
        value: bi('0 起翘', 'No lifting'),
        note: bi('伸缩缝比任何涂层都更能挡住暖气房的干裂。', 'The expansion gap beats any coating against central-heating cracks.'),
      },
      {
        label: bi('湿度交底', 'Briefing'),
        value: bi('1 页双语卡', 'One bilingual card'),
        note: bi('把保养写成一页纸，退货就少一类理由。', 'A one-page care sheet removes a whole category of returns.'),
      },
    ],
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
    brief: bi(
      '九家门店要同一面墙，但不能看出是同一张图打印九次。',
      'Nine branches, one wall — without it looking like the same file printed nine times.',
    ),
    constraints: [
      { label: bi('模板', 'Template'), value: bi('规格单锁定', 'Spec sheet frozen') },
      { label: bi('色差', 'Colour'), value: bi('按色卡编号控制', 'Held by dye-card numbers') },
      { label: bi('派单', 'Routing'), value: bi('三家工坊分担', 'Split across three studios') },
    ],
    steps: ['7', '8', '10', '11'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('首店作品定为模板', 'The flagship becomes the template') },
      { at: bi('第 11 天', 'Day 11'), what: bi('三坊同批染秆', 'One dye batch across three studios') },
      { at: bi('第 20 天', 'Day 20'), what: bi('交叉质检比对', 'Cross-studio comparison check') },
      { at: bi('第 26 天', 'Day 26'), what: bi('首批四店完成挂装', 'First four branches hung') },
    ],
    outcome: [
      {
        label: bi('复制', 'Replication'),
        value: bi('7 家沿用', 'Seven reused it'),
        note: bi('模板化让新增门店只谈一次价。', 'A template means one negotiation for every new branch.'),
      },
      {
        label: bi('色差投诉', 'Colour claims'),
        value: bi('1 / 18 件', '1 of 18 pieces'),
        note: bi('交叉质检比对把差异压到肉眼勉强可辨。', 'Cross checks hold the gap just below visible.'),
      },
    ],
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
    brief: bi(
      '展签上不要只写"中国传统工艺"，要写清楚谁做的、做了多久。',
      'The label must not just say "traditional Chinese craft" — say who made it and how long it took.',
    ),
    constraints: [
      { label: bi('溯源', 'Provenance'), value: bi('12 道工序留痕', 'All twelve steps logged') },
      { label: bi('体量', 'Relief'), value: bi('七层叠压', 'Seven layers') },
      { label: bi('展陈', 'Display'), value: bi('恒湿展示柜', 'Climate case') },
    ],
    steps: ['3', '6', '9', '10', '11', '12'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('在地影像与光影采样', 'Site imagery and light sampling') },
      { at: bi('第 17 天', 'Day 17'), what: bi('叠压层完成，工时录入', 'Relief built, hours logged') },
      { at: bi('第 30 天', 'Day 30'), what: bi('清关文件与检疫提交', 'Customs and phytosanitary filed') },
      { at: bi('第 42 天', 'Day 42'), what: bi('布展并上线溯源页', 'Installed, provenance page live') },
    ],
    outcome: [
      {
        label: bi('扫码率', 'Code scans'),
        value: bi('展期高关注', 'Heavily scanned'),
        note: bi('观众真正想知道的是谁花了多少时间。', 'Visitors want to know who spent how long.'),
      },
      {
        label: bi('回程', 'Return'),
        value: bi('借展往返 2 票', 'Two round-trip legs'),
        note: bi('借展必须提前锁定回程与保险。', 'Loans need the return leg and cover booked up front.'),
      },
    ],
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
    brief: bi(
      '两百位嘉宾，人手一件，落地就能发，不能出现破损的外交事故。',
      'Two hundred delegates, one each, ready on arrival, with no room for a damaged-gift incident.',
    ),
    constraints: [
      { label: bi('包装', 'Packing'), value: bi('无框软包 + 现场装框', 'Frameless, framed locally') },
      { label: bi('体积重', 'Volumetric'), value: bi('下降近一半', 'Cut by roughly half') },
      { label: bi('批次', 'Batches'), value: bi('四批滚动交付', 'Four rolling batches') },
    ],
    steps: ['5', '8', '11', '12'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('确认礼宾尺寸与装箱数', 'Protocol size and carton count fixed') },
      { at: bi('第 8 天', 'Day 8'), what: bi('首批 60 件质检通过', 'First sixty passed QC') },
      { at: bi('第 15 天', 'Day 15'), what: bi('三批空运离港', 'Three air batches departed') },
      { at: bi('第 22 天', 'Day 22'), what: bi('当地装框与分装', 'Local framing and boxing') },
    ],
    outcome: [
      {
        label: bi('运费', 'Freight'),
        value: bi('降 41%', 'Down 41%'),
        note: bi('体积重才是小件礼品的成本主角。', 'Volumetric weight, not rate per kilo, drives the cost.'),
      },
      {
        label: bi('破损', 'Breakage'),
        value: bi('0 件', 'None'),
        note: bi('软包分批把风险摊到四个箱子里。', 'Soft packing in batches spreads risk over four cartons.'),
      },
    ],
  },
  {
    id: 'SV-0371',
    title: bi('《双雀衔枝》婚礼纪念双联', 'Two Birds, One Branch — wedding diptych'),
    client: bi('米兰 · 私人买家', 'Private commission, Milan'),
    country: 'IT',
    flag: '🇮🇹',
    category: 'private',
    motif: 'peony',
    palette: ['#d7b078', '#9c4f43', '#fbf4e5'],
    size: '400 × 600 mm × 2',
    ratio: 0.667,
    leadDays: 31,
    priceFrom: 2950,
    route: bi('空运专线 · 婚礼前送达', 'Air lane, timed to the wedding'),
    studio: bi('华县 · 麦艺工坊', 'Hua County studio'),
    story: bi(
      '新人希望礼物不是银器也不是瓷器。以麦秆的镜面光泽替代镀层，两幅合起来是一枝两雀；交付死线是婚期，倒排工期成为报价的一部分。',
      'The couple wanted something that was neither silver nor porcelain. Straw\'s mirror sheen replaced plating, and the two panels read as one branch with two birds. The wedding date was the hard deadline, so the schedule was costed backwards from it.',
    ),
    brief: bi(
      '不要在意大利随处能买到的东西；要在婚礼前三周必须到手。',
      'Nothing they could buy anywhere in Italy — and it must land three weeks before the wedding.',
    ),
    constraints: [
      { label: bi('死线', 'Deadline'), value: bi('婚期倒排 21 天', 'Twenty-one days counted back'), },
      { label: bi('光泽', 'Sheen'), value: bi('原色不染色', 'Undyed, natural lustre') },
      { label: bi('组合', 'Pairing'), value: bi('两幅拼成一枝', 'Two panels make one branch') },
    ],
    steps: ['1', '4', '6', '8', '12'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('锁定婚期与最晚离港日', 'Wedding date and last sailing day fixed') },
      { at: bi('第 10 天', 'Day 10'), what: bi('选料与刮青完成', 'Stalks selected and scraped') },
      { at: bi('第 22 天', 'Day 22'), what: bi('两幅对拼校验', 'Both panels checked against each other') },
      { at: bi('第 31 天', 'Day 31'), what: bi('提前 4 天送达', 'Delivered four days early') },
    ],
    outcome: [
      {
        label: bi('按期', 'On time'),
        value: bi('提前 4 天', 'Four days early'),
        note: bi('倒排工期必须留海运不可控之外的余量。', 'A back-planned schedule needs slack beyond the uncontrollable leg.'),
      },
      {
        label: bi('转介绍', 'Referrals'),
        value: bi('带来 2 单', 'Two more enquiries'),
        note: bi('礼赠类订单的传播路径是婚礼本身。', 'Gifting spreads through the event it marks.'),
      },
    ],
  },
  {
    id: 'SV-0383',
    title: bi('《麦浪刻度》年度股东礼', 'Harvest Scale — annual shareholder gift'),
    client: bi('苏黎世 · 私人银行', 'Private bank, Zurich'),
    country: 'CH',
    flag: '🇨🇭',
    category: 'gifting',
    motif: 'geometric',
    palette: ['#cfa96d', '#3d4f5e', '#f7f0e0'],
    size: '300 × 300 mm × 120',
    ratio: 1,
    leadDays: 40,
    priceFrom: 11800,
    route: bi('中欧班列 · 整箱', 'China–Europe rail, full pallet'),
    studio: bi('商丘 · 麦香工坊', 'Shangqiu studio'),
    story: bi(
      '一百二十件年度礼赠，预算与合规同时收紧：单件申报价值必须落在礼品税线以下，且要能说明材质来源。麦秆的农业剩余物属性正好提供了这条论证。',
      'One hundred and twenty gifts with budget and compliance both tight: each declared value had to stay under the gift-tax line and justify its material. Farm residue gave that argument for free.',
    ),
    brief: bi(
      '每件都要经得起审计，也要拿得出手。',
      'Every piece must survive an audit and still feel like a gift.',
    ),
    constraints: [
      { label: bi('申报', 'Declaration'), value: bi('单件低于礼品线', 'Per piece under the gift line') },
      { label: bi('材质', 'Material'), value: bi('农剩余物说明附卷', 'Residue statement filed') },
      { label: bi('运法', 'Lane'), value: bi('班列整箱，成本可控', 'Rail pallet, cost contained') },
    ],
    steps: ['3', '5', '7', '8', '11'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('与合规确认可用材质', 'Acceptable materials cleared with compliance') },
      { at: bi('第 16 天', 'Day 16'), what: bi('分三批染色与剪贴', 'Dyeing and laying in three runs') },
      { at: bi('第 28 天', 'Day 28'), what: bi('装箱单逐件对应编号', 'Packing list matched piece by piece') },
      { at: bi('第 40 天', 'Day 40'), what: bi('班列到站并分拨', 'Arrived by rail, then distributed') },
    ],
    outcome: [
      {
        label: bi('成本', 'Cost'),
        value: bi('比空运省 38%', '38% under air'),
        note: bi('批量与时效允许时，班列是欧洲的性价比解。', 'When lead time allows, rail is the value answer for Europe.'),
      },
      {
        label: bi('审计', 'Audit'),
        value: bi('一次通过', 'Passed first pass'),
        note: bi('材质说明提前写好，比事后补料省两周。', 'A material sheet written up front saves two weeks of delay.'),
      },
    ],
  },
  {
    id: 'SV-0396',
    title: bi('《六鹤过港》贵宾室长卷', 'Six Cranes Over the Port — lounge frieze'),
    client: bi('新加坡 · 机场贵宾室', 'Airport lounge, Singapore'),
    country: 'SG',
    flag: '🇸🇬',
    category: 'hospitality',
    motif: 'crane',
    palette: ['#d2ac70', '#41606f', '#f8f1e2'],
    size: '600 × 700 mm × 6 段',
    ratio: 0.857,
    leadDays: 52,
    priceFrom: 14600,
    route: bi('空运专线分批 · 夜间施工', 'Air lane in batches, night install'),
    studio: bi('三门峡 · 卢氏工坊', 'Sanmenxia studio'),
    story: bi(
      '运营中的贵宾室只能在停业的三小时窗口施工，作品被切成六段并编号，到场顺序与安装顺序严格一致。防火与反光指标由馆方指定，涂层与玻璃都得改。',
      'A live lounge allows a three-hour install window, so the frieze was cut into six numbered segments whose arrival order matched the fitting order. The operator specified fire and glare limits, which forced a coating and glass change.',
    ),
    brief: bi(
      '每天凌晨两点到五点可以施工，超过这个时间算事故。',
      'You may install between two and five in the morning. Anything longer is an incident.',
    ),
    constraints: [
      { label: bi('总幅面', 'Overall run'), value: bi('六段合计 3600 × 700 毫米', 'Six segments, 3600 × 700 mm together') },
      { label: bi('防火', 'Fire rating'), value: bi('涂层改配方', 'Coating reformulated') },
      { label: bi('反光', 'Glare'), value: bi('低反射罩面', 'Low-reflection facing') },
    ],
    steps: ['7', '10', '11', '12'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('现场复尺与停业窗口确认', 'Site survey and the shutdown window agreed') },
      { at: bi('第 24 天', 'Day 24'), what: bi('六段完成并通过防火送检', 'Six segments built and fire-tested') },
      { at: bi('第 46 天', 'Day 46'), what: bi('按安装顺序分批发运', 'Shipped in fitting order, in batches') },
      { at: bi('第 52 天', 'Day 52'), what: bi('三个夜间窗口装完', 'Installed across three night windows') },
    ],
    outcome: [
      {
        label: bi('施工窗口', 'Windows used'),
        value: bi('3 个夜间', 'Three nights'),
        note: bi('编号与到场顺序一致是唯一的解法。', 'Numbering matched to arrival order is the only way through.'),
      },
      {
        label: bi('返工', 'Rework'),
        value: bi('0 段', 'None'),
        note: bi('现场复尺把误差消化在出厂之前。', 'Re-measuring on site absorbs error before dispatch.'),
      },
    ],
  },
  {
    id: 'SV-0402',
    title: bi('《渡口》移民史展装置', 'The Crossing — migration history installation'),
    client: bi('纽约 · 社区博物馆', 'Community museum, New York'),
    country: 'US',
    flag: '🇺🇸',
    category: 'museum',
    motif: 'camel',
    palette: ['#b98a45', '#4b5a63', '#f4ecdb'],
    size: '1500 × 1000 mm × 3 + 展柜',
    ratio: 1.5,
    leadDays: 48,
    priceFrom: 12400,
    route: bi('海运拼箱 + 恒温柜', 'Sea LCL, climate container'),
    studio: bi('广元 · 秸秆画合作社', 'Guangyuan cooperative'),
    story: bi(
      '展品要用一种与劳工史相关的廉价材料，麦秆同时满足了材质叙事与预算。三幅一组配可拆卸展柜，闭展后可拆成标准尺寸再寄回，避免二次包装费用。',
      'The curators wanted a cheap material tied to labour history; straw carried the narrative and fit the budget. Three panels sit in a demountable case that breaks down to standard sizes after the show, avoiding a second crate bill.',
    ),
    brief: bi(
      '预算只有普通画布的三分之一，但材料本身要能讲出一段历史。',
      'A third of the cost of a canvas, and the material itself has to carry history.',
    ),
    constraints: [
      { label: bi('预算', 'Budget'), value: bi('对标画布成本', 'Benchmarked to canvas') },
      { label: bi('展柜', 'Case'), value: bi('可拆卸复用', 'Demountable, reusable') },
      { label: bi('归国', 'Return'), value: bi('拆成标准件寄回', 'Returned as standard modules') },
    ],
    steps: ['1', '3', '9', '10', '12'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('材质叙事与预算同时定案', 'Material story and budget settled together') },
      { at: bi('第 21 天', 'Day 21'), what: bi('三幅完成，检疫文件备齐', 'Three panels built, quarantine papers ready') },
      { at: bi('第 36 天', 'Day 36'), what: bi('海运到港并布展', 'Arrived by sea, installed') },
      { at: bi('第 48 天', 'Day 48'), what: bi('闭展拆解返运', 'Struck after closing and shipped back') },
    ],
    outcome: [
      {
        label: bi('包装成本', 'Crating cost'),
        value: bi('省一次二次装箱', 'One re-crating avoided'),
        note: bi('设计阶段就按返运尺寸反推。', 'Return dimensions were designed in from the start.'),
      },
      {
        label: bi('教育用途', 'Programme use'),
        value: bi('工坊课 6 场', 'Six workshop sessions'),
        note: bi('展品附带的工序说明直接变成了课程材料。', 'The craft notes shipped with it became class material.'),
      },
    ],
  },
  {
    id: 'SV-0415',
    title: bi('《潮纹》快闪店背景与纹样授权', 'Tide Pattern — pop-up backdrop and licence'),
    client: bi('首尔 · 化妆品牌', 'Cosmetics brand, Seoul'),
    country: 'KR',
    flag: '🇰🇷',
    category: 'fashion',
    motif: 'koi',
    palette: ['#cf9f5a', '#3f6b6a', '#fbf5e8'],
    size: '2600 × 1400 mm 可拆 4 片',
    ratio: 1.857,
    leadDays: 27,
    priceFrom: 6800,
    route: bi('空运小包分批 · 循环使用', 'Air parcel in batches, re-used'),
    studio: bi('北大荒 · 麦秆画工坊', 'Beidahuang studio'),
    story: bi(
      '快闪店要在四座城市巡回，背景板必须可拆、可寄、可重复搭建。四片模块化加磁吸接缝，让同一批作品跑完全程，纹样另外授权用于包装。',
      'A pop-up touring four cities needs a backdrop that can be taken down, shipped and rebuilt. Four modular slices with magnetic seams let one set complete the tour, while the motif was separately licensed for packaging.',
    ),
    brief: bi(
      '四城巡回，每站一周，背景板要能自己搬、反复用。',
      'Four cities, one week each — the backdrop has to move itself and be used again.',
    ),
    constraints: [
      { label: bi('模块', 'Modules'), value: bi('4 片磁吸接缝', 'Four slices, magnetic seams') },
      { label: bi('周转', 'Turnaround'), value: bi('站间 3 天转场', 'Three days between stops') },
      { label: bi('授权', 'Licence'), value: bi('另计包装使用权', 'Packaging use priced separately') },
    ],
    steps: ['5', '6', '8', '11'],
    timeline: [
      { at: bi('第 0 天', 'Day 0'), what: bi('转场时刻表倒排工期', 'Schedule built from the tour calendar') },
      { at: bi('第 11 天', 'Day 11'), what: bi('四片完成并试装', 'Four slices built and test-fitted') },
      { at: bi('第 19 天', 'Day 19'), what: bi('首站搭建', 'First stop erected') },
      { at: bi('第 27 天', 'Day 27'), what: bi('第二站复检合格', 'Re-checked and passing at stop two') },
    ],
    outcome: [
      {
        label: bi('复用', 'Reuse'),
        value: bi('一套跑完 2 站', 'One set, two stops in'),
        note: bi('磁吸接缝把返修从木工变成了对齐问题。', 'Magnetic seams turn repair into an alignment task.'),
      },
      {
        label: bi('衍生收入', 'Derivative'),
        value: bi('包装授权 1 项', 'One packaging licence'),
        note: bi('场景作品先卖使用权，再卖实物。', 'Set pieces sell a licence before they sell an object.'),
      },
    ],
  },
]

/** Options feeding the commission estimator. */
export const subjectOptions: { key: string; label: Bi; multiplier: number; days: number }[] = [
  { key: 'landscape', label: bi('山水 / 风景', 'Landscape'), multiplier: 1, days: 0 },
  { key: 'flora', label: bi('花鸟 / 牡丹', 'Flora & birds'), multiplier: 1.1, days: 2 },
  { key: 'portrait', label: bi('人像 / 家族肖像', 'Portrait'), multiplier: 1.45, days: 5 },
  { key: 'calligraphy', label: bi('书法 / 文字', 'Calligraphy'), multiplier: 0.9, days: -2 },
  { key: 'architecture', label: bi('建筑 / 地景', 'Architecture'), multiplier: 1.25, days: 3 },
  { key: 'brand', label: bi('品牌纹样 / 标识', 'Brand motif'), multiplier: 1.35, days: 4 },
  { key: 'pet', label: bi('宠物纪念', 'Pet memorial'), multiplier: 1.4, days: 4 },
]

/** `maxSideCm` is the longest single side, which is what a lane's size limit is measured against. */
export const sizeOptions: {
  key: string
  label: string
  area: number
  basePrice: number
  baseDays: number
  maxSideCm: number
}[] = [
  { key: 's', label: '300 × 400 mm', area: 0.12, basePrice: 260, baseDays: 9, maxSideCm: 40 },
  { key: 'm', label: '600 × 900 mm', area: 0.54, basePrice: 880, baseDays: 18, maxSideCm: 90 },
  { key: 'l', label: '900 × 1500 mm', area: 1.35, basePrice: 2250, baseDays: 30, maxSideCm: 150 },
  { key: 'xl', label: '1200 × 2400 mm', area: 2.88, basePrice: 4600, baseDays: 44, maxSideCm: 240 },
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

export const artworkById = (id: string): Artwork | undefined => artworks.find((a) => a.id === id)

/* ── Case → spec sheet ───────────────────────────────────────
   A delivered case carries prose, not form fields. These mappers
   read the prose back into a SpecInput so "enquire to this spec"
   lands on the enquiry form pre-filled instead of empty.
   ─────────────────────────────────────────────────────────── */

const subjectByMotif: Record<Motif, string> = {
  portrait: 'portrait',
  camel: 'architecture',
  architecture: 'architecture',
  landscape: 'landscape',
  peony: 'flora',
  botanical: 'flora',
  crane: 'flora',
  koi: 'flora',
  geometric: 'brand',
}

/** First two numbers in the size string are the panel's millimetre sides. */
export function specFromArtwork(a: Artwork): {
  subject: string
  size: string
  tone: string
  framing: string
  qty: number
  dest: string
  service: 'express' | 'art_air' | 'air_parcel' | 'rail' | 'sea_lcl'
  rush: boolean
  insurance: boolean
} {
  const sides = (a.size.match(/\d{3,4}/g) ?? []).map(Number)
  const area = sides.length >= 2 ? (sides[0] / 1000) * (sides[1] / 1000) : 0.54
  let size = sizeOptions[1].key
  let best = Infinity
  for (const s of sizeOptions) {
    const d = Math.abs(s.area - area) / s.area
    if (d < best) {
      best = d
      size = s.key
    }
  }

  const route = `${a.route.zh}${a.route.en}${a.story.zh}${a.story.en}`.toLowerCase()
  const lane = route.includes('sea') || route.includes('海运')
    ? 'sea_lcl'
    : route.includes('rail') || route.includes('班列')
      ? 'rail'
      : route.includes('parcel') || route.includes('小包') || route.includes('电商件')
        ? 'air_parcel'
        : 'art_air'

  const framing = route.includes('无框') || route.includes('frameless')
    ? 'none'
    : route.includes('展示柜') || route.includes('climate') || a.category === 'museum'
      ? 'case'
      : 'wood'

  // A trailing "× N" that is not a millimetre side is the piece count of the set.
  let qty = 1
  for (const part of a.size.split('×').slice(1)) {
    const counted = part.trim().match(/^(\d{1,4})(?!\s*(?:mm|cm))/)
    if (counted) qty = Math.max(qty, Number(counted[1]))
  }

  return {
    subject: subjectByMotif[a.motif],
    size,
    tone: route.includes('重彩') || a.category === 'fashion' ? 'vivid' : 'natural',
    framing,
    qty,
    dest: a.country,
    service: lane,
    rush: false,
    insurance: a.category === 'museum' || a.priceFrom > 6000,
  }
}
