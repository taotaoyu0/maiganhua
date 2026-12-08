import { bi } from '../i18n/lang'
import type { Bi } from '../i18n/lang'
import { artworks, sizeOptions, subjectOptions } from '../data/artworks'
import {
  customsChecklist,
  findShipment,
  lanes,
  searchShipments,
  shipments,
} from '../data/logistics'
import type { Shipment } from '../data/logistics'
import { craftSteps, heritageTimeline } from '../data/content'
import { channels, tariffFor } from '../data/landed'
import { requirements } from '../data/inquiry'
import { estimateSpec } from './pricing'
import { landedFromSpec, landedCost } from './landed'
import type { LaneKey } from '../data/logistics'
import { countryList } from '../data/logistics'

export type Responder = 'assistant' | 'user'

export interface Reply {
  paragraphs: string[]
  bullets?: { label: Bi; note: Bi }[]
  lines?: Bi[]
  table?: { label: string; value: string }[]
  shipment?: Shipment
  chips?: Bi[]
  intent: string
  confidence: number
}

export interface Turn {
  id: string
  role: Responder
  text?: string
  reply?: Reply
  at: number
}

/* ───────────────────────── language & entity detection ───────────────────────── */

const CJK = /[\u3400-\u9fff\uf900-\ufaff]/

export function detectLang(text: string): 'zh' | 'en' {
  const cjk = (text.match(new RegExp(CJK.source, 'g')) ?? []).length
  const latin = (text.match(/[A-Za-z]/g) ?? []).length
  return cjk > 0 && cjk >= latin * 0.35 ? 'zh' : 'en'
}

const TRACK_RE = /\b((?:SV-\d{4}-[A-Z]{2}-\d{3,4})|(?:SF\d{10,13})|(?:YT\d{8,14})|(?:1Z[0-9A-Z]{10,16})|(?:E[A-Z]\d{9}CN)|\d{10,14})\b/i

export function extractTracking(text: string): string | null {
  const m = text.match(TRACK_RE)
  return m ? m[1].toUpperCase() : null
}

/** "60x90", "600×900mm", "2.4m" → nearest catalogued panel size. */
export function extractSize(text: string): string | null {
  const clean = text.toLowerCase().replace(/（|\(/g, ' ').replace(/）|\)/g, ' ')
  const pair = clean.match(/(\d{2,4})\s*[x×*＊]\s*(\d{2,4})/)
  const areaFrom = (a: number, b: number) => {
    // Accept both millimetre and centimetre notation.
    const scale = Math.max(a, b) > 200 ? 0.001 : 0.01
    return a * scale * (b * scale)
  }
  let best: { key: string; diff: number } | null = null
  if (pair) {
    const area = areaFrom(Number(pair[1]), Number(pair[2]))
    for (const s of sizeOptions) {
      const diff = Math.abs(s.area - area) / s.area
      if (!best || diff < best.diff) best = { key: s.key, diff }
    }
  }
  const named = sizeOptions.find((s) => clean.includes(s.label.replace(/\s/g, '')))
  if (named) return named.key
  const single = clean.match(/(\d{1,2}(?:\.\d)?)\s*(?:m|米)\b/)
  if (!best && single) {
    const metres = Number(single[1])
    const area = metres * metres
    for (const s of sizeOptions) {
      const diff = Math.abs(s.area - area) / s.area
      if (!best || diff < best.diff) best = { key: s.key, diff }
    }
  }
  if (!best) return null
  return best.diff < 0.72 ? best.key : null
}

export function extractCountry(text: string): string | null {
  const lower = text.toLowerCase()
  for (const c of countryList) {
    if (lower.includes(c.code.toLowerCase()) && /\b[A-Z]{2}\b/.test(c.code)) {
      if (new RegExp(`\\b${c.code.toLowerCase()}\\b`).test(lower)) return c.code
    }
    if (lower.includes(c.en.toLowerCase())) return c.code
    if (text.includes(c.zh)) return c.code
  }
  const aliases: [RegExp, string][] = [
    [/迪拜|迪拜|dubai|阿联酋|uae|多哈|qatar|沙特|saudi|中东|middle east|海湾|gulf/i, 'AE'],
    [/英国|london|uk\b|england|伦敦/i, 'GB'],
    [/美国|usa|u\.s|america|纽约|new york|旧金山|san francisco/i, 'US'],
    [/加拿大|canada|温哥华|vancouver/i, 'CA'],
    [/德国|germany|柏林|berlin|科隆|cologne/i, 'DE'],
    [/法国|france|巴黎|paris/i, 'FR'],
    [/日本|japan|东京|tokyo|京都|kyoto/i, 'JP'],
    [/新加坡|singapore/i, 'SG'],
    [/澳洲|australia|悉尼|sydney/i, 'AU'],
  ]
  for (const [re, code] of aliases) if (re.test(text)) return code
  return null
}

export function extractLane(text: string): LaneKey | null {
  const t = text.toLowerCase()
  if (/海运|拼箱|by sea|ocean|sea freight|container/.test(t)) return 'sea_lcl'
  if (/班列|铁路|rail|train/.test(t)) return 'rail'
  if (/快递|dhl|fedex|ups|express/.test(t)) return 'express'
  if (/小包|电商件|parcel|economy/.test(t)) return 'air_parcel'
  if (/专线|艺术品|art lane|climate/.test(t)) return 'art_air'
  return null
}

/** Lets "reprice it as a portrait" actually change the estimate instead of repeating it. */
export function extractSubject(text: string): string | null {
  const lower = text.toLowerCase()
  for (const s of subjectOptions) {
    if (lower.includes(s.label.zh) || lower.includes(s.label.en.toLowerCase())) return s.key
  }
  const aliases: [RegExp, string][] = [
    [/人像|肖像|照片|portrait|photo|face|家人|wedding|婚礼/i, 'portrait'],
    [/山水|风景|山|江|landscape|scenery|river|mountain/i, 'landscape'],
    [/花|鸟|牡丹|鹤|flora|bird|peony|crane|koi|锦鲤/i, 'flora'],
    [/书法|文字|字|calligra|script|文字/i, 'calligraphy'],
    [/建筑|教堂|logo|地标|architecture|building|skyline|cathedral/i, 'architecture'],
    [/宠物|猫|狗|pet|cat|dog/i, 'pet'],
    [/品牌|纹样|brand|motif|pattern/i, 'brand'],
  ]
  for (const [re, key] of aliases) if (re.test(text)) return key
  return null
}

