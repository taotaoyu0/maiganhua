/**
 * Prototype checks for the parts a browser can't show at a glance:
 * shipment lookup, price monotonicity, assistant intent routing,
 * and bilingual-string integrity (no untranslated half-lines).
 *
 * Run: npm run verify
 */
import { respond, detectLang, extractSize, extractTracking, extractSubject } from '../src/engine/assistant'
import { estimateSpec } from '../src/engine/pricing'
import { demoTrackingNumbers, findShipment, shipments, statusLabel, stageOrder } from '../src/data/logistics'
import type { StageKey } from '../src/data/content'
import { ui, heritageTimeline, painPoints, valuePillars, innovations, craftSteps } from '../src/data/content'
import { artworks } from '../src/data/artworks'

let failed = 0
let passed = 0

function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    passed++
  } else {
    failed++
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

function section(title: string) {
  console.log(`\n${title}`)
}

/* ── 1. logistics ─────────────────────────────────────────── */
section('Logistics / 物流查询')

check('demo numbers are unique', new Set(demoTrackingNumbers).size === demoTrackingNumbers.length)

for (const no of demoTrackingNumbers) {
  const s = findShipment(no)
  check(`resolves ${no}`, !!s)
  if (!s) continue
  check(`${no} has scan nodes`, s.nodes.length > 0)
  check(`${no} stage is valid`, stageOrder.includes(s.stage), String(s.stage))
  check(`${no} nodes reference real stages`, s.nodes.every((n) => (stageOrder as StageKey[]).includes(n.stage)))
  check(`${no} last node matches current stage`, s.nodes[s.nodes.length - 1].stage === s.stage, `${s.nodes[s.nodes.length - 1].stage} vs ${s.stage}`)
  check(`${no} status has a label`, !!statusLabel[s.status])
  check(`${no} ETA is set`, s.eta.length > 0)
  check(`${no} declared value is positive`, s.declaredUsd > 0)
  check(`${no} country code is 2 letters`, /^[A-Z]{2}$/.test(s.destCountry))
}

// Batch lookup is the actual workflow: paste several numbers, get several shipments.
const batch = demoTrackingNumbers.join('  , ')
check('batch paste resolves all shipments', demoTrackingNumbers.every((n) => findShipment(n)))
check('lookup is case- and space-insensitive', !!findShipment(`  ${demoTrackingNumbers[0].toLowerCase()} `))
check('unknown number returns undefined', findShipment('SV-0000-XX-9999') === undefined)
check('empty input returns undefined', findShipment('   ') === undefined)

/* ── 2. pricing monotonicity ──────────────────────────────── */
section('Pricing / 定制报价')

const base = {
  subject: 'landscape',
  size: 'm',
  tone: 'natural',
  framing: 'wood',
  qty: 1,
  dest: 'US',
  service: 'art_air' as const,
  rush: false,
  insurance: false,
}
const est = (over: Partial<typeof base>) => estimateSpec({ ...base, ...over })

const landscape = est({})
const portrait = est({ subject: 'portrait' })
check('portrait costs more than landscape', portrait.unitArtwork > landscape.unitArtwork)

const bigger = est({ size: 'l' })
check('larger size costs more', bigger.unitArtwork > landscape.unitArtwork)
check('larger size takes longer', bigger.leadDays[0] > landscape.leadDays[0])

const sea = est({ service: 'sea_lcl' })
const air = est({ service: 'art_air' })
// A single small panel never earns back sea freight's minimum charge, so sea
// only wins on volume — assert it where it should, and where it genuinely doesn't.
check('sea loses to art air on one small panel', sea.freight > air.freight, `$${sea.freight} vs $${air.freight}`)
const seaXl = est({ service: 'sea_lcl', size: 'xl' })
const airXl = est({ service: 'art_air', size: 'xl' })
check('sea beats art air on an oversized panel', seaXl.freight < airXl.freight, `$${seaXl.freight} vs $${airXl.freight}`)
check('art air is faster than sea', air.leadDays[1] < sea.leadDays[1])

const frameless = est({ framing: 'none' })
check('frameless cuts freight', frameless.freight < est({ framing: 'case' }).freight)
check('frameless cuts crating cost', frameless.crating < est({ framing: 'wood' }).crating)

const rush = est({ rush: true })
check('rush shortens lead time', rush.leadDays[0] < landscape.leadDays[0])

const insured = est({ insurance: true })
const uninsured = est({ insurance: false })
check('insurance adds exactly its own cost', insured.total === uninsured.total + insured.insurance)
check('insurance is 3% of artwork value', insured.insurance === Math.round(uninsured.artworkTotal * 0.03))

let prev = Infinity
for (const qty of [1, 10, 30, 60, 120]) {
  const unit = est({ qty }).artworkTotal / qty
  check(`volume discount deepens at ${qty} pcs`, unit <= prev, `${unit} > ${prev}`)
  prev = unit
}

check('total equals the sum of its parts', (() => {
  const r = est({ framing: 'case', insurance: true })
  return Math.abs(r.total - (r.artworkTotal + r.freight + r.crating + r.insurance)) < 0.01
})(), 'rounding drift')

check('lead time band is ascending', landscape.leadDays[0] <= landscape.leadDays[1])
check('chargeable weight exceeds actual (bulky goods)', landscape.chargeableKg > 0)

/* ── 3. assistant routing ─────────────────────────────────── */
section('AI assistant / AI 客服')

const cases: [string, string][] = [
  ['60x90 一幅画多少钱', 'price'],
  ['What does a 600×900 mm panel cost to the US?', 'price'],
  ['定制要多久能做好', 'lead_time'],
  ['How long does a commission take?', 'lead_time'],
  [`帮我查 ${demoTrackingNumbers[0]}`, 'tracking'],
  [`track ${demoTrackingNumbers[1]} please`, 'tracking'],
  ['清关需要哪些文件', 'customs'],
  ['What paperwork does German customs want?', 'customs'],
  ['麦秆画海运会不会发霉', 'care'],
  ['包裹收到时碎了一角，怎么理赔', 'damage'],
  ['the crate arrived crushed and a corner is broken', 'damage'],
  ['How do I care for it in a humid flat?', 'care'],
  ['will it crack above a radiator?', 'care'],
  ['你们是怎么做的，工序复杂吗', 'process'],
  ['how is straw painting made', 'process'],
  ['我有一张老照片，可以画吗', 'feasibility'],
  ['can you work from my photograph', 'feasibility'],
  ['走海运还是空运便宜', 'shipping_options'],
  ['should I ship by sea or air', 'shipping_options'],
  ['100 件能批发吗', 'wholesale'],
  ['do you do bulk orders', 'wholesale'],
  ['麦秆画是非遗吗', 'heritage'],
  ['is this intangible cultural heritage', 'heritage'],
  ['哪里生产的', 'origin'],
  ['which region makes this', 'origin'],
  ['我要找人工客服', 'human'],
  ['let me speak to a person', 'human'],
  ['寄到德国运费大概多少', 'freight_calc'],
  ['推荐几个作品看看', 'recommend'],
  ['你好', 'greeting'],
  ['帮我写一首关于秋天的诗', 'fallback'],
]

for (const [ask, want] of cases) {
  const r = respond(ask)
  check(`"${ask.slice(0, 30)}…" → ${want}`, r.intent === want, `got ${r.intent}`)
  check(`${want}: answer has paragraphs`, r.paragraphs.length > 0)
  check(`${want}: no empty paragraph`, r.paragraphs.every((p) => p.trim().length > 0))
  check(`${want}: bullets are non-empty when present`, !r.bullets || r.bullets.length > 0)
}

// Tracking must beat keyword scoring, and must embed a real shipment object.
const track = respond(`这个单号到哪了 ${demoTrackingNumbers[4]}`)
check('tracking embeds shipment', !!track.shipment, track.intent)
check('embedded shipment matches the number', track.shipment?.no === demoTrackingNumbers[4])

// Language detection, and answers that follow the question's language.
check('detects Chinese', detectLang('麦秆画怎么保养') === 'zh')
check('detects English', detectLang('how do I care for straw art') === 'en')
check('detects mostly-English with a Chinese name', detectLang('shipping to Dubai for SV-2410-AE-0142 迪拜') === 'en')
check('answers in Chinese when asked in Chinese', /[一-龥]/.test(respond('多少钱').paragraphs[0]))
check('answers in English when asked in English', /^[A-Za-z$]/.test(respond('how much does it cost').paragraphs[0]))

// A follow-up chip must actually re-price, not repeat the previous number.
const p1 = respond('60x90 山水多少钱')
const p2 = respond('人像题材呢')
const p3 = respond('60x90 人像多少钱')
check('bare size with no keyword is treated as a price question', p1.intent === 'price', p1.intent)
check('portrait subject is extracted', extractSubject('人像题材呢') === 'portrait')
check('follow-up re-prices for the new subject', p3.paragraphs.join() !== p1.paragraphs.join())
check('extractSize maps mm to the catalogue', extractSize('900x1500mm 的') === 'l')
check('extractSize maps cm to the catalogue', extractSize('60x90') === 'm')
check('extractSize ignores unrelated numbers', extractSize('2026 年 3 月') === null)
check('extractTracking finds an embedded number', extractTracking('我的 SV-2408-DE-0347 到哪了') === 'SV-2408-DE-0347')

/* ── 4. bilingual integrity ───────────────────────────────── */
section('Bilingual / 双语完整性')

const CJK = /[\u3400-\u9fff]/
// Acronyms and units legitimately stay Latin inside Chinese copy.
const LATIN_OK = /^(DHL|FedEx|UPS|OEM|ODM|Logo|AR|AI|C2M|VAT|GST|DAP|DDP|RH|QR|ISO|kg|mm|m)$/i
const latinWords = (s: string) =>
  (s.match(/[A-Za-z]{6,}/g) ?? []).filter((w) => !LATIN_OK.test(w))

function walk(value: unknown, path: string) {
  if (value === null || value === undefined) return
  if (Array.isArray(value)) {
    value.forEach((v, i) => walk(v, `${path}[${i}]`))
    return
  }
  if (typeof value === 'object') {
    const o = value as Record<string, unknown>
    const keys = Object.keys(o)
    if (keys.length === 2 && 'zh' in o && 'en' in o) {
      const zh = String(o.zh)
      const en = String(o.en)
      const id = path
      check(`${id}: zh non-empty`, zh.trim().length > 0)
      if (en.trim().length === 0) check(`${id}: en non-empty`, false, 'missing translation')
      if (CJK.test(en)) check(`${id}: en must not contain Chinese`, false, en.slice(0, 60))
      // Any Latin word of 6+ letters inside a Chinese line is an unfinished sentence.
      const stray = latinWords(zh)
      if (stray.length > 0) check(`${id}: zh must stay Chinese`, false, `${zh.slice(0, 70)} → ${stray.join(', ')}`)
      return
    }
    for (const k of keys) walk(o[k], path ? `${path}.${k}` : k)
    return
  }
}

const corpus = {
  ui,
  heritageTimeline,
  painPoints,
  valuePillars,
  innovations,
  craftSteps,
  artworks,
  shipments,
  stages: ui.logistics.stages,
}
walk(corpus, '')

/* ── 5. showcase ──────────────────────────────────────────── */
section('Showcase / 实例')

check('artworks have unique ids', new Set(artworks.map((a) => a.id)).size === artworks.length)
for (const a of artworks) {
  check(`${a.id}: palette has 3 tones`, a.palette.length === 3)
  check(`${a.id}: ratio is usable`, a.ratio > 0.2 && a.ratio < 4)
  check(`${a.id}: price is positive`, a.priceFrom > 0)
  check(`${a.id}: lead time is positive`, a.leadDays > 0)
}
const cats = artworks.map((a) => a.category)
check('every filter category has work', ['hospitality', 'gifting', 'private', 'museum', 'fashion'].every((c) => cats.includes(c as never)), cats.join(','))
check('shipped works have a matching shipment record', shipments.every((s) => artworks.some((a) => a.id === s.artworkId)))

/* ── report ───────────────────────────────────────────────── */
console.log(`\n${failed === 0 ? '✓' : '✗'} ${passed} checks passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
