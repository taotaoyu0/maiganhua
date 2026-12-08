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

/** One row of a quantified breakdown. `share` is the plotted magnitude on a 0..1
 *  scale: for `split` the shares sum to 1, for `funnel`/`rate` they are read
 *  relative to the largest row, so the renderer normalises by max. */
export interface GapLine {
  label: Bi
  share: number
  display: Bi
}

export interface PainBreakdown {
  kind: 'split' | 'funnel' | 'rate'
  /** Big figure shown above the bars — the number the paragraph is arguing. */
  headline: Bi
  headlineNote: Bi
  title: Bi
  lines: GapLine[]
  takeaway: Bi
}

export interface PainPoint {
  icon: string
  problem: Bi
  answer: Bi
  breakdown: PainBreakdown
}

export const painPoints: PainPoint[] = [
  {
    icon: '◆',
    problem: bi('手艺在，订单不在', 'Craft survives, orders don\'t'),
    answer: bi(
      '传承人多依赖展会与中间商收购，出厂价被压到几十元，海外零售价却是数百美元，价差没有回到做画的人手里。',
      'Artisans sell through fairs and middlemen at a few tens of yuan, while the same piece retails overseas for hundreds of dollars. The spread never reaches the maker.',
    ),
    breakdown: {
      kind: 'split',
      headline: bi('9%', '9%'),
      headlineNote: bi('做画的人分到的零售份额（示意）', 'Retail share kept by the maker (illustrative)'),
      title: bi('一件 60×90 作品的海外零售价去哪了', 'Where one panel\'s overseas retail price goes'),
      lines: [
        { label: bi('手工者与工坊', 'Maker and studio'), share: 0.09, display: bi('38 美元', 'USD 38') },
        { label: bi('中间收购与出口层', 'Buying agents and export'), share: 0.16, display: bi('67 美元', 'USD 67') },
        { label: bi('头程物流与报关', 'Line haul and customs'), share: 0.13, display: bi('55 美元', 'USD 55') },
        { label: bi('进口分销与仓储', 'Import distribution and storage'), share: 0.22, display: bi('92 美元', 'USD 92') },
        { label: bi('零售渠道与运营', 'Retail channel and overhead'), share: 0.24, display: bi('101 美元', 'USD 101') },
        { label: bi('品牌溢价与毛利', 'Brand margin'), share: 0.16, display: bi('67 美元', 'USD 67') },
      ],
      takeaway: bi(
        '平台不做收购压价：工坊按工序包直接报价，手工者份额目标提到 38%，价差的一半留在产地。',
        'The platform does not buy low: studios bid per process package, lifting the maker share toward 38% so half the spread stays at origin.',
      ),
    },
  },
  {
    icon: '◆',
    problem: bi('有产品，无表达', 'Product exists, story doesn\'t'),
    answer: bi(
      '麦秆画在海外常被误认成"草编"或"纸贴"。缺少英文语境下的材料说明、工艺叙事与尺寸参照，买家无法判断价值。',
      'Overseas buyers mistake straw painting for "woven grass" or "paper collage". Without material context, craft narrative and scale reference in English, value is unreadable.',
    ),
    breakdown: {
      kind: 'rate',
      headline: bi('3.1% → 11.4%', '3.1% → 11.4%'),
      headlineNote: bi('补齐工艺叙事后的询盘转化变化（演示口径）', 'Enquiry conversion after the craft narrative is supplied (demo)'),
      title: bi('买家提问里，没有答案的那部分', 'The questions the listing never answers'),
      lines: [
        { label: bi('材质与工艺怎么做的', 'What it is made of, how'), share: 0.34, display: bi('34% 的提问', '34% of asks') },
        { label: bi('尺寸与上墙比例参照', 'Scale reference on a wall'), share: 0.22, display: bi('22% 的提问', '22% of asks') },
        { label: bi('是否真手工、是否原作', 'Truly handmade, truly original'), share: 0.18, display: bi('18% 的提问', '18% of asks') },
        { label: bi('潮湿或暖气房如何保养', 'Care in damp or heated rooms'), share: 0.14, display: bi('14% 的提问', '14% of asks') },
        { label: bi('交期与清关要多久', 'Lead time and customs'), share: 0.12, display: bi('12% 的提问', '12% of asks') },
      ],
      takeaway: bi(
        '这五类提问各对应一块可复用的双语内容：工艺叙写、上墙比例图、溯源证书、保养卡、时效表。写一次，卖到所有市场。',
        'Each of those five maps to one reusable bilingual asset: craft copy, wall-scale mock-up, provenance certificate, care card, transit table. Write once, sell everywhere.',
      ),
    },
  },
  {
    icon: '◆',
    problem: bi('能标准品，难定制', 'Stock ships, custom stalls'),
    answer: bi(
      '肖像、企业礼赠、酒店软装都是高毛利定制需求，但沟通稿样、打样确认、跨境收款与包装清关环节断裂，一单谈三个月。',
      'Portraits, corporate gifting and hospitality soft-furnishing are high-margin custom demands, yet proofing, payment and customs break the deal into a three-month negotiation.',
    ),
    breakdown: {
      kind: 'funnel',
      headline: bi('17%', '17%'),
      headlineNote: bi('定制询盘最终交付比例（演示口径）', 'Share of custom enquiries that reach delivery (demo)'),
      title: bi('100 条定制询盘，死在哪一段', 'Where 100 custom enquiries leak'),
      lines: [
        { label: bi('收到询盘', 'Enquiry received'), share: 1, display: bi('100 条', '100') },
        { label: bi('报出价格', 'Quoted'), share: 0.62, display: bi('62 条', '62') },
        { label: bi('确认稿样', 'Proof approved'), share: 0.38, display: bi('38 条', '38') },
        { label: bi('完成收款', 'Payment taken'), share: 0.21, display: bi('21 条', '21') },
        { label: bi('完好交付', 'Delivered intact'), share: 0.17, display: bi('17 条', '17') },
      ],
      takeaway: bi(
        '断点在沟通与收款，不在产能。规格单一次收齐字段、48 小时工坊抢单、分段收款，把平均 11 轮沟通压到 3 轮、68 天压到 26 天。',
        'The break is in negotiation and settlement, not capacity. One spec sheet captures every field, studios bid in 48 hours, payment splits by stage — 11 rounds collapse to 3, 68 days to 26.',
      ),
    },
  },
  {
    icon: '◆',
    problem: bi('运得出，怕运坏', 'It ships, it breaks'),
    answer: bi(
      '麦秆画怕潮、怕压、怕温差开裂。缺少艺术品专线、木架包装与保险方案，货损直接吃掉整单利润。',
      'Straw is hygroscopic and cracks under pressure and thermal swing. Without art-logistics lanes, crating and insurance, damage eats the entire margin.',
    ),
    breakdown: {
      kind: 'rate',
      headline: bi('1.6% vs 12.3%', '1.6% vs 12.3%'),
      headlineNote: bi('最佳线路与最差运法的货损投诉率（演示）', 'Claim rate on the best lane versus the worst (demo)'),
      title: bi('破损与翘曲投诉率，按运法拆开', 'Damage and warp claims, by shipping method'),
      lines: [
        { label: bi('艺术品空运专线：恒湿加木架', 'Art air lane, climate and crate'), share: 0.016, display: bi('1.6%', '1.6%') },
        { label: bi('中欧班列：含防潮内衬', 'Rail to Europe, moisture liner'), share: 0.052, display: bi('5.2%', '5.2%') },
        { label: bi('空运小包：无框软包', 'Air parcel, frameless'), share: 0.071, display: bi('7.1%', '7.1%') },
        { label: bi('国际快递：普通舱温差大', 'Express, ambient hold'), share: 0.094, display: bi('9.4%', '9.4%') },
        { label: bi('海运拼箱：未打木架', 'Sea groupage, uncrated'), share: 0.123, display: bi('12.3%', '12.3%') },
      ],
      takeaway: bi(
        '一票货损平均吃掉 3.2 票的运费利润，还要赔一次口碑。平台按尺寸与运法强制推荐包装，并把箱内湿度曲线交给买家。',
        'One claim erases the freight margin of 3.2 shipments and a reputation with it. The platform enforces a pack spec by size and lane, and hands the buyer the in-box humidity curve.',
      ),
    },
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

export interface ValueMetric {
  label: Bi
  value: Bi
  caption: Bi
  /** 0..1 bar fill. */
  share: number
}

export interface ValuePillar {
  key: string
  mark: string
  title: Bi
  summary: Bi
  points: Bi[]
  metrics: ValueMetric[]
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
    metrics: [
      {
        label: bi('双语工艺叙事覆盖', 'Bilingual craft narrative coverage'),
        value: bi('12 / 12 道工序', '12 / 12 steps'),
        caption: bi('每道工序都有中英对照的做法与用料说明。', 'Every step carries a Chinese and English account of method and material.'),
        share: 1,
      },
      {
        label: bi('可核查的溯源字段', 'Verifiable provenance fields'),
        value: bi('9 项', '9 fields'),
        caption: bi('产地批次、各工序手工者、耗时、染料清单、报关记录。', 'Origin batch, maker per stage, hours, dye manifest, customs record.'),
        share: 0.75,
      },
      {
        label: bi('买家理解度自评', 'Buyer comprehension, self-rated'),
        value: bi('提升（演示）', 'Up (demo)'),
        caption: bi('补齐材质与尺寸参照后的问卷口径，非统计结论。', 'Survey wording after material and scale context is added; not a statistic.'),
        share: 0.8,
      },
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
    metrics: [
      {
        label: bi('手工者分得的零售价', 'Retail share reaching the maker'),
        value: bi('9% → 38%', '9% → 38%'),
        caption: bi('去掉收购层与进口分销后的目标归属，演示口径。', 'Target attribution once buying and import layers are removed; demo figure.'),
        share: 0.38,
      },
      {
        label: bi('单位重量附加值', 'Value added per kilogram'),
        value: bi('×400 量级', 'Roughly ×400'),
        caption: bi('秸秆以公斤计，成画以件计，差额几乎全是工时。', 'Straw is weighed, panels are counted; the gap is almost pure labour.'),
        share: 0.9,
      },
      {
        label: bi('先卖后做的库存占用', 'Inventory held under sell-then-make'),
        value: bi('0 件', '0 pieces'),
        caption: bi('定制单先收款后排产，成品不落库存。', 'Commissions are paid before scheduling, so no finished stock accumulates.'),
        share: 1,
      },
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
    metrics: [
      {
        label: bi('可拆包外派的工序', 'Steps that can be farmed out'),
        value: bi('7 / 12 道', '7 / 12 steps'),
        caption: bi('选料、刮青、剖开、熨平、染色、剪贴、烫烙不依赖同一场地与同一台设备。', 'Sorting, scraping, splitting, ironing, dyeing, laying and burning need neither one roof nor one bench.'),
        share: 0.58,
      },
      {
        label: bi('农闲可动员工时', 'Hours available off-season'),
        value: bi('约 40 天 / 人', 'About 40 days / person'),
        caption: bi('秋收后至春节前，是合作社的主要排产窗口。', 'After the autumn harvest and before the lunar new year is the scheduling window.'),
        share: 0.6,
      },
      {
        label: bi('结算方式', 'How makers are paid'),
        value: bi('按工序包', 'Per process package'),
        caption: bi('按件计酬、就近接单，质检不过的那道退回返工。', 'Piece-rate, local pickup; a failed check returns only that stage.'),
        share: 0.5,
      },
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
    metrics: [
      {
        label: bi('原料来自农田剩余物', 'Feedstock is farm residue'),
        value: bi('全部', 'All of it'),
        caption: bi('取霜后麦秆，不占耕地、不砍林木。', 'Post-frost stalks only — no farmland diverted, no trees cut.'),
        share: 1,
      },
      {
        label: bi('每千幅小幅作品耗秆', 'Straw consumed per thousand panels'),
        value: bi('数十公斤', 'Tens of kilograms'),
        caption: bi('示意口径，用于表达"替代焚烧"的量级而非实测。', 'Illustrative: the order of magnitude that displaces burning, not a measure.'),
        share: 0.35,
      },
      {
        label: bi('框架与包装可回收', 'Recyclable frame and pack'),
        value: bi('木 + 铝蜂窝', 'Wood and honeycomb'),
        caption: bi('水性染料与纸基内衬，符合欧盟绿色采购偏好。', 'Water-based dyes and paper liners match EU green procurement.'),
        share: 0.7,
      },
    ],
  },
]

/** Value attribution of one commissioned panel, under two accounting views.
 *  Switching the view is the section's argument made interactive: the same sale,
 *  split by the old chain and by the platform chain. Shares sum to 1 per view. */
export interface LedgerLine {
  who: Bi
  share: number
  note: Bi
}

export interface LedgerView {
  key: 'traditional' | 'platform'
  label: Bi
  caption: Bi
  makerShare: number
  lines: LedgerLine[]
}

export const valueLedger: LedgerView[] = [
  {
    key: 'traditional',
    label: bi('传统外贸链路', 'The old export chain'),
    caption: bi('展会成交、中间商收购、多级分销——价差留在渠道，不在产地。', 'Fairs, buying agents, multi-tier distribution — the margin sits in the channel, not at origin.'),
    makerShare: 0.09,
    lines: [
      { who: bi('手工者与工坊', 'Maker and studio'), share: 0.09, note: bi('按件收购价结算', 'Paid at the buying-agent piece rate') },
      { who: bi('原料与辅料', 'Feedstock and sundries'), share: 0.02, note: bi('麦秆近乎免费，染料与卡纸另计', 'Straw is free; dyes and board are not') },
      { who: bi('中间收购与出口', 'Buying and export layers'), share: 0.16, note: bi('压价与账期都发生在这里', 'Where price is squeezed and terms stretch') },
      { who: bi('头程物流与报关', 'Line haul and customs'), share: 0.13, note: bi('普通舱位，货损另计', 'Ambient holds, claims separate') },
      { who: bi('进口分销与仓储', 'Import and warehousing'), share: 0.22, note: bi('一级二级批发各加一道', 'Each wholesale tier adds its own mark-up') },
      { who: bi('零售渠道与运营', 'Retail channel and overhead'), share: 0.24, note: bi('店租、人工、退换', 'Rent, staff, returns') },
      { who: bi('品牌溢价与毛利', 'Brand margin'), share: 0.14, note: bi('故事写在包装上，钱归品牌方', 'The story is printed on the box; the margin is the brand\'s') },
    ],
  },
  {
    key: 'platform',
    label: bi('平台定制链路', 'The platform chain'),
    caption: bi('工坊抢单、分段收款、艺术品专线——去掉收购与分销两层，钱留在产地与物流确定性上。', 'Studios bid, payment splits by stage, art lanes carry it — the buying and distribution layers go, so cash stays at origin and buys delivery certainty.'),
    makerShare: 0.38,
    lines: [
      { who: bi('手工者与工坊', 'Maker and studio'), share: 0.38, note: bi('按工序包报价，署名随货', 'Bids per package, signature ships with the work') },
      { who: bi('原料与辅料', 'Feedstock and sundries'), share: 0.03, note: bi('含防霉涂层与调湿内衬', 'Includes coating and humidity liner') },
      { who: bi('设计与出稿', 'Design and proofing'), share: 0.06, note: bi('限制色域后的贴块图与复勾', 'Application map and hand refinement') },
      { who: bi('出口与合规', 'Export and compliance'), share: 0.08, note: bi('熏蒸、材质成分表、归类沟通', 'Fumigation, material sheets, classification') },
      { who: bi('头程物流与报关', 'Line haul and customs'), share: 0.17, note: bi('恒湿舱与木架，货损率换确定性', 'Climate hold and crate — paying for a lower claim rate') },
      { who: bi('末端派送与安装', 'Last mile and fitting'), share: 0.07, note: bi('现场拼接与湿度交底', 'On-site assembly and a humidity briefing') },
      { who: bi('溯源与保险', 'Provenance and insurance'), share: 0.05, note: bi('一物一码与申报投保', 'Per-piece code and declared cover') },
      { who: bi('平台运营', 'Platform operations'), share: 0.16, note: bi('质检、流转、售后与站点', 'Quality gates, handoff, service, storefront') },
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

/**
 * Twelve process steps. `hours` is hand time for one 60×90 cm landscape panel —
 * the baseline the price breakdown in `engine/craft.ts` scales from, so the
 * labour split shown to a buyer is derived from these numbers, not invented per
 * quote. `subjectWeight` is how much of a subject's extra complexity lands on
 * this step: soaking is throughput, pyrography is not.
 */
export interface CraftStep {
  n: string
  name: Bi
  note: Bi
  hours: number
  subjectWeight: number
  packable: boolean
  role: Bi
  qc: Bi
}

export const craftSteps: CraftStep[] = [
  {
    n: '1',
    name: bi('选料', 'Selecting'),
    note: bi('霜后麦秆，节长壁厚', 'Post-frost stalks, long thick nodes'),
    hours: 3,
    subjectWeight: 0.2,
    packable: true,
    role: bi('合作社', 'Cooperative'),
    qc: bi('按节长与壁厚分等，剔除虫眼', 'Graded by node length and wall thickness; insect holes rejected'),
  },
  {
    n: '2',
    name: bi('浸泡', 'Soaking'),
    note: bi('软化纤维，去土去糖', 'Softening, removing soil and sugars'),
    hours: 1.5,
    subjectWeight: 0,
    packable: false,
    role: bi('工坊', 'Studio'),
    qc: bi('含糖量试纸与软化均匀度', 'Sugar test strip and even softening'),
  },
  {
    n: '3',
    name: bi('熏蒸', 'Fumigating'),
    note: bi('防霉防蛀前置处理', 'Anti-mould / insect pre-treatment'),
    hours: 1,
    subjectWeight: 0,
    packable: false,
    role: bi('处置点', 'Treatment point'),
    qc: bi('药剂残留检测，出证明编号', 'Residue assay; the certificate number is logged'),
  },
  {
    n: '4',
    name: bi('刮青', 'Scraping'),
    note: bi('刮去表皮至半透', 'Scraping the cuticle translucent'),
    hours: 9,
    subjectWeight: 0.3,
    packable: true,
    role: bi('手工者', 'Maker'),
    qc: bi('透光均匀，无刮穿与起毛', 'Even translucency, no breakthrough or fuzz'),
  },
  {
    n: '5',
    name: bi('剖开', 'Splitting'),
    note: bi('剖成宽窄均匀的条带', 'Split into even ribbons'),
    hours: 7.5,
    subjectWeight: 0.2,
    packable: true,
    role: bi('手工者', 'Maker'),
    qc: bi('条带宽窄公差 0.2 毫米内', 'Ribbon width held inside a 0.2 mm tolerance'),
  },
  {
    n: '6',
    name: bi('熨平', 'Ironing'),
    note: bi('低温熨展成平面片', 'Low-heat flattening into sheets'),
    hours: 6,
    subjectWeight: 0.1,
    packable: true,
    role: bi('手工者', 'Maker'),
    qc: bi('平整度与焦化点', 'Flatness and any scorch marks'),
  },
  {
    n: '7',
    name: bi('染色', 'Dyeing'),
    note: bi('水性色卡，控温控时', 'Water-based dye card, held to spec'),
    hours: 4.5,
    subjectWeight: 0.4,
    packable: true,
    role: bi('染秆坊', 'Dyeing studio'),
    qc: bi('对色卡编号比色，同批留样', 'Compared against the dye card number; a batch sample is kept'),
  },
  {
    n: '8',
    name: bi('剪贴', 'Cut & paste'),
    note: bi('按图分块贴衬', 'Blocking and laying on the substrate'),
    hours: 12,
    subjectWeight: 1,
    packable: true,
    role: bi('剪贴坊', 'Laying studio'),
    qc: bi('接缝错位与起翘', 'Seam offset and lifting'),
  },
  {
    n: '9',
    name: bi('烫烙', 'Pyrography'),
    note: bi('烙出明暗与肌理', 'Burning tone and texture'),
    hours: 8,
    subjectWeight: 1,
    packable: true,
    role: bi('烫烙师', 'Pyrographer'),
    qc: bi('明暗阶调与烧穿风险', 'Tonal steps and burn-through risk'),
  },
  {
    n: '10',
    name: bi('组合', 'Composing'),
    note: bi('多层叠压成立体', 'Layering into relief'),
    hours: 3.5,
    subjectWeight: 0.6,
    packable: false,
    role: bi('主创', 'Lead maker'),
    qc: bi('层间对位与体量关系', 'Layer registration and relief balance'),
  },
  {
    n: '11',
    name: bi('罩护', 'Finishing'),
    note: bi('涂层与防潮内衬', 'Coating and moisture liner'),
    hours: 1.5,
    subjectWeight: 0.1,
    packable: false,
    role: bi('工坊', 'Studio'),
    qc: bi('涂层厚度与湿度曲线复测', 'Coating thickness and a re-read of the humidity curve'),
  },
  {
    n: '12',
    name: bi('装框', 'Framing'),
    note: bi('出口级框架与包装', 'Export-grade frame and pack'),
    hours: 2,
    subjectWeight: 0.1,
    packable: false,
    role: bi('装裱坊', 'Mounting studio'),
    qc: bi('伸缩缝、木架与记录仪', 'Expansion allowance, crate, data logger'),
  },
]

/** Total baseline hand time, used by the process → price link. */
export const craftBaselineHours = craftSteps.reduce((s, x) => s + x.hours, 0)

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
    rfq: bi('询价', 'Quotes'),
    landed: bi('到手价', 'Landed'),
    order: bi('流水线', 'Pipeline'),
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
    gapTitle: bi('把它拆开算', 'The same break, counted'),
    statsNote: bi('本页行业数字为原型演示用的示意数据，非真实统计。', 'Figures on this page are illustrative prototype data, not real statistics.'),
    splitHint: bi('各段相加等于零售价', 'Segments add up to the retail price'),
    funnelHint: bi('条越短，这一段漏掉的越多', 'Shorter bar, more lost at this stage'),
    rateHint: bi('最长条是该断点的峰值', 'The longest bar is this break\'s peak'),
    takeawayLabel: bi('平台怎么接', 'How the platform closes it'),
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
    openCase: bi('看完整案例', 'Open the full case'),
    specLines: bi('条规格', 'spec lines'),
  },

  value: {
    eyebrow: bi('价值', 'What it is worth'),
    title: bi('四方价值，缺一不可', 'Four kinds of value, none optional'),
    intro: bi(
      '如果只算经济账，麦秆画是一门小生意；把文化、社会与生态价值一起计入，它才具备做平台和做品牌的理由。',
      'Counted only in money, straw painting is a small trade. Count cultural, social and ecological value too, and it becomes worth building a platform and a brand on.',
    ),
    metricsTitle: bi('这一维怎么量化', 'How this dimension is counted'),
    metricsHint: bi('点开任一维度看具体指标', 'Open a dimension to see its indicators'),
    ledgerTitle: bi('同一笔生意，两种算法', 'The same sale, counted two ways'),
    ledgerIntro: bi(
      '切换算法看的是同一件作品：钱在传统链路里停在渠道，在平台链路里回到产地和交付确定性上。',
      'Both views price one panel. The old chain parks the money in the channel; the platform sends it back to origin and into delivery certainty.',
    ),
    makerShareLabel: bi('回到产地', 'Back at origin'),
    ledgerCheck: bi('各段合计', 'Segments total'),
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
    linkTitle: bi('工时怎么变成这张报价', 'How hand hours become this price'),
    linkIntro: bi(
      '换尺寸或换题材，下面每一道工序的工时和成本占比都会重算——它们加总就是定制页那个单价的构成。',
      'Change the size or the subject and every step below re-costs — together they are the composition of the unit price on the commission page.',
    ),
    sizeLabel: bi('画芯尺寸', 'Panel size'),
    subjectLabel: bi('题材', 'Subject'),
    hoursLabel: bi('工时', 'Hours'),
    shareLabel: bi('占工时成本', 'Share of labour'),
    totalHours: bi('合计手工时', 'Total hand hours'),
    perHour: bi('工时单价', 'Rate per hour'),
    daysLabel: bi('个手工日', 'maker-days'),
    laborLabel: bi('工时成本', 'Labour'),
    materialLabel: bi('材料与辅料', 'Material and sundries'),
    overheadLabel: bi('打样、质检与损耗', 'Proofing, QC and waste'),
    framingLabel: bi('装裱', 'Framing'),
    unitTie: bi('与定制页单价对齐', 'Against the commission unit price'),
    qcLabel: bi('质检点', 'Quality gate'),
    roleLabel: bi('承接', 'Owner'),
    packLabel: bi('可拆包外派', 'Can be farmed out'),
    seqLabel: bi('须在本坊完成', 'Stays in the studio'),
    heaviestLabel: bi('最耗时的一道', 'The heaviest step'),
    parallelNote: bi(
      '能拆包的那几道决定了交期下限：并行派发，工期才能从连续制作的长度里压出来。',
      'The packable steps set the floor on lead time: run them in parallel and a sequential calendar stops being the constraint.',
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
    toRfq: bi('转成正式询盘单', 'Turn this into an enquiry'),
    toLanded: bi('算一下到手价', 'Work out the landed cost'),
    craftTie: bi('工时构成见工序章节', 'Step-by-step hours live in the craft section'),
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

  services: {
    live: bi('实时数据', 'Live data'),
    demo: bi('演示数据', 'Demo data'),
    degraded: bi('回退到演示', 'Fell back to demo'),
    liveNote: bi(
      '已配置查询服务，节点来自承运商接口。',
      'A live provider is configured; nodes come from the carrier API.',
    ),
    demoNote: bi(
      '未配置密钥，全部走本地演示数据，断网可用。',
      'No key configured, so everything is served from local demo data and works offline.',
    ),
    degradedNote: bi(
      '实时查询失败，已用演示数据补齐，错误见控制台。',
      'The live lookup failed, so demo data filled in; the error is logged to the console.',
    ),
    fallbackHint: bi('替换点：适配层保留离线兜底。', 'Swap point: the adapter keeps an offline fallback.'),
  },

  caze: {
    back: bi('返回实例', 'Back to the work'),
    briefLabel: bi('买家原话', 'The brief as given'),
    specTitle: bi('工艺参数', 'Craft parameters'),
    timelineTitle: bi('交付时间线', 'Delivery timeline'),
    outcomeTitle: bi('交付结果', 'Outcome'),
    processTitle: bi('关键工序', 'Steps that mattered'),
    variationTitle: bi('同一题材的其他排布', 'Other layouts of the same subject'),
    shipmentTitle: bi('对应运单', 'Matching shipment'),
    trackIt: bi('查看完整轨迹', 'Open the full trail'),
    commissionSame: bi('按这个规格询价', 'Enquire to this spec'),
    landedSame: bi('算一下到手价', 'Work out the landed cost'),
    similarTitle: bi('同类定制', 'Similar commissions'),
    priceNote: bi('起始价为演示口径，实际由工坊抢单。', 'The from-price is a demo figure; studios set the real one.'),
  },

  rfq: {
    eyebrow: bi('询价询盘', 'Request a quote'),
    title: bi('把需求说全，报价才快', 'A complete brief prices fast'),
    intro: bi(
      '填完这张表会生成一份可复制的询盘单与参考报价，同时按工序包派给匹配的工坊。表格只存在你这台设备上，不会发往任何服务器。',
      'Submitting builds a copyable enquiry sheet with a reference price and routes process packages to matching studios. The form is stored only on your device — nothing is sent anywhere.',
    ),
    buyerTitle: bi('你是谁', 'Who is asking'),
    contactTitle: bi('联系方式', 'Contact'),
    name: bi('姓名 / 机构', 'Name / organisation'),
    namePlaceholder: bi('用于工坊沟通的称呼', 'What the studio should call you'),
    email: bi('邮箱', 'Email'),
    emailPlaceholder: bi('接收规格单与报价', 'For the spec sheet and quotes'),
    market: bi('销售 / 使用市场', 'Market it lands in'),
    buyerType: bi('身份', 'Buyer type'),
    intentTitle: bi('需求类型', 'Kind of request'),
    specTitle: bi('规格要求', 'Specification'),
    qtyTotal: bi('总数量', 'Total pieces'),
    budget: bi('目标单价（美元）', 'Target unit price (USD)'),
    byDate: bi('希望到货日', 'Needed by'),
    reference: bi('参考素材说明', 'Reference material'),
    referencePlaceholder: bi('例如：1970 年代家族合影一张、品牌标准色号两张、酒店大堂实景照片', 'e.g. a 1970s family photograph, two brand colour standards, a lobby photo'),
    mustTitle: bi('交付必选项', 'Delivery requirements'),
    notes: bi('补充说明', 'Anything else'),
    notesPlaceholder: bi('空间光照、安装方式、验收标准……', 'Light in the room, how it mounts, what counts as passing…'),
    submit: bi('生成询盘单', 'Build the enquiry'),
    reset: bi('清空', 'Clear'),
    idLabel: bi('询盘编号', 'Enquiry no.'),
    refQuote: bi('参考报价', 'Reference quote'),
    refLead: bi('参考工期', 'Reference lead time'),
    routedTo: bi('建议派单工坊', 'Studios it routes to'),
    summaryTitle: bi('询盘摘要（可直接粘贴进邮件）', 'Enquiry summary (paste straight into an email)'),
    copy: bi('复制摘要', 'Copy summary'),
    copied: bi('已复制到剪贴板', 'Copied to the clipboard'),
    copyFailed: bi('浏览器不允许复制，请手动选中文字。', 'The browser blocked copying; please select the text manually.'),
    savedTitle: bi('本机已存的询盘', 'Enquiries saved on this device'),
    savedClear: bi('清空本机记录', 'Clear saved enquiries'),
    noneSaved: bi('这台设备上还没有保存过询盘。', 'No enquiries saved on this device yet.'),
    removeSaved: bi('删除', 'Delete'),
    runFlow: bi('看这一单跑完全流程', 'Run this order through the pipeline'),
    slaTitle: bi('接下来会发生什么', 'What happens next'),
    errorName: bi('请填写姓名或机构名。', 'Please give a name or organisation.'),
    errorEmail: bi('邮箱格式看起来不对。', 'That email address does not look right.'),
    errorQty: bi('数量要在 1 到 2000 件之间。', 'Quantity must be between 1 and 2000 pieces.'),
    errorMarket: bi('请选择落地市场。', 'Choose the destination market.'),
    errorBudget: bi('目标单价要么留空，要么大于 0。', 'Target price stays empty or above zero.'),
    checklistTitle: bi('一份好询盘包含', 'What a good brief contains'),
    checklist: bi('参考图与色彩限制、必须避开的工艺、安装与验收方式、可接受的分批方案。', 'Reference images and colour limits, techniques to avoid, how it mounts and is accepted, whether batches are fine.'),
  },

  landed: {
    eyebrow: bi('到手价测算', 'Landed cost'),
    title: bi('运费只是其中一格', 'Freight is only one line'),
    intro: bi(
      '关税、进口环节税、末端安装和破损拨备都会吃掉毛利。把一件作品的到手成本拆开，再按销售渠道倒推建议零售价。',
      'Duty, import tax, last-mile fitting and a damage provision all take margin. Split the landed cost of one panel, then reverse it into a retail price by channel.',
    ),
    basisTitle: bi('成本来源', 'Cost basis'),
    useSpec: bi('用定制规格单', 'From a commission spec'),
    useManual: bi('手工输入出厂价', 'Enter a workshop price'),
    factoryPrice: bi('出厂单价（美元）', 'Workshop price per piece (USD)'),
    qty: bi('数量', 'Quantity'),
    market: bi('目的国', 'Destination'),
    lane: bi('头程线路', 'Line haul'),
    channel: bi('销售渠道', 'Sales channel'),
    dutyRate: bi('关税率', 'Duty rate'),
    taxRate: bi('进口环节税', 'Import tax'),
    damage: bi('破损拨备', 'Damage provision'),
    lastMile: bi('末端派送与安装（单件）', 'Last mile and fitting (per piece)'),
    paymentFee: bi('收款与汇兑', 'Payment and FX'),
    platformFee: bi('平台服务费', 'Platform fee'),
    resultTitle: bi('到手成本分解', 'Landed cost, line by line'),
    landedUnit: bi('单件到手成本', 'Landed cost per piece'),
    landedTotal: bi('整批到手成本', 'Landed cost, whole batch'),
    retail: bi('建议零售价', 'Suggested retail'),
    grossMargin: bi('毛利率', 'Gross margin'),
    markup: bi('渠道倍率', 'Channel multiple'),
    vsOld: bi('与传统进口批发对比', 'Versus importing wholesale'),
    vsOldNote: bi(
      '从进口商拿货，单件到岸成本必然更高；但渠道抽成特别高的时候，省事不一定更划算——两条都算给你看。',
      'Buying through an importer always costs more per piece on arrival; but when a channel takes a very large commission, convenience is not always the better deal. Both bars are shown.',
    ),
    recutTitle: bi('毛利被谁吃掉', 'Where the margin goes'),
    breakEven: bi('需要卖出的件数', 'Pieces to break even'),
    breakEvenNote: bi('按首单开模与打样投入 1200 美元估算。', 'Assumes 1200 USD of proofing and tooling on the first order.'),
    disclaimer: bi(
      '税率、税则与渠道倍率均为示意口径，实际以海关归类、目的国税法与合同为准。',
      'Rates, tariffs and channel multiples are illustrative. Customs classification, local tax law and the contract govern in reality.',
    ),
    dutyNote: bi('该国税率为示意值。', 'The duty rate shown is illustrative.'),
    plantRisk: bi('植物源材料可能需要熏蒸与检疫证明。', 'Plant-origin material may need fumigation and phytosanitary papers.'),
    lowMargin: bi('毛利偏薄，建议改线路或提价。', 'Margin is thin — change the lane or raise the price.'),
    okMargin: bi('毛利健康。', 'Margin is healthy.'),
  },

  order: {
    eyebrow: bi('订单流水线', 'Order pipeline'),
    title: bi('让一单自己走完', 'Watch one order run itself'),
    intro: bi(
      '从询盘到签收的全链路演示：工坊抢单、分段收款、十二道工序按可并行程度排产、质检不过的那道退回返工、装框后进入六段运单。推进的是页面里的虚拟时钟，工期取报价引擎给出的区间，运输天数取线路表——没有第二个数字来源。',
      'The whole chain from enquiry to signature: studios bid, payment splits by stage, the twelve steps are scheduled by how far they can be parallelised, a failed quality gate returns for rework, and framing hands over to the six-leg rail. The clock is virtual and local; the production calendar comes from the quoting engine and the transit days from the lane table — there is no second source of numbers.',
    ),
    choose: bi('选择一单', 'Pick an order'),
    demoOrder: bi('演示订单', 'Demo order'),
    fileNew: bi('去填新询盘', 'File a new enquiry'),
    orderNo: bi('订单编号（即询盘编号）', 'Order no. (the enquiry number)'),
    of: bi('of', 'of'),
    eta: bi('预计签收', 'expected'),
    stepDay: bi('推进一天', 'Step one day'),
    stepWeek: bi('推进一周', 'Step one week'),
    stepEnd: bi('跳到签收', 'Skip to delivery'),
    play: bi('自动播放', 'Play'),
    pause: bi('暂停', 'Pause'),
    reset: bi('回到第 0 天', 'Back to day 0'),
    ganttTitle: bi('十二道工序排产表', 'Twelve-step schedule'),
    ganttIntro: bi(
      '同色为并行批次：可拆包的工序按工坊数量压缩，浸泡、熏蒸、组合、罩护、装框只能在一家工坊串行，占满自己的那格。',
      'Bars in one band run together: packable steps shrink by the number of studios carrying them, while soaking, fumigating, assembling, coating and framing stay serial at one bench and fill their own span.',
    ),
    crewNote: bi('{n} 家工坊并行承接', 'spread across {n} studios in parallel'),
    parallelLegend: bi('虚线格表示该工序存在返工，进度条会先到 90% 再补齐。', 'A hatched mark means that step failed its gate; its bar stalls near the end before completing.'),
    stPending: bi('未开始', 'Not started'),
    stActive: bi('进行中', 'In progress'),
    stDone: bi('已过质检', 'Passed its gate'),
    stRework: bi('返工', 'Rework'),
    reworkHit: bi('{n} 道工序第一次未过质检，共追加 {d} 天返工工期。', '{n} steps failed their first quality gate, adding {d} days of rework.'),
    bidsTitle: bi('工坊抢单', 'Studio bidding'),
    bidsNote: bi('48 小时内到标，价差来自工时成本与产能占用。', 'Quotes land within 48 hours; the spread comes from labour cost and booked capacity.'),
    studioCol: bi('工坊', 'Studio'),
    bidPrice: bi('单价', 'Per piece'),
    bidLead: bi('工期', 'Lead'),
    bidCapacity: bi('可承接', 'Capacity fit'),
    winnerNote: bi('中标按价格、工期、产能余量与题材匹配度综合评分，最低价不一定中标。', 'The award scores price, lead, free capacity and subject fit — the cheapest bid does not always win.'),
    payTitle: bi('分段收款', 'Staged payment'),
    shareNote: bi('占合同额 {p}%', '{p}% of the contract'),
    paidSoFar: bi('已到账', 'Received so far'),
    loadTitle: bi('工坊占用', 'Studio load'),
    laneNote: bi('头程走{lane}，按线路表占 {d} 天。', 'Line haul on {lane}, {d} days per the lane table.'),
    shipTitle: bi('随进度生长的运单', 'The waybill, growing with the clock'),
    openTrack: bi('在物流页查看完整轨迹', 'Open the full trail in Track'),
    logTitle: bi('事件流', 'Event log'),
    archived: bi('已签收并归档', 'Delivered and filed'),
    archivedNote: bi('订单 {id} 的十二道工序工时、质检记录、湿度曲线与报关文件已归入一物一码档案，同一份规格单可直接翻单。', 'Order {id}: step hours, quality records, the humidity curve and the customs file are archived under the per-piece code, and the same spec sheet can be re-ordered directly.'),
    repeat: bi('按此规格再下一单', 'Order this spec again'),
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