/* ───────────────────────── intent scoring ───────────────────────── */

interface Intent {
  key: string
  patterns: RegExp[]
  weight: number
  answer: (ctx: Ctx) => Reply
}

interface Ctx {
  text: string
  lang: 'zh' | 'en'
  tracking: string | null
  sizeKey: string | null
  country: string | null
  lane: LaneKey | null
  subject: string | null
}

const hit = (patterns: RegExp[], text: string) =>
  patterns.reduce((n, re) => (re.test(text) ? n + 1 : n), 0)

/* ───────────────────────── answers ───────────────────────── */

const aGreeting = (ctx: Ctx): Reply => ({
  intent: 'greeting',
  confidence: 0.6,
  paragraphs: [
    ctx.lang === 'zh'
      ? '你好，我是麦麦 —— 这个平台的定制与跨境物流顾问。我可以直接回答：一幅画大概多少钱、要多久能做、走哪条线路、清关要哪些文件、麦秆画怎么保养。'
      : 'Hi, I\'m Maimai — the commissioning and cross-border logistics concierge here. I can answer: roughly what a panel costs, how long it takes, which lane to ship, what customs paperwork needs, and how to care for straw.',
    ctx.lang === 'zh' ? '用中文或英文提问都可以，我会用你使用的语言回答。' : 'Ask in Chinese or English and I\'ll reply in the same language.',
  ],
  chips: [
    bi('60×90cm 一幅多少钱？', 'What does a 60×90 cm panel cost?'),
    bi('定制要多久能做好', 'How long does a commission take'),
    bi('麦秆画海运会不会发霉', 'Will sea freight mould the straw'),
    bi('查一下我的运单', 'Track my shipment'),
  ],
})

const aPrice = (ctx: Ctx): Reply => {
  const size = sizeOptions.find((s) => s.key === ctx.sizeKey) ?? sizeOptions[1]
  const subjectKey = ctx.subject ?? 'flora'
  const subject = subjectOptions.find((s) => s.key === subjectKey) ?? subjectOptions[1]
  const dest = ctx.country ?? 'US'
  const service: LaneKey = ctx.lane ?? 'art_air'
  const spec = estimateSpec({
    subject: subjectKey,
    size: size.key,
    tone: subjectKey === 'portrait' ? 'warm' : 'natural',
    framing: 'wood',
    qty: 1,
    dest,
    service,
    rush: false,
    insurance: false,
  })
  const zh = ctx.lang === 'zh'
  return {
    intent: 'price',
    confidence: 0.88,
    paragraphs: [
      zh
        ? `按 ${size.label}、${subject.label.zh}、${subjectKey === 'portrait' ? '复古褐调' : '原色染色'}、实木框、${countryName(dest, true)}、${laneName(service, true)}估算：`
        : `Estimated for ${size.label}, ${subject.label.en}, ${subjectKey === 'portrait' ? 'antique sepia' : 'natural dye'}, wood frame, to ${countryName(dest, false)}, on ${laneName(service, false)}:`,
      zh
        ? `题材系数 ${subject.multiplier}×：麦秆画的价格主体是工时而非材料。人像比山水贵约 ${Math.round((subject.multiplier - 1) * 100)}%，因为面部明暗全靠烫烙逐层过渡，无法靠机器摊薄。`
        : `Subject factor ${subject.multiplier}×: price here is labour, not material. A portrait runs about ${Math.round((subject.multiplier - 1) * 100)}% above a landscape because facial tone is built up entirely through pyrography passes.`,
    ],
    table: [
      { label: zh ? '作品制作（单件）' : 'Artwork (per piece)', value: `$${spec.unitArtwork.toLocaleString()}` },
      { label: zh ? '国际运费' : 'International freight', value: `$${Math.round(spec.freight).toLocaleString()}` },
      { label: zh ? '包装与报关' : 'Crating & customs', value: `$${spec.crating.toLocaleString()}` },
      { label: zh ? '预估合计' : 'Estimated total', value: `$${spec.total.toLocaleString()}` },
      { label: zh ? '预估工期' : 'Estimated lead time', value: `${spec.leadDays[0]}–${spec.leadDays[1]} ${zh ? '个工作日' : 'working days'}` },
    ],
    bullets: [
      {
        label: bi('批量折扣', 'Volume discount'),
        note: bi('10 件起 −6%，30 件 −10%，60 件 −14%，120 件 −18%', '−6% from 10 pcs, −10% at 30, −14% at 60, −18% at 120'),
      },
      {
        label: bi('报价性质', 'About this number'),
        note: bi('演示口径，提交规格单后由工坊抢单定价', 'Prototype arithmetic; final price comes from studio bidding'),
      },
    ],
    chips: [
      bi('换成海运会便宜多少', 'How much cheaper by sea'),
      bi('无框软包能省多少', 'How much saves a frameless pack'),
      bi('定制要多久能做好', 'How long does a commission take'),
    ],
  }
}

