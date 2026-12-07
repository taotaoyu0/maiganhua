import { bi } from '../i18n/lang'
import type { Bi } from '../i18n/lang'

/** The six milestones every cross-border art shipment is broken into. */
export type StageKey = 'picked' | 'export' | 'linehaul' | 'importc' | 'lastmile' | 'delivered'

/* ============================================================
   背景 · Background
   说明：本节中的行业与市场规模数字为**示意性演示数据**，
   用于产品原型表达，不代表真实统计口径。
   Figures in this section are **illustrative demo data** for the
   prototype and are not sourced statistics.
   ============================================================ */

export interface TimelineNode {
  era: Bi
  title: Bi
  text: Bi
}

export const heritageTimeline: TimelineNode[] = [
  {
    era: bi('隋唐', 'Sui–Tang'),
    title: bi('起源于田间', 'Born in the fields'),
    text: bi(
      '农人取麦秆熨平贴衬，作枕面、扇骨与窗花点缀，是麦秆画最早的形态。',
      'Farmers pressed straw flat and lined pillows, fan ribs and window panels — the earliest form of straw painting.',
    ),
  },
  {
    era: bi('宋元', 'Song–Yuan'),
    title: bi('进入市井', 'Into the marketplaces'),
    text: bi(
      '贴麦技艺随手工业作坊扩散，出现以麦秆光泽仿缂丝、仿羽毛的装饰件。',
      'The craft spread through artisan workshops; polished straw began imitating silk tapestry and feather sheen.',
    ),
  },
  {
    era: bi('明清', 'Ming–Qing'),
    title: bi('入贡成宫廷雅玩', 'Tribute to the court'),
    text: bi(
      '染色、烫烙技法成熟，麦秆剪贴作为地方贡品进入宫廷，形成"以草代金"的独特语言。',
      'Dyeing and pyrography matured; straw cut-and-paste entered imperial collections as tribute, forging a "grass in place of gold" vocabulary.',
    ),
  },
  {
    era: bi('20 世纪后期', 'Late 20th c.'),
    title: bi('产业带成型', 'Craft belts form'),
    text: bi(
      '以陕西华县、河南商丘与三门峡、四川广元、黑龙江北大荒等为代表，形成地域性麦秆画产地与外贸工艺品出口。',
      'Representative origins include Hua County (Shaanxi), Shangqiu & Sanmenxia (Henan), Guangyuan (Sichuan) and Beidahuang (Heilongjiang), feeding an export craft trade.',
    ),
  },
  {
    era: bi('当代', 'Contemporary'),
    title: bi('非遗 + 跨境', 'Living heritage × cross-border'),
    text: bi(
      '"麦秆剪贴"列入国家级非物质文化遗产名录；同时手工艺借独立站与柔性供应链直面海外消费者，本平台的定制模式正建立在这条交汇线上。',
      '"Straw cut-and-paste" is inscribed on China\'s national intangible heritage list. Handicraft now meets overseas buyers directly via DTC sites and flexible supply chains — the premise of this platform.',
    ),
  },
]

export interface PainPoint {
  icon: string
  problem: Bi
  answer: Bi
}