const aLead = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  return {
    intent: 'lead_time',
    confidence: 0.85,
    paragraphs: [
      zh
        ? '工期由三段组成：设计确认、手工制作、物流时效。最常见的小件（300×400mm 山水）约 9–14 个工作日完成制作；600×900mm 人像需要 18–23 天。'
        : 'Lead time is three parts: proof confirmation, hand production, transit. A typical small panel (300×400 mm landscape) takes about 9–14 working days to make; a 600×900 mm portrait needs 18–23.',
      zh
        ? '加急选项压缩 30% 制作工期，代价是由两位手工者分做同一幅的色块衔接，接缝在侧光下偶尔可见——大幅面不建议加急。'
        : 'Rush trims 30% of production by splitting colour blocks between two makers; the join can occasionally show under raking light, so it\'s not recommended on large panels.',
    ],
    lines: [
      bi('设计确认：24–48 小时内收到 AI 出稿 + 人工复勾的确认稿', 'Proofing: AI draft plus hand refinement inside 24–48 hours'),
      bi('手工制作：9–44 个工作日，取决于尺寸与题材', 'Production: 9–44 working days by size and subject'),
      bi('物流：快递 3–7 天 / 空运专线 6–11 天 / 班列 19–28 天 / 海运 32–52 天', 'Transit: express 3–7 / art air 6–11 / rail 19–28 / sea 32–52 days'),
    ],
    chips: [
      bi('人像题材要多久', 'How long for a portrait'),
      bi('查一下我的运单', 'Track my shipment'),
    ],
  }
}

const aTracking = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  const exact = ctx.tracking ? findShipment(ctx.tracking) : undefined
  if (exact) {
    return {
      intent: 'tracking',
      confidence: 0.97,
      shipment: exact,
      paragraphs: [
        zh
          ? `找到运单 ${exact.no}，当前处于「${stageZh(exact.stage)}」，预计 ${exact.eta} 送达 ${exact.destCity}。`
          : `Shipment ${exact.no} found — currently at ${exact.stage.replace(/^\w/, (c) => c.toUpperCase())} with ETA ${exact.eta} to ${exact.destCity}.`,
      ],
      chips: [
        bi('为什么会卡在这一步', 'Why is it held here'),
        bi('清关需要哪些文件', 'What customs paperwork is needed'),
        bi('箱内湿度正常吗', 'Is in-box humidity normal'),
      ],
    }
  }
  const fuzzy = ctx.tracking ? searchShipments(ctx.tracking, 3) : []
  if (fuzzy.length) {
    return {
      intent: 'tracking_partial',
      confidence: 0.7,
      shipment: fuzzy[0],
      paragraphs: [
        zh
          ? `没有精确匹配 ${ctx.tracking}，以下是最接近的运单：`
          : `No exact match for ${ctx.tracking}; closest shipment:`,
      ],
      lines: fuzzy.map((s) => bi(`${s.no} · ${s.destCity} · ${s.status}`, `${s.no} · ${s.destCity} · ${s.status}`)),
    }
  }
  return {
    intent: 'tracking_none',
    confidence: 0.55,
    paragraphs: [
      zh
        ? '我需要一个运单号才能定位包裹。格式通常是 SV-月份-国家码-序号（如 SV-2408-DE-0347），也可能是顺丰 SF 开头或 UPS 的 1Z 开头。'
        : 'I need a tracking number to locate a parcel. Formats here look like SV-MM-CC-SEQ (e.g. SV-2408-DE-0347), or SF-prefixed, or a UPS 1Z number.',
      zh ? '你也可以在「物流查询」页直接粘贴多个单号一次查询。' : 'You can also paste several numbers at once on the Track page.',
    ],
    lines: shipments.slice(0, 4).map((s) => bi(`${s.no}（${s.destCity} · ${s.status}）`, `${s.no} (${s.destCity} · ${s.status})`)),
  }
}

const aCustoms = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  const dest = ctx.country
  return {
    intent: 'customs',
    confidence: 0.9,
    paragraphs: [
      zh
        ? '麦秆画属于植物源材料制品，海关最关心两件事：是否经过熏蒸处理、申报价值是否与交易一致。平台会随单提供下列文件。'
        : 'Straw is plant-origin material, so customs cares about two things: whether it was fumigated, and whether the declared value matches the transaction. The platform supplies the following.',
      dest
        ? zh
          ? `寄往${countryName(dest, true)}的注意点：欧盟与英国要求材质成分表，美国走 DDP 时关税由平台代垫并在订单中列明。`
          : `For ${countryName(dest, false)}: the EU and UK require a material composition sheet; on US DDP orders duty is advanced by the platform and itemised on the invoice.`
        : zh
          ? '不同目的国要求不同，告诉我目的地我可以给出更具体的清单。'
          : 'Requirements vary by destination — tell me the country for a precise list.',
    ],
    bullets: customsChecklist.map((c) => ({ label: c.item, note: c.note })),
    lines: [
      bi(
        '归类口径：4602.19（编结材料制品）或 9701.10（手绘原作），税率差异明显，以目的国海关实际归类为准',
        'Classification: 4602.19 (plaited materials) vs 9701.10 (original hand painting) — materially different duty; destination customs decides',
      ),
    ],
    chips: [
      bi('寄到德国要多交税吗', 'Do I pay more duty into Germany'),
      bi('DAP 和 DDP 有什么区别', 'DAP vs DDP explained'),
    ],
  }
}

const aCare = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  return {
    intent: 'care',
    confidence: 0.92,
    paragraphs: [
      zh
        ? '麦秆画最大的敌人不是灰尘，而是湿度剧烈变化。麦秆是中空的纤维管，反复吸湿—干燥会让贴块接缝处翘起、染色层出现细裂纹。'
        : 'The enemy of straw is not dust but humidity swing. Straw is a hollow fibre tube; repeated absorption and drying lifts the collage seams and crazes the dye layer.',
      zh
        ? '恒湿展示柜能把风险降到最低，但如果预算有限，一条规则就够：不要挂在外墙、壁炉上方、空调出风口正对的位置。'
        : 'A climate case removes most of the risk, but on a tight budget one rule suffices: keep it off external walls, away from above a fireplace, and out of direct AC airflow.',
    ],
    bullets: [
      { label: bi('理想湿度', 'Ideal humidity'), note: bi('RH 45%–55%，变化速率 <10%/天', 'RH 45–55%, changing under 10%/day') },
      { label: bi('清洁', 'Cleaning'), note: bi('软毛刷顺纹理扫，勿用湿布或清洁剂', 'Soft brush along the grain; no damp cloth or cleaner') },
      { label: bi('光照', 'Light'), note: bi('避开直射阳光，染色件 3 年起会有轻微褪色', 'Avoid direct sun; dyed pieces fade slightly after ~3 years') },
      { label: bi('开裂处理', 'If it lifts'), note: bi('联系工坊寄回修补，不要自行用胶水', 'Return to the studio; never self-glue') },
    ],
    chips: [
      bi('海运途中湿度怎么控制', 'How is humidity held at sea'),
      bi('哪些线路是恒湿舱', 'Which lanes are climate-controlled'),
    ],
  }
}

const aProcess = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  return {
    intent: 'process',
    confidence: 0.87,
    paragraphs: [
      zh
        ? `麦秆画要经过 ${craftSteps.length} 道主要工序，全部手工完成。核心在于把中空的麦秆剖开、刮到半透明，再熨平成可以剪切的薄片。`
        : `Straw painting runs through ${craftSteps.length} main stages, all by hand. The craft lies in splitting the hollow stalk, scraping it translucent, then ironing it into cuttable sheet.`,
      zh
        ? '刮青是最难替代的一步：刮薄了透不出光泽，刮厚了颜色发闷，这一步的差别就是同一幅画两个价的原因。'
        : 'Scraping is the step no machine has replaced: too thin and the sheen goes flat, too thick and the colour dulls. That single judgement is why identical designs carry different prices.',
    ],
    lines: craftSteps.map((s) => bi(`${s.n}. ${s.name.zh} —— ${s.note.zh}`, `${s.n}. ${s.name.en} — ${s.note.en}`)),
    chips: [
      bi('哪一步最花时间', 'Which step takes longest'),
      bi('染色会褪色吗', 'Do the dyes fade'),
    ],
  }
}

const aFeasible = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  const wantsPhoto = /照片|人像|肖像|脸|photo|portrait|face|people/i.test(ctx.text)
  return {
    intent: 'feasibility',
    confidence: 0.83,
    paragraphs: [
      wantsPhoto
        ? zh
          ? '可以做，人像恰恰是麦秆画最有说服力的题材之一：麦秆天然的米黄到焦褐色阶，正好覆盖一张老照片的灰度范围。'
          : 'Yes — portraiture is one of straw\'s most convincing subjects: straw\'s natural cream-to-burnt range covers the greyscale of an old photograph almost exactly.'
        : zh
          ? '绝大多数平面题材都能做：山水、花鸟、建筑、书法、品牌纹样、宠物与人像。做不了的主要是三种情况，下面列出了。'
          : 'Most flat subjects are workable: landscape, flora and birds, architecture, calligraphy, brand motifs, pets and portraits. Three cases genuinely don\'t work, listed below.',
    ],
    bullets: [
      {
        label: bi('可以做', 'Works'),
        note: bi('照片转限制色域的贴块图、纯色块 logo、线性书法、几何纹样', 'Photos → gamut-clamped application maps, flat logos, linear calligraphy, geometric patterns'),
      },
      {
        label: bi('有条件做', 'Works with changes'),
        note: bi('极细渐变、大面积高饱和色、多幅完全一致的复制', 'Very fine gradients, large high-saturation fields, byte-identical repeats'),
      },
      {
        label: bi('不建议做', 'Not advised'),
        note: bi('户外暴露场景、长期 >65% RH 的卫浴泳池空间、需要水洗的表面', 'Outdoor exposure, rooms held above 65% RH, surfaces needing washing'),
      },
    ],
    chips: [
      bi('我有一张老照片，怎么开始', 'I have an old photo, how do I start'),
      bi('能做 2.4 米的大作吗', 'Can you do a 2.4 m piece'),
    ],
  }
}

const aShippingOptions = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  const dest = ctx.country ?? 'DE'
  return {
    intent: 'shipping_options',
    confidence: 0.86,
    paragraphs: [
      zh
        ? `给${countryName(dest, true)}寄麦秆画，选线路的第一原则不是快，而是这条线能否保持湿度稳定。以下是当前可选线路：`
        : `For ${countryName(dest, false)}, the first rule of lane choice is humidity stability, not speed. Available lanes:`,
      zh
        ? '经验判断：600×900mm 以内走空运专线；超过 1 米见方优先考虑海运恒温柜或班列；伴手礼类小件走电商小包最省。'
        : 'Rule of thumb: up to 600×900 mm take the art air lane; over 1 m square, prefer a climate sea container or rail; gift-sized batches are cheapest as air parcels.',
    ],
    bullets: lanes.map((l) => ({
      label: l.name,
      note: bi(`${l.dayRange[0]}–${l.dayRange[1]} 天 · $${l.ratePerKg}/kg · ${l.humidityControlled ? '恒湿' : '非恒湿'}`, `${l.dayRange[0]}–${l.dayRange[1]} days · $${l.ratePerKg}/kg · ${l.humidityControlled ? 'climate' : 'ambient'}`),
    })),
    chips: [
      bi('海运需要木架吗', 'Does sea freight need a crate'),
      bi('帮我算一下运费', 'Estimate my freight'),
    ],
  }
}