export const painPoints: PainPoint[] = [
  {
    icon: '◆',
    problem: bi('手艺在，订单不在', 'Craft survives, orders don\'t'),
    answer: bi(
      '传承人多依赖展会与中间商收购，出厂价被压到几十元，海外零售价却是数百美元，价差没有回到做画的人手里。',
      'Artisans sell through fairs and middlemen at a few tens of yuan, while the same piece retails overseas for hundreds of dollars. The spread never reaches the maker.',
    ),
  },
  {
    icon: '◆',
    problem: bi('有产品，无表达', 'Product exists, story doesn\'t'),
    answer: bi(
      '麦秆画在海外常被误认成"草编"或"纸贴"。缺少英文语境下的材料说明、工艺叙事与尺寸参照，买家无法判断价值。',
      'Overseas buyers mistake straw painting for "woven grass" or "paper collage". Without material context, craft narrative and scale reference in English, value is unreadable.',
    ),
  },
  {
    icon: '◆',
    problem: bi('能标准品，难定制', 'Stock ships, custom stalls'),
    answer: bi(
      '肖像、企业礼赠、酒店软装都是高毛利定制需求，但沟通稿样、打样确认、跨境收款与包装清关环节断裂，一单谈三个月。',
      'Portraits, corporate gifting and hospitality soft-furnishing are high-margin custom demands, yet proofing, payment and customs break the deal into a three-month negotiation.',
    ),
  },
  {
    icon: '◆',
    problem: bi('运得出，怕运坏', 'It ships, it breaks'),
    answer: bi(
      '麦秆画怕潮、怕压、怕温差开裂。缺少艺术品专线、木架包装与保险方案，货损直接吃掉整单利润。',
      'Straw is hygroscopic and cracks under pressure and thermal swing. Without art-logistics lanes, crating and insurance, damage eats the entire margin.',
    ),
  },
]

export const backgroundStats: { value: string; label: Bi; note: string }[] = [
  { value: '1400+', label: bi('麦秆贴画技艺传承年限（约）', 'Years of straw cut-and-paste (approx.)'), note: 'heritage' },
  { value: '10+', label: bi('核心工序环节', 'Core hand process steps'), note: 'process' },
  { value: '0', label: bi('原料成本趋近于零的农业剩余物', 'Farm residue with near-zero feedstock cost'), note: 'ecology' },
  { value: '≈30 天', label: bi('一件定制作品平均交付周期', 'Average lead time per commissioned piece'), note: 'demo' },
]

/* ============================================================
   价值 · Value
   ============================================================ */

export interface ValuePillar {
  key: string
  mark: string
  title: Bi
  summary: Bi
  points: Bi[]
}

export const valuePillars: ValuePillar[] = [
  {
    key: 'culture',
    mark: '文',
    title: bi('文化价值：可携带的中国叙事', 'Cultural: a portable Chinese narrative'),
    summary: bi(
      '麦秆画把"农事—节气—土地"的记忆压进一幅画，是比瓷器更轻、比书画更易懂的出海载体。',
      'Straw painting presses memories of farming, solar terms and land into one panel — lighter than porcelain, more legible than calligraphy.',
    ),
    points: [
      bi('以材质讲可持续的东方哲学：一根废弃麦秆成为传世之物。', 'Material as philosophy: a discarded stalk becomes an heirloom.'),
      bi('海外华人与收藏者的乡愁锚点，也是跨文化礼品的高辨识度选择。', 'A nostalgia anchor for the diaspora and a highly legible cross-cultural gift.'),
      bi('定制题材让非遗进入当代生活场景，而非停留在展柜里。', 'Commissioned subjects put living heritage back into daily life, not behind glass.'),
    ],
  },
  {
    key: 'economic',
    mark: '经',
    title: bi('经济价值：零成本原料的高倍增值', 'Economic: high-multiple value on free feedstock'),
    summary: bi(
      '原料取自农田剩余物，价值几乎全部来自工时与审美，天然适合"材料便宜、溢价极高"的手工艺出海模型。',
      'Feedstock is farm residue; value comes almost entirely from labour and taste — ideal for a low-material, high-premium export model.',
    ),
    points: [
      bi('从秸秆到成画，单位重量附加值提升可达数百至上千倍。', 'Residue to finished art lifts value per kilogram by hundreds to a thousand times.'),
      bi('DTC 定制砍掉中间层级，让价差回流到手工者与平台两侧。', 'DTC commissioning removes layers so the spread returns to makers and platform.'),
      bi('非标、限量、署名作品具备提价与复购空间，摆脱同质化比价。', 'Non-standard, signed, limited pieces escape price comparison on marketplaces.'),
    ],
  },
  {
    key: 'social',
    mark: '社',
    title: bi('社会价值：乡村就业与女性工时', 'Social: rural jobs and women\'s hours'),
    summary: bi(
      '剪贴工序可拆解、可居家完成，非常适合农闲时段的分散式生产，平台把碎片工时组织成可交付的产能。',
      'Cut-and-paste decomposes into home-based tasks suited to slack farming seasons; the platform organises fragmented hours into deliverable capacity.',
    ),
    points: [
      bi('按件计酬、就近接单，让留守劳动力不必离乡即可获得现金收入。', 'Piece-rate, nearby work pays migrant-left households without relocation.'),
      bi('订单驱动的师徒制培训，把传承人培养变成有收入支撑的过程。', 'Order-driven apprenticeship makes succession economically viable, not charitable.'),
      bi('作品署名与产地编码，让每位手工者的名字可被海外买家检索到。', 'Signature and origin codes make every maker searchable by overseas buyers.'),
    ],
  },
  {
    key: 'ecology',
    mark: '生',
    title: bi('生态价值：秸秆综合利用的一条出路', 'Ecological: a use for straw beyond burning'),
    summary: bi(
      '秸秆禁烧之后需要高值化出口。麦秆画把农业废弃物变成耐存艺术品，是"变废为宝"最小可行的商业闭环。',
      'After burn bans, straw needs high-value outlets. Straw painting turns residue into durable art — a minimal viable circular economy.',
    ),
    points: [
      bi('每千幅小幅作品约消耗数十公斤秸秆（示意口径），替代焚烧与填埋。', 'Each thousand small panels consume tens of kilograms of straw (illustrative), displacing burning and landfill.'),
      bi('天然材料、水性染料、可回收框架，符合欧盟市场环保采购偏好。', 'Natural material, water-based dyes, recyclable frames match EU green procurement.'),
      bi('低碳手工生产叙事可直接转化为海外市场的溢价理由与内容素材。', 'A low-carbon handmade story converts into premium justification and content.'),
    ],
  },
]