const aFreightCalc = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  const lane = ctx.lane ?? 'art_air'
  const dest = ctx.country ?? 'US'
  const size = sizeOptions.find((s) => s.key === ctx.sizeKey) ?? sizeOptions[1]
  const spec = estimateSpec({
    subject: 'landscape',
    size: size.key,
    tone: 'natural',
    framing: 'wood',
    qty: 1,
    dest,
    service: lane,
    rush: false,
    insurance: false,
  })
  return {
    intent: 'freight_calc',
    confidence: 0.84,
    paragraphs: [
      zh
        ? `按${size.label}实木框、${countryName(dest, true)}、${laneName(lane, true)}估算：`
        : `Estimated for ${size.label} framed, to ${countryName(dest, false)}, on ${laneName(lane, false)}:`,
      zh
        ? '注意计费重量：麦秆画体积大、实重轻，几乎所有线路都按体积重计费，所以"无框软包 + 当地装框"经常能省掉一半运费。'
        : 'Watch chargeable weight: straw panels are bulky and light, so nearly every lane bills volumetric weight. Frameless soft pack with local framing often halves freight.',
    ],
    table: [
      { label: zh ? '计费重量' : 'Chargeable weight', value: `${spec.chargeableKg} kg` },
      { label: zh ? '运费合计' : 'Freight total', value: `$${Math.round(spec.freight).toLocaleString()}` },
      { label: zh ? '包装与报关' : 'Crating & customs', value: `$${spec.crating.toLocaleString()}` },
      { label: zh ? '时效' : 'Transit', value: `${lanes.find((l) => l.key === lane)?.dayRange.join('–')} ${zh ? '天' : 'days'}` },
    ],
    chips: [
      bi('换海运试试', 'Try the sea lane'),
      bi('无框能省多少', 'How much saves a frameless pack'),
    ],
  }
}

const aDamage = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  return {
    intent: 'damage',
    confidence: 0.88,
    paragraphs: [
      zh
        ? '先说结论：签收时的破损由平台承担，不需要你和承运商扯皮。麦秆画属于易损件，这一步是整个跨境链条里最容易出事的地方。'
        : 'Short answer: damage at delivery is the platform\'s problem, not a negotiation you run with the carrier. Straw is fragile, and this leg fails most often.',
      zh
        ? '需要你在收货时做两件事：开箱录一段不间断视频；如果外箱有明显挤压，先拒收再拍照。有这两项，理赔一般在 5 个工作日内完成。'
        : 'Two things are asked of you at delivery: one uninterrupted unboxing video, and if the carton is visibly crushed, refuse it and photograph first. With both, claims usually close within 5 working days.',
    ],
    bullets: [
      { label: bi('未投保', 'Uninsured'), note: bi('平台按申报价值上限赔付一次修复或重制', 'Platform funds one repair or remake up to declared value') },
      { label: bi('已投保', 'Insured (3%)'), note: bi('按申报价值全额赔付，含重新制作与重寄运费', 'Full declared value, including remake and re-ship freight') },
      { label: bi('湿度超差', 'Humidity breach'), note: bi('调湿记录仪数据即证据，无需开箱鉴定', 'The logger trace is itself the evidence; no teardown needed') },
    ],
    chips: [
      bi('我的运单现在什么状态', 'Status of my shipment'),
      bi('怎么避免潮湿损伤', 'How to avoid moisture damage'),
    ],
  }
}

const aWholesale = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  return {
    intent: 'wholesale',
    confidence: 0.8,
    paragraphs: [
      zh
        ? '批量是这个平台真正能压低单价的地方。工序解耦之后，同一份规格单可以同时派给多个工坊，10 件起就有阶梯折扣。'
        : 'Volume is where unit price actually moves. With process steps decoupled, one spec sheet fans out to several studios at once, and tiered discounts start at 10 pieces.',
      zh
        ? '给渠道商的做法是"模板 + 差异"：骨架固定保证品牌识别，纹理方向交给手工者自选，这样一批 60 件不会完全一样，但看起来是同一个系列。'
        : 'For retail channels we use a template with variance: a fixed armature for brand recognition, texture direction left to each maker, so a batch of 60 reads as one collection without being identical.',
    ],
    bullets: [
      { label: bi('10 件', '10 pieces'), note: bi('−6% 单价，统一规格单', '−6% unit, one shared spec sheet') },
      { label: bi('30 件', '30 pieces'), note: bi('−10%，含一次免费打样确认', '−10%, includes one free proof') },
      { label: bi('60 件以上', '60+ pieces'), note: bi('−14% 起，可谈独家题材与署名版次', '−14% up, exclusive subject and edition signing negotiable') },
    ],
    chips: [
      bi('可以做 OEM 吗', 'Can you do OEM'),
      bi('能来图定制包装吗', 'Custom packaging from my artwork'),
    ],
  }
}

const aHeritage = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  return {
    intent: 'heritage',
    confidence: 0.85,
    paragraphs: [
      zh
        ? '麦秆贴画通常被追溯到隋唐，约一千四百余年，明清时期作为地方贡品进入宫廷，"麦秆剪贴"已列入国家级非物质文化遗产名录。'
        : 'Straw cut-and-paste is usually traced to the Sui–Tang period, some fourteen centuries, entering the court as Ming–Qing tribute; "straw cut-and-paste" is inscribed on China\'s national intangible heritage list.',
      zh
        ? '值得出海的原因很实在：它不像瓷器那样有成熟的国际认知，也就没有既定的价格天花板；同时它足够轻，跨境运费在货值里的占比可控。'
        : 'Its export case is pragmatic: unlike porcelain it carries no settled international price ceiling, and it is light enough that freight stays a manageable share of value.',
    ],
    lines: heritageTimeline.map((n) => bi(`${n.era.zh} · ${n.title.zh}`, `${n.era.en} · ${n.title.en}`)),
    chips: [
      bi('主要产地在哪里', 'Where is it made'),
      bi('为什么比机器制品贵', 'Why it costs more than machine goods'),
    ],
  }
}

const aOrigin = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  return {
    intent: 'origin',
    confidence: 0.78,
    paragraphs: [
      zh
        ? '平台目前接入四个产地的工坊，各自擅长不同：'
        : 'The platform currently routes to studio belts in four origins, each with a different strength:',
    ],
    bullets: [
      { label: bi('陕西华县', 'Hua County, Shaanxi'), note: bi('人物与肖像见长，烫烙层次最细', 'Figures and portraits; the finest pyrography tonality') },
      { label: bi('河南三门峡 / 商丘', 'Sanmenxia / Shangqiu, Henan'), note: bi('大幅面与批量稳定，供应链最成熟', 'Large panels and consistent volume; the most mature supply chain') },
      { label: bi('四川广元', 'Guangyuan, Sichuan'), note: bi('合作社并行生产，成套小品最快', 'Cooperative parallel work; fastest on matched sets') },
      { label: bi('黑龙江北大荒', 'Beidahuang, Heilongjiang'), note: bi('霜后麦秆原料最好，适合山水', 'Best post-frost stalk stock; suits landscape') },
    ],
    chips: [bi('帮我推荐一位手工者', 'Recommend a maker'), bi('能参观工坊吗', 'Can I visit a studio')],
  }
}

const aRecommend = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  const picks = artworks.slice(0, 4)
  return {
    intent: 'recommend',
    confidence: 0.76,
    paragraphs: [
      zh
        ? '给你看几个已经交付的定制，覆盖不同预算与场景：'
        : 'Here are delivered commissions across different budgets and settings:',
    ],
    lines: picks.map((a) =>
      bi(
        `${a.title.zh}（${a.client.zh}，${a.size}，${a.leadDays} 天，$${a.priceFrom.toLocaleString()} 起）`,
        `${a.title.en} (${a.client.en}, ${a.size}, ${a.leadDays} days, from $${a.priceFrom.toLocaleString()})`,
      ),
    ),
    chips: [
      bi('酒店大堂适合哪种', 'What suits a hotel lobby'),
      bi('企业伴手礼推荐', 'Recommend a corporate gift'),
    ],
  }
}

const aHuman = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  return {
    intent: 'human',
    confidence: 0.9,
    paragraphs: [
      zh
        ? '我是本地规则引擎的演示客服，不能真正转接人工。生产环境里这一步会把对话摘要连同你的运单号/规格单一起派给对应工坊的跟单员，中英双语各一名。'
        : 'I\'m a local rule-engine demo and can\'t truly hand off. In production this step passes the conversation summary plus your tracking or spec ID to the studio\'s order follower, one per language.',
    ],
    lines: [
      bi('跟单响应：工作日 09:00–19:00（UTC+8），4 小时内首次回复', 'Order desk: 09:00–19:00 UTC+8 weekdays, first reply within 4 hours'),
      bi('邮件：concierge@strawvoyage.example（演示地址）', 'Email: concierge@strawvoyage.example (demo address)'),
    ],
  }
}

const aFallback = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  return {
    intent: 'fallback',
    confidence: 0.3,
    paragraphs: [
      zh
        ? '这个问题我没有对应的资料，不敢乱答。我目前能比较有把握回答的是：价格与工期、题材可行性、物流线路与运单查询、到手成本与毛利、清关文件、保养方法、非遗背景、批量采购、怎么发询盘。'
        : 'I don\'t have reliable material on that, so I won\'t guess. What I can answer with some confidence: price and lead time, subject feasibility, lanes and tracking, landed cost and margin, customs paperwork, care, heritage background, bulk sourcing, and how to file an enquiry.',
    ],
    chips: [
      bi('60×90cm 多少钱', 'Price a 60×90 cm panel'),
      bi('查运单', 'Track a shipment'),
      bi('清关要什么文件', 'Customs paperwork'),
      bi('怎么保养', 'How to care for it'),
    ],
  }
}

/* ───────────────────────── helpers ───────────────────────── */

function countryName(code: string, zh: boolean): string {
  const c = countryList.find((x) => x.code === code)
  return c ? (zh ? c.zh : c.en) : code
}

function laneName(lane: LaneKey, zh: boolean): string {
  const l = lanes.find((x) => x.key === lane)
  return l ? (zh ? l.name.zh : l.name.en) : lane
}

function stageZh(stage: string): string {
  const map: Record<string, string> = {
    picked: '已揽收',
    export: '出口清关',
    linehaul: '干线运输',
    importc: '进口清关',
    lastmile: '末端派送',
    delivered: '已签收',
  }
  return map[stage] ?? stage
}

const aLanded = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  const spec = {
    subject: ctx.subject ?? 'landscape',
    size: ctx.sizeKey ?? 'm',
    tone: 'natural',
    framing: 'wood',
    qty: 1,
    dest: ctx.country ?? 'DE',
    service: ctx.lane ?? ('art_air' as LaneKey),
    rush: false,
    insurance: false,
  }
  const r = landedCost(landedFromSpec(spec))
  const tariff = tariffFor(spec.dest)
  const sizeLabel = sizeOptions.find((s) => s.key === spec.size)?.label ?? spec.size
  return {
    intent: 'landed_cost',
    confidence: 0.8,
    paragraphs: [
      zh
        ? `按 ${sizeLabel} 寄到${countryName(spec.dest, true)}算，运费只是到手成本里的一格：单件到手约 ${Math.round(r.landedUnit).toLocaleString()} 美元。`
        : `For ${sizeLabel} into ${countryName(spec.dest, false)}, freight is one line of many: roughly USD ${Math.round(r.landedUnit).toLocaleString()} landed per piece.`,
      zh
        ? `其中进口关税 ${Math.round(r.duty).toLocaleString()} 美元（${(tariff.duty * 100).toFixed(1)}%），进口环节税 ${Math.round(r.vat).toLocaleString()} 美元（${(tariff.vat * 100).toFixed(1)}%），另含末端安装、破损拨备与收款汇兑。`
        : `That includes ${Math.round(r.duty).toLocaleString()} USD duty (${(tariff.duty * 100).toFixed(1)}%) and ${Math.round(r.vat).toLocaleString()} USD import tax (${(tariff.vat * 100).toFixed(1)}%), plus fitting, a breakage provision and payment/FX.`,
      zh
        ? `按${(channels.find((c) => c.key === r.channelKey)?.label.zh ?? '')}销售，建议零售约 ${Math.round(r.retail).toLocaleString()} 美元，毛利约 ${(r.margin * 100).toFixed(0)}%。同一件画从进口批发商拿货要 ${Math.round(r.oldUnit).toLocaleString()} 美元。`
        : `Selling through ${(channels.find((c) => c.key === r.channelKey)?.label.en ?? 'your own storefront')} suggests about ${Math.round(r.retail).toLocaleString()} USD retail at roughly ${(r.margin * 100).toFixed(0)}% gross. The same panel through an import wholesaler costs ${Math.round(r.oldUnit).toLocaleString()} USD.`,
    ],
    table: [
      { label: zh ? '出厂价' : 'Workshop price', value: `$${Math.round(estimateSpec(spec).unitArtwork).toLocaleString()}` },
      { label: zh ? '头程运费' : 'Line haul', value: `$${Math.round(landedFromSpec(spec).freightUnit ?? 0).toLocaleString()}` },
      { label: zh ? '关税 + 进口税' : 'Duty + import tax', value: `$${Math.round(r.duty + r.vat).toLocaleString()}` },
      { label: zh ? '单件到手' : 'Landed per piece', value: `$${Math.round(r.landedUnit).toLocaleString()}` },
      { label: zh ? '建议零售' : 'Suggested retail', value: `$${Math.round(r.retail).toLocaleString()}` },
      { label: zh ? '毛利率' : 'Gross margin', value: `${(r.margin * 100).toFixed(0)}%` },
    ],
    lines: [
      bi(
        '税率为示意口径，实际归类以目的国海关为准。',
        'Rates are illustrative; the binding classification is the destination customs office\'s call.',
      ),
      ...(tariff.plantDocs
        ? [bi('该市场通常要求熏蒸与植物检疫证明。', 'This market usually expects fumigation and phytosanitary papers.')]
        : []),
    ],
    chips: [
      bi('换成海运算一下', 'Recount it by sea'),
      bi('走画廊渠道呢', 'What if a gallery sells it'),
      bi('寄到美国多少钱', 'What lands in the United States'),
    ],
  }
}