/* ============================================================
   创新 · Innovation
   ============================================================ */

export interface Innovation {
  no: string
  field: Bi
  title: Bi
  detail: Bi
  metric: Bi
}

export const innovations: Innovation[] = [
  {
    no: '01',
    field: bi('模式创新', 'Business model'),
    title: bi('C2M 反向定制：先有需求，再下工时', 'C2M reverse commissioning'),
    detail: bi(
      '海外买家在线提交题材、尺寸、色温与场景照片，系统生成规格单并派给匹配的工坊；工坊按产能报价，平台锁定交期与质量条款。生产从"先做后卖"变成"先卖后做"，库存风险归零。',
      'Buyers submit subject, size, colour temperature and a room photo; the system builds a spec sheet and routes it to matching studios, which bid against capacity while the platform fixes lead time and quality terms. Production flips from make-then-sell to sell-then-make, zeroing inventory risk.',
    ),
    metric: bi('库存占用 ↓ 100%', 'Inventory held ↓ 100%'),
  },
  {
    no: '02',
    field: bi('设计创新', 'Design'),
    title: bi('AI 出稿 + 人工复勾的定制工作流', 'AI draft, hand-refined commissioning'),
    detail: bi(
      '把买家上传的照片或抽象意图转成麦秆可执行的"贴块图"：限制色域到实际染料色卡、按麦秆宽度控制拼贴粒度、自动拆分可剪切的轮廓线。设计师在结果上复勾，工时从数天压到数小时。',
      'Buyer photos or abstract intent are converted into a workable "application map": gamut clamped to the real dye card, collage granularity bound to straw width, cuttable outlines split automatically. Designers refine over the result, compressing days into hours.',
    ),
    metric: bi('出稿周期 天 → 小时', 'Turnaround days → hours'),
  },
  {
    no: '03',
    field: bi('材料创新', 'Materials'),
    title: bi('防霉防蛀涂层与复合基材', 'Anti-mould coating, composite substrate'),
    detail: bi(
      '针对海运高湿与目的国温差，引入水性防霉防蛀浸渍与调湿内衬；基材从单层卡纸升级为铝蜂窝板，大幅降低大幅面作品的翘曲率。麦秆与竹丝、金属箔、亚克力做混合拼贴，扩展当代审美边界。',
      'Against marine humidity and destination thermal swing, water-based anti-mould and anti-insect impregnation plus humidity-buffering liners are used. Substrates move from card to aluminium honeycomb, cutting warp rates on large panels; mixed collage with bamboo, metal leaf and acrylic widens the contemporary palette.',
    ),
    metric: bi('货损与翘曲投诉 ↓（目标）', 'Damage & warp claims ↓ (target)'),
  },
  {
    no: '04',
    field: bi('供应链创新', 'Supply chain'),
    title: bi('工序解耦的分布式工坊网络', 'Decoupled process steps, a distributed studio network'),
    detail: bi(
      '把十余道工序拆成可选包：染秆、刮青、剪贴、烫烙、装裱分别由不同工坊承接，平台负责工序间的质检与流转。单一工坊产能不再是订单上限，旺季可以横向扩容。',
      'The dozen process steps are split into assignable packages — dyeing, scraping, cutting, pyrography, mounting — handled by different studios, with QC and handoff run by the platform. One studio\'s capacity stops being the order ceiling; peak season scales horizontally.',
    ),
    metric: bi('峰值产能可横向扩展', 'Peak capacity scales sideways'),
  },
  {
    no: '05',
    field: bi('信任创新', 'Trust'),
    title: bi('一物一码溯源与工艺证书', 'Per-piece provenance & craft certificate'),
    detail: bi(
      '每件作品背面嵌入唯一编码，扫码可见原料产地批次、各工序手工者、耗时、染料清单与出口报关信息；配套可验证的工艺证书，解决海外买家对"是否真手工、是否可持续"的疑问。',
      'Each panel carries a unique code on the reverse revealing straw origin batch, the maker of every stage, hours spent, dye manifest and export declaration. A verifiable craft certificate answers the overseas buyer\'s "is it truly handmade, truly sustainable" question.',
    ),
    metric: bi('可核查的手工性与产地', 'Verifiable handmade provenance'),
  },
  {
    no: '06',
    field: bi('体验创新', 'Experience'),
    title: bi('AR 上墙预览与拆件式包装', 'AR wall preview, flat-pack shipping'),
    detail: bi(
      '买家把手机对准自家墙面即可看到成画在真实光照与色温下的效果，并给出麦秆光泽随视角变化的模拟。同时把大幅面作品设计成模块化分片 + 现场拼接结构，使体积重下降、可用普通国际小包而非大件木箱运输。',
      'Buyers point a phone at their wall to see the finished panel under real light and colour temperature, with a simulated shift of straw sheen across viewing angles. Large works become modular slices assembled on site, cutting volumetric weight so ordinary international parcels replace crated freight.',
    ),
    metric: bi('体积重下降 → 运费下降', 'Volumetric weight down → freight down'),
  },
]

/* ============================================================
   工艺 · Craft process
   ============================================================ */

export const craftSteps: { n: string; name: Bi; note: Bi }[] = [
  { n: '1', name: bi('选料', 'Selecting'), note: bi('霜后麦秆，节长壁厚', 'Post-frost stalks, long thick nodes') },
  { n: '2', name: bi('浸泡', 'Soaking'), note: bi('软化纤维，去土去糖', 'Softening, removing soil and sugars') },
  { n: '3', name: bi('熏蒸', 'Fumigating'), note: bi('防霉防蛀前置处理', 'Anti-mould / insect pre-treatment') },
  { n: '4', name: bi('刮青', 'Scraping'), note: bi('刮去表皮至半透', 'Scraping the cuticle translucent') },
  { n: '5', name: bi('剖开', 'Splitting'), note: bi('剖成宽窄均匀的条带', 'Split into even ribbons') },
  { n: '6', name: bi('熨平', 'Ironing'), note: bi('低温熨展成平面片', 'Low-heat flattening into sheets') },
  { n: '7', name: bi('染色', 'Dyeing'), note: bi('水性色卡，控温控时', 'Water-based dye card, held to spec') },
  { n: '8', name: bi('剪贴', 'Cut & paste'), note: bi('按图分块贴衬', 'Blocking and laying on the substrate') },
  { n: '9', name: bi('烫烙', 'Pyrography'), note: bi('烙出明暗与肌理', 'Burning tone and texture') },
  { n: '10', name: bi('组合', 'Composing'), note: bi('多层叠压成立体', 'Layering into relief') },
  { n: '11', name: bi('罩护', 'Finishing'), note: bi('涂层与防潮内衬', 'Coating and moisture liner') },
  { n: '12', name: bi('装框', 'Framing'), note: bi('出口级框架与包装', 'Export-grade frame and pack') },
]