const aEnquiry = (ctx: Ctx): Reply => {
  const zh = ctx.lang === 'zh'
  return {
    intent: 'enquiry',
    confidence: 0.84,
    paragraphs: [
      zh
        ? '要一份正式报价，走「询价」页：填完会生成一份带编号的询盘单与参考报价，并按工序包派给匹配的工坊。它只保存在你自己的浏览器里，不会发往任何服务器。'
        : 'For a formal quote use the Request-a-quote page: it builds a numbered enquiry sheet with a reference price and routes process packages to matching studios. It is stored only in your own browser and sent nowhere.',
      zh
        ? '一份能快速出价的询盘通常包含：参考素材与色彩限制、必须避开的工艺、安装与验收方式、可接受的分批方案。'
        : 'A brief that prices quickly states: references and colour limits, techniques to avoid, how it mounts and is accepted, and whether split deliveries are fine.',
    ],
    lines: requirements.slice(0, 4).map((r) =>
      bi(`${r.label.zh}：${r.note.zh}${r.addUsd ? `（约 +${r.addUsd} 美元）` : ''}`, `${r.label.en}: ${r.note.en}${r.addUsd ? ` (about +${r.addUsd} USD)` : ''}`),
    ),
    chips: [
      bi('60×90 报价多少', 'Price a 60×90 panel'),
      bi('批量代工怎么谈', 'How bulk production works'),
      bi('算一下到手价', 'Work out the landed cost'),
    ],
  }
}

/* ───────────────────────── registry ───────────────────────── */

/**
 * One RegExp per *concept*, so a sentence carrying two signals scores twice.
 * Collapsing synonyms into a single alternation would make `hit` return 1 for
 * "碎了一角，怎么理赔" and let a bare word like "包裹" outrank it.
 */
const intents: Intent[] = [
  {
    key: 'landed_cost',
    weight: 6,
    patterns: [
      /到手/, /落地价/, /落地成本/, /完税/, /进口成本/, /毛利/, /利润率/, /加价/, /建议零售/, /渠道/,
      /landed\s*cost/i, /\bmargins?\b/i, /retail\s*price/i, /how\s+much\s+to\s+land/i, /after\s+duty/i, /selling\s+price/i,
    ],
    answer: aLanded,
  },
  {
    key: 'enquiry',
    weight: 6,
    patterns: [
      /询盘/, /询价/, /报价单/, /规格单/, /发询盘/, /正式报价/, /填表/,
      /inquir/i, /enquir/i, /\bRFQ\b/i, /request\s+a\s*quote/i, /quote\s*sheet/i, /spec\s*sheet/i,
    ],
    answer: aEnquiry,
  },
  {
    key: 'tracking',
    weight: 6,
    patterns: [
      /运单/, /单号/, /到哪/, /什么状态/, /签收/, /查询/, /包裹/, /货运/,
      /track/i, /where is my/i, /shipment status/i, /has it arrived/i, /delivered/i,
    ],
    answer: aTracking,
  },
  {
    key: 'freight_calc',
    weight: 5,
    patterns: [
      /运费/, /运价/, /资费/, /算一下/, /估算/,
      /freight\s*(cost|estimate|rate)/i, /shipping\s*cost/i, /cost\s+to\s+ship/i, /how\s+much.*ship/i,
    ],
    answer: aFreightCalc,
  },
  {
    key: 'shipping_options',
    weight: 4,
    patterns: [
      /海运/, /空运/, /班列/, /铁路/, /快递/, /小包/, /运输方式/, /哪条线路/, /走什么/, /物流方案/,
      /by\s+sea/i, /by\s+air/i, /by\s+rail/i, /shipping\s*(method|option|mode)/i, /which\s+lane/i, /what\s+route/i,
    ],
    answer: aShippingOptions,
  },
  {
    key: 'customs',
    weight: 5,
    patterns: [
      /清关/, /关税/, /税率/, /报关/, /单证/, /文件/, /检疫/, /熏蒸/, /海关/, /归类/,
      /customs/i, /\bdut(y|ies)\b/i, /tariff/i, /\b(VAT|GST)\b/i, /paperwork/i, /declaration/i, /phytosanitary/i, /fumig/i,
    ],
    answer: aCustoms,
  },
  {
    key: 'damage',
    weight: 5,
    patterns: [
      /破损/, /损坏/, /碎了/, /摔坏/, /压坏/, /退货/, /退款/, /理赔/, /索赔/, /保险/,
      /damag/i, /broken/i, /crushed/i, /refund/i, /return/i, /claim/i, /insurance/i,
    ],
    answer: aDamage,
  },
  {
    key: 'care',
    weight: 5,
    patterns: [
      /保养/, /维护/, /湿度/, /潮湿/, /发霉/, /霉/, /褪色/, /清洁/, /擦/, /开裂/, /翘起/, /变形/, /暖气/, /空调/, /阳光/, /直射/, /挂哪/,
      /\bcare\b/i, /humidity/i, /moisture/i, /fade/i, /clean/i, /crack/i, /warp/i, /mou(ld|l)d/i, /radiator/i, /direct\s+sun/i, /where.*hang/i, /maintain/i,
    ],
    answer: aCare,
  },
  {
    key: 'price',
    weight: 4,
    patterns: [
      /多少钱/, /价格/, /报价/, /费用/, /贵不贵/, /预算/, /怎么收费/, /多少钱一件/,
      /how\s+much/i, /\bprice\b/i, /\bcost\b/i, /quote/i, /budget/i, /expensive/i,
    ],
    answer: aPrice,
  },
  {
    key: 'lead_time',
    weight: 4,
    patterns: [
      /多久/, /工期/, /交期/, /几天/, /什么时候/, /多长时间/, /赶/,
      /lead\s+time/i, /how\s+long/i, /turnaround/i, /when.*ready/i, /delivery\s+time/i,
    ],
    answer: aLead,
  },
  {
    key: 'feasibility',
    weight: 4,
    patterns: [
      /能不能/, /可以做/, /可不可以/, /可以画/, /能画/, /支持/, /做得了/, /画得了/,
      /feasible/i, /can\s+you/i, /is\s+it\s+possible/i, /do\s+you\s+make/i, /from\s+my\s+(photo|picture)/i,
    ],
    answer: aFeasible,
  },
  {
    key: 'process',
    weight: 3,
    patterns: [
      /怎么做/, /工艺/, /工序/, /流程/, /材料/, /如何处理/,
      /how.*made/i, /technique/i, /\bsteps?\b/i, /material/i, /handmade/i,
    ],
    answer: aProcess,
  },
  {
    key: 'wholesale',
    weight: 3,
    patterns: [
      /批量/, /批发/, /采购/, /代理/, /分销/, /白标/, /代工/, /\bOEM\b/i, /\bODM\b/i,
      /wholesale/i, /\bbulk\b/i, /distributor/i, /reseller/i, /private\s+label/i, /\bretail\b/i,
    ],
    answer: aWholesale,
  },
  {
    key: 'heritage',
    weight: 3,
    patterns: [
      /非遗/, /历史/, /起源/, /文化/, /为什么.*(贵|特别)/,
      /heritage/i, /history/i, /traditional/i, /intangible/i, /centur/i,
    ],
    answer: aHeritage,
  },
  {
    key: 'origin',
    weight: 3,
    patterns: [
      /产地/, /哪里生产/, /哪里做/, /哪里产/, /哪个地区/, /工坊/, /生产于/,
      /\borigin/i, /where.*made/i, /which\s+region/i, /studio.*where/i, /who\s+makes/i,
    ],
    answer: aOrigin,
  },
  {
    key: 'recommend',
    weight: 3,
    patterns: [
      /推荐/, /示例/, /案例/, /作品/, /实例/, /有没有.*(图|样子)/,
      /recommend/i, /example/i, /sample/i, /portfolio/i, /show.*work/i,
    ],
    answer: aRecommend,
  },
  {
    key: 'human',
    weight: 4,
    patterns: [
      /人工/, /真人/, /客服/, /联系人/, /电话/, /邮箱/, /投诉/,
      /human/i, /\bagent\b/i, /speak\s+to/i, /contact/i, /phone/i, /e-?mail/i, /complaint/i,
    ],
    answer: aHuman,
  },
  {
    key: 'greeting',
    weight: 2,
    patterns: [/^(你好|您好|嗨|你好呀|hi|hello|hey|hallo|good\s+(morning|afternoon))[\s!！。.？?]*$/i],
    answer: aGreeting,
  },
]

/**
 * Scores every intent, then returns the answer. A tracking number in the text
 * always wins — an explicit number is stronger evidence than any keyword.
 */
export function respond(text: string, forcedLang?: 'zh' | 'en'): Reply {
  const lang = forcedLang ?? detectLang(text)
  const ctx: Ctx = {
    text,
    lang,
    tracking: extractTracking(text),
    sizeKey: extractSize(text),
    country: extractCountry(text),
    lane: extractLane(text),
    subject: extractSubject(text),
  }

  if (ctx.tracking) {
    const found = findShipment(ctx.tracking)
    if (found) return aTracking(ctx)
  }

  let best: { intent: Intent; score: number } | null = null
  for (const intent of intents) {
    const n = hit(intent.patterns, text)
    if (!n) continue
    const score = n * intent.weight
    if (!best || score > best.score) best = { intent, score }
  }

  // A bare size mention with no other signal is almost always a price question.
  if (!best && ctx.sizeKey) return aPrice(ctx)
  if (!best) return aFallback(ctx)

  const reply = best.intent.answer(ctx)
  reply.confidence = Math.min(0.97, reply.confidence + Math.min(0.1, best.score * 0.01))
  return reply
}

export const starterChips: Bi[] = [
  bi('60×90cm 一幅多少钱？', 'What does a 60×90 cm panel cost?'),
  bi('查一下 SV-2411-US-0198', 'Track SV-2411-US-0198'),
  bi('寄到德国到手价多少', 'What lands in Germany'),
  bi('清关需要哪些文件', 'What customs paperwork is needed'),
  bi('麦秆画怎么保养', 'How do I care for straw art'),
  bi('我要发一份询盘', 'I want to file an enquiry'),
  bi('可以照我的照片画吗', 'Can you work from my photograph'),
]