/* ============================================================
   UI 文案
   ============================================================ */

export const ui = {
  brand: bi('麦香远洋', 'Straw Voyage'),
  brandSub: bi('麦秆画跨境定制平台', 'Wheat Straw Painting · Cross-border Customisation'),

  nav: {
    background: bi('背景', 'Background'),
    showcase: bi('实例', 'Work'),
    value: bi('价值', 'Value'),
    innovation: bi('创新', 'Innovation'),
    process: bi('工序', 'Craft'),
    custom: bi('在线定制', 'Commission'),
    logistics: bi('物流查询', 'Track'),
  },

  hero: {
    kicker: bi('国家级非物质文化遗产 · 出海定制', 'National intangible heritage · made for export'),
    title: bi('一根麦秆，漂洋过海', 'A stalk of wheat, crossing oceans'),
    sub: bi(
      '把陕西、河南、四川、黑龙江工坊的手工产能，与海外买家的定制需求直接连起来：在线提交题材与尺寸，AI 出稿、工坊报价、艺术品专线送达，全程可查。',
      'We connect hand-straw studios in Shaanxi, Henan, Sichuan and Heilongjiang directly with overseas commissioners: submit a subject and size online, get an AI-assisted proof, take a studio quote, and follow the art-logistics leg door to door.',
    ),
    ctaPrimary: bi('开始定制一幅画', 'Commission a piece'),
    ctaSecondary: bi('查询我的包裹', 'Track my parcel'),
    scroll: bi('向下了解这门手艺', 'Scroll to the craft'),
  },

  background: {
    eyebrow: bi('背景', 'Why now'),
    title: bi('千年手艺，卡在出海的最后一步', 'A thousand-year craft stuck at the last mile'),
    intro: bi(
      '麦秆画不是新东西，缺的是一套让海外买家看得懂、下单快、收得到的现代通路。下面四个断点，是这个平台要逐段接上的地方。',
      'Straw painting is not new. What is missing is a route by which overseas buyers can understand it, order it, and receive it intact. These four breaks are what this platform sets out to close.',
    ),
    timelineTitle: bi('技艺脉络', 'Lineage of the craft'),
    painTitle: bi('四个断点', 'Four breaks in the chain'),
    statsNote: bi('本页行业数字为原型演示用的示意数据，非真实统计。', 'Figures on this page are illustrative prototype data, not real statistics.'),
  },

  showcase: {
    eyebrow: bi('实例', 'Selected commissions'),
    title: bi('已经寄出去的定制', 'Commissions already shipped'),
    intro: bi(
      '每一张卡片都是一个真实可交付的定制类型：题材、尺寸、目的地、工期与运法写在同一处，这也是平台下单页要采集的字段。',
      'Each card is a deliverable commission type — subject, size, destination, lead time and shipping method in one view, exactly the fields the order form collects.',
    ),
    filterAll: bi('全部', 'All'),
    detailOrigin: bi('题材', 'Subject'),
    detailSize: bi('尺寸', 'Size'),
    detailLead: bi('工期', 'Lead time'),
    detailRoute: bi('运法', 'Route'),
    detailMaker: bi('工坊', 'Studio'),
    days: bi('天', 'days'),
  },

  value: {
    eyebrow: bi('价值', 'What it is worth'),
    title: bi('四方价值，缺一不可', 'Four kinds of value, none optional'),
    intro: bi(
      '如果只算经济账，麦秆画是一门小生意；把文化、社会与生态价值一起计入，它才具备做平台和做品牌的理由。',
      'Counted only in money, straw painting is a small trade. Count cultural, social and ecological value too, and it becomes worth building a platform and a brand on.',
    ),
  },

  innovation: {
    eyebrow: bi('创新', 'What we changed'),
    title: bi('六个改动，围绕同一件事', 'Six changes, one problem'),
    intro: bi(
      '所有创新都指向同一个目标：让一个非标、脆弱、依赖手工的品类，能够被远程下单、被标准定价、被安全送达。',
      'Every change aims at one thing: making a non-standard, fragile, hand-dependent category remotely orderable, priceable and shippable.',
    ),
  },

  process: {
    eyebrow: bi('工序', 'The making'),
    title: bi('十二道工序，没有一道能省', 'Twelve steps, none skippable'),
    intro: bi(
      '这是理解价格的最好方式：一幅 60×90cm 的作品，仅剪贴与烫烙就要占去两天以上的手工时间。',
      'The clearest way to understand the price: a 60×90 cm panel takes over two days of hand time for cutting and pyrography alone.',
    ),
  },

  custom: {
    eyebrow: bi('在线定制', 'Commission'),
    title: bi('把想法变成一张规格单', 'Turn an idea into a spec sheet'),
    intro: bi(
      '选择题材、尺寸、色温与目的地，实时得到预估报价与交期区间。提交后进入工坊抢单，48 小时内收到确认稿。',
      'Pick subject, size, colour temperature and destination for a live estimate and lead-time band. After submission, studios bid and a confirmed proof returns within 48 hours.',
    ),
    subject: bi('题材', 'Subject'),
    size: bi('画芯尺寸', 'Panel size'),
    tone: bi('色温', 'Colour tone'),
    framing: bi('装裱', 'Framing'),
    qty: bi('数量', 'Quantity'),
    dest: bi('目的国 / 地区', 'Destination'),
    service: bi('物流方式', 'Service level'),
    rush: bi('加急（工期 −30%）', 'Rush (lead time −30%)'),
    insurance: bi('投保（申报价值 3%）', 'Insure (3% of declared value)'),
    resultBase: bi('作品制作', 'Artwork'),
    resultFreight: bi('国际运费', 'International freight'),
    resultPack: bi('包装与报关', 'Crating & customs'),
    resultTotal: bi('预估总额', 'Estimated total'),
    resultLead: bi('预估工期', 'Estimated lead time'),
    reset: bi('重置', 'Reset'),
    submit: bi('提交定制需求', 'Submit commission brief'),
    submitted: bi('已生成规格单，工坊报价将在 48 小时内送达邮箱。', 'Brief logged — studio quotes reach you within 48 hours.'),
    disclaimer: bi('报价为演示口径，实际以工坊抢单结果与海关归类为准。', 'Estimates are for demonstration; final price follows studio bidding and customs classification.'),
    days: bi('工作日', 'working days'),
  },

  logistics: {
    eyebrow: bi('物流服务', 'Logistics'),
    title: bi('艺术品专线，全程可查', 'Art lanes, fully traceable'),
    intro: bi(
      '输入单号查询节点，或用运价试算选择合适线路。麦秆画的运输核心不是快，而是恒湿、防压、防温差开裂。',
      'Enter a tracking number for node history, or estimate freight to pick the right lane. For straw art the priority is not speed — it is stable humidity, compression and thermal control.',
    ),
    trackTitle: bi('运单查询', 'Track a shipment'),
    trackPlaceholder: bi('输入运单号，如 SV-2408-DE-0091', 'Enter a tracking no. e.g. SV-2408-DE-0091'),
    trackBtn: bi('查询', 'Track'),
    trackEmpty: bi('试试这些演示单号：', 'Try one of these demo numbers:'),
    trackNotFound: bi('未查询到该单号。请核对承运商前缀，或从下方示例单号开始。', 'No shipment found. Check the carrier prefix, or start from a demo number below.'),
    stage: bi('当前阶段', 'Current stage'),
    eta: bi('预计送达', 'ETA'),
    lastScan: bi('最后扫描', 'Last scan'),
    nodes: bi('节点轨迹', 'Scan history'),
    declared: bi('申报价值', 'Declared value'),
    weight: bi('计费重量', 'Chargeable weight'),
    service: bi('服务', 'Service'),
    route: bi('路线', 'Route'),
    humidity: bi('箱内湿度记录', 'In-box humidity log'),
    calcTitle: bi('运价与时效试算', 'Freight & transit estimator'),
    dest: bi('目的地', 'Destination'),
    weightInput: bi('计费重量 (kg)', 'Chargeable weight (kg)'),
    level: bi('线路等级', 'Service level'),
    artPack: bi('艺术品包装（木架 + 调湿内衬）', 'Art pack (crate + humidity liner)'),
    estCost: bi('预估运费', 'Estimated freight'),
    estDays: bi('预估时效', 'Estimated transit'),
    daysRange: bi('天', 'days'),
    lanesTitle: bi('可选线路', 'Available lanes'),
    lanesNote: bi('运价与时效为演示数据，实际以舱位与目的国关税为准。', 'Rates and transit times are demo values; live capacity and destination duty apply in production.'),
    stages: {
      picked: bi('已揽收', 'Picked up'),
      export: bi('出口清关', 'Export clearance'),
      linehaul: bi('干线运输', 'Line haul'),
      importc: bi('进口清关', 'Import clearance'),
      lastmile: bi('末端派送', 'Last mile'),
      delivered: bi('已签收', 'Delivered'),
    } as Record<StageKey, Bi>,
  },

  assistant: {
    open: bi('AI 客服', 'AI Assistant'),
    title: bi('麦麦 · 跨境顾问', 'Maimai · Export concierge'),
    subtitle: bi('定制 / 报价 / 物流 / 清关，随时问', 'Commissioning, pricing, logistics, customs'),
    placeholder: bi('问我关于麦秆画的问题…', 'Ask me about straw painting…'),
    send: bi('发送', 'Send'),
    greeting: bi(
      '你好，我是麦麦。可以帮你判断题材能不能做、估算价格与工期、查运单，或者解释清关需要哪些材料。用中文或英文提问都可以。',
      'Hi, I\'m Maimai. I can tell you whether a subject is feasible, estimate price and lead time, track a shipment, or explain customs paperwork. Ask in Chinese or English.',
    ),
    suggested: bi('猜你想问', 'Suggested'),
    thinking: bi('正在查阅工艺与运价资料…', 'Checking craft and freight data…'),
    clear: bi('清空对话', 'Clear'),
    demoNote: bi('本地规则引擎演示，无需网络与 API Key。', 'Local rule-engine demo — no network or API key needed.'),
  },

  footer: {
    tagline: bi('让手艺被看见，让订单能落地。', 'Craft made visible. Orders made deliverable.'),
    col1: bi('平台', 'Platform'),
    col2: bi('服务', 'Services'),
    col3: bi('联系', 'Contact'),
    disclaimer: bi(
      '本站为产品原型演示：工坊、订单、运单、费率与行业数字均为虚构示例数据，不构成商业要约或物流承诺。',
      'This is a product prototype: studios, orders, shipments, rates and industry figures are fictional sample data and form no commercial offer or logistics commitment.',
    ),
    rights: bi('本站为原型演示，非在线服务', 'Prototype demo · Not a live service'),
  },
}
