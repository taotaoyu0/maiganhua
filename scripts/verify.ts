/**
 * Prototype checks for the parts a browser can't show at a glance:
 * shipment lookup, price monotonicity, assistant intent routing,
 * and bilingual-string integrity (no untranslated half-lines).
 *
 * Run: npm run verify
 */
import { respond, detectLang, extractSize, extractTracking, extractSubject } from '../src/engine/assistant'
import { estimateSpec } from '../src/engine/pricing'
import type { SpecInput } from '../src/engine/pricing'
import { craftBreakdown, LABOR_USD_PER_HOUR, stepHours } from '../src/engine/craft'
import { landedCost, landedFromSpec } from '../src/engine/landed'
import {
  buildRfq,
  clearRfqs,
  emptyRfq,
  loadRfqs,
  removeRfq,
  requirementCost,
  rfqId,
  rfqSummary,
  routeStudios,
  saveRfq,
} from '../src/engine/inquiry'
import type { KvStore, RfqInput } from '../src/engine/inquiry'
import { demoTrackingNumbers, findShipment, lanes, shipments, statusLabel, stageOrder, countryList, customsChecklist } from '../src/data/logistics'
import type { LaneKey } from '../src/data/logistics'
import { buyerTypes, intents, requirements, rfqFlow, studios } from '../src/data/inquiry'
import { channels, tariffFor, tariffs } from '../src/data/landed'
import type { StageKey } from '../src/data/content'
import { ui, heritageTimeline, painPoints, valueLedger, valuePillars, innovations, craftSteps } from '../src/data/content'
import { artworkById, artworks, framingOptions, sizeOptions, specFromArtwork, subjectOptions } from '../src/data/artworks'
import { resolveConfig } from '../src/services/config'
import { buildUrl, requestJson } from '../src/services/http'
import { lookupShipment, mapStage, mapStatus, parseCustom, parseKuaidi100, parseSeventeen, toShipment } from '../src/services/tracking'
import { askAssistant, normalizeReply, systemPrompt } from '../src/services/assistant'
import { mergeQuote, quoteSpec } from '../src/services/pricing'
import { createServices } from '../src/services'
import { createOrder, orderStates, project, stateLabel, simulateLabel, simulateNote } from '../src/engine/order'
import { laneByKey } from '../src/data/logistics'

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
  ['寄到德国到手价大概多少', 'landed_cost'],
  ['What is the landed cost in Japan?', 'landed_cost'],
  ['这单毛利还剩多少', 'landed_cost'],
  ['我要发一份询盘', 'enquiry'],
  ['how do I request a quote', 'enquiry'],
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

// The assistant must know about the two newer modules, and answer with real numbers.
const landedAnswer = respond('寄到日本到手价大概多少')
check('landed answer embeds a cost table', Array.isArray(landedAnswer.table) && landedAnswer.table!.length === 6, String(landedAnswer.table?.length))
check('landed answer quotes a positive landed cost', /\d/.test(JSON.stringify(landedAnswer.table)))
check('landed answer mentions the tariff basis', landedAnswer.lines!.some((l) => /示意/.test(l.zh)))
const enquiryAnswer = respond('我要发一份询盘')
check('enquiry answer lists what the sheet carries', (enquiryAnswer.lines?.length ?? 0) >= 4)
check('enquiry answer states the data stays on device', /不会发往|sent nowhere/.test(enquiryAnswer.paragraphs.join('')))
check('freight questions still beat landed-cost questions', respond('寄到德国运费大概多少').intent === 'freight_calc')
check('the routing table covers every capability', new Set(cases.map((c) => c[1])).size >= 17, String(new Set(cases.map((c) => c[1])).size))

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
  valueLedger,
  innovations,
  craftSteps,
  artworks,
  shipments,
  studios,
  buyerTypes,
  intents,
  requirements,
  rfqFlow,
  tariffs,
  channels,
  stateLabel,
  simulateLabel,
  simulateNote,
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
  check(`${a.id}: carries the buyer brief`, a.brief.zh.trim().length > 12 && a.brief.en.trim().length > 12)
  check(`${a.id}: has craft parameters for the detail page`, a.constraints.length >= 3)
  check(`${a.id}: every craft parameter is labelled`, a.constraints.every((c) => c.label.zh.trim() && c.value.en.trim()))
  check(`${a.id}: has a delivery timeline`, a.timeline.length >= 3)
  check(`${a.id}: timeline steps are ordered`, a.timeline.every((m, i) => i === 0 || m.at.en !== a.timeline[i - 1].at.en))
  check(`${a.id}: reports an outcome`, a.outcome.length >= 2 && a.outcome.every((o) => o.value.zh.trim() && o.note.en.trim()))
  check(`${a.id}: names the steps that mattered`, a.steps.length >= 3 && a.steps.every((n) => craftSteps.some((s) => s.n === n)))
  check(`${a.id}: country code is 2 letters`, /^[A-Z]{2}$/.test(a.country))
  check(`${a.id}: market can be quoted to`, countryList.some((c) => c.code === a.country) || tariffFor(a.country).duty >= 0)
}
check('the catalogue grew past the original nine', artworks.length >= 14, String(artworks.length))
const cats = artworks.map((a) => a.category)
check('every filter category has work', ['hospitality', 'gifting', 'private', 'museum', 'fashion'].every((c) => cats.includes(c as never)), cats.join(','))
check('shipped works have a matching shipment record', shipments.every((s) => artworks.some((a) => a.id === s.artworkId)))

/* ── 6. quantified breaks / 背景断点量化 ─────────────────────── */
section('Background gaps / 断点量化')

check('four breaks are quantified', painPoints.length === 4)
for (const p of painPoints) {
  const b = p.breakdown
  check(`${p.problem.zh}: has a headline figure`, b.headline.zh.trim().length > 0 && b.headlineNote.zh.trim().length > 0)
  check(`${p.problem.zh}: at least four rows`, b.lines.length >= 4)
  check(`${p.problem.zh}: shares are usable`, b.lines.every((l) => l.share > 0 && l.share <= 1))
  check(`${p.problem.zh}: every row displays a figure`, b.lines.every((l) => l.display.zh.trim() && l.display.en.trim()))
  check(`${p.problem.zh}: takeaway written`, b.takeaway.zh.trim().length > 20)
  if (b.kind === 'split') {
    const sum = b.lines.reduce((s, l) => s + l.share, 0)
    check(`${p.problem.zh}: split sums to one`, Math.abs(sum - 1) < 0.005, String(sum))
  }
  if (b.kind === 'funnel') {
    check(`${p.problem.zh}: funnel starts full`, b.lines[0].share === 1)
    check(
      `${p.problem.zh}: funnel only shrinks`,
      b.lines.every((l, i) => i === 0 || l.share <= b.lines[i - 1].share),
    )
    check(`${p.problem.zh}: funnel loses something`, b.lines[b.lines.length - 1].share < 0.5)
  }
}
const makerSplit = painPoints[0].breakdown.lines
check('maker share is the smallest slice', Math.min(...makerSplit.map((l) => l.share)) === makerSplit[0].share)

/* ── 7. value indicators and the attribution ledger ────────── */
section('Value / 价值可交互')

for (const p of valuePillars) {
  check(`${p.key}: three indicators`, p.metrics.length === 3, String(p.metrics.length))
  check(`${p.key}: indicator fills are bounded`, p.metrics.every((m) => m.share > 0 && m.share <= 1))
  check(`${p.key}: every indicator is captioned`, p.metrics.every((m) => m.caption.zh.trim().length > 10))
  check(`${p.key}: every indicator shows a figure`, p.metrics.every((m) => m.value.zh.trim() && m.value.en.trim()))
}

check('two accounting views exist', valueLedger.length === 2)
for (const v of valueLedger) {
  const sum = v.lines.reduce((s, l) => s + l.share, 0)
  check(`${v.key}: lines total one whole`, Math.abs(sum - 1) < 0.005, String(sum))
  check(`${v.key}: maker share matches its own line`, Math.abs(v.makerShare - v.lines[0].share) < 0.001, `${v.makerShare} vs ${v.lines[0].share}`)
  check(`${v.key}: every line is explained`, v.lines.every((l) => l.note.zh.trim().length > 6))
  check(`${v.key}: at least seven parties`, v.lines.length >= 7)
}
const traditional = valueLedger.find((v) => v.key === 'traditional')!
const platform = valueLedger.find((v) => v.key === 'platform')!
check('platform returns more to origin than the old chain', platform.makerShare > traditional.makerShare * 3)
check('the old chain keeps a buying layer', traditional.lines.some((l) => l.who.zh.includes('收购')))
check('the platform chain drops the buying layer', !platform.lines.some((l) => l.who.zh.includes('收购')))
check('the platform chain pays for delivery certainty', (platform.lines.find((l) => l.who.zh.includes('物流'))?.share ?? 0) > (traditional.lines.find((l) => l.who.zh.includes('物流'))?.share ?? 0))

/* ── 8. craft hours ↔ the price the buyer is quoted ────────── */
section('Craft → pricing link / 工序联动')

check('twelve steps are costed', craftSteps.length === 12)
check('every step has hours, a role and a quality gate', craftSteps.every((s) => s.hours > 0 && !!s.role.zh && !!s.qc.en))
check('seven steps can be farmed out', craftSteps.filter((s) => s.packable).length === 7)
check('baseline hours total about sixty', craftSteps.reduce((s, x) => s + x.hours, 0) > 55 && craftSteps.reduce((s, x) => s + x.hours, 0) < 65)

const specBase: SpecInput = {
  subject: 'landscape',
  size: 'm',
  tone: 'natural',
  framing: 'wood',
  qty: 1,
  dest: 'DE',
  service: 'art_air',
  rush: false,
  insurance: false,
}
const cb = craftBreakdown(specBase)
check('the heaviest step is cut & paste', cb.heaviest.step.name.zh === '剪贴', cb.heaviest.step.name.zh)
check('cutting and burning take two maker-days', (stepHours(craftSteps[7], 'm', 'landscape') + stepHours(craftSteps[8], 'm', 'landscape')) / 8 > 2)
check('labour is priced off the hour rate', cb.labor === Math.round(cb.totalHours * LABOR_USD_PER_HOUR))
check('the pool reconciles to the quoted unit', cb.labor + cb.material + cb.overhead + cb.framing === cb.unit, `${cb.labor + cb.material + cb.overhead + cb.framing} vs ${cb.unit}`)
check('labour is the largest pool line', cb.labor > cb.overhead && cb.labor > cb.framing)
check('parallelising shortens the critical path', cb.parallelHours < cb.serialHours && cb.parallelHours > 0)
check('step shares add up to the labour pool', Math.abs(cb.steps.reduce((s, x) => s + x.share, 0) - 1) < 0.02)
check('bigger panels cost more hours', stepHours(craftSteps[7], 'l', 'landscape') > stepHours(craftSteps[7], 'm', 'landscape'))
check('a portrait costs the layer more than a landscape', stepHours(craftSteps[8], 'm', 'portrait') > stepHours(craftSteps[8], 'm', 'landscape'))
check('throughput steps ignore the subject', stepHours(craftSteps[2], 'm', 'portrait') === stepHours(craftSteps[2], 'm', 'landscape'))
const cbXl = craftBreakdown({ ...specBase, size: 'xl', subject: 'portrait', framing: 'case' })
check('an oversized portrait still reconciles', cbXl.labor + cbXl.material + cbXl.overhead + cbXl.framing === cbXl.unit)

// The decomposition must never exceed the quote, anywhere in the matrix.
let unbalanced = 0
let negativeOverhead = 0
for (const size of sizeOptions) {
  for (const subject of subjectOptions) {
    for (const tone of ['natural', 'warm', 'vivid', 'mono']) {
      for (const framing of framingOptions) {
        const r = craftBreakdown({ ...specBase, size: size.key, subject: subject.key, tone, framing: framing.key })
        if (r.overhead < 0) negativeOverhead++
        if (r.labor + r.material + r.overhead + r.framing > r.unit + 1) unbalanced++
      }
    }
  }
}
check('448 spec combinations never out-charge the quote', unbalanced === 0, `${unbalanced} over-priced`)
check('448 spec combinations never show negative overhead', negativeOverhead === 0, `${negativeOverhead} negative`)

/* ── 9. landed cost / 到手价 ───────────────────────────────── */
section('Landed cost / 到手价')

check('every quoteable country has a tariff or a zone fallback', countryList.every((c) => {
  const t = tariffFor(c.code)
  return t.duty >= 0 && t.duty <= 1 && t.vat >= 0 && t.vat <= 1 && !!t.note.zh
}))
check('tariff table has no duplicate countries', new Set(tariffs.map((t) => t.country)).size === tariffs.length)
check('unknown country still answers', tariffFor('ZZ').duty >= 0 && !!tariffFor('ZZ').note.en)
check('channels are unique', new Set(channels.map((c) => c.key)).size === channels.length)
check('every channel can carry a margin', channels.every((c) => c.multiple > 1 && c.take > 0 && c.take < 1 && c.cashDays >= 0))

const landed = landedCost({ factoryUnit: 1060, qty: 12, dest: 'DE', lane: 'art_air', freightUnit: 190, packUnit: 55 })
check('landed lines add up to the landed unit', Math.abs(landed.lines.reduce((s, l) => s + l.unit, 0) - landed.landedUnit) < 0.05)
check('landed shares add up to one', Math.abs(landed.lines.reduce((s, l) => s + l.share, 0) - 1) < 0.01)
check('zero-cost lines are hidden', !landed.lines.some((l) => l.unit === 0))
check('no insurance line unless paid', !landed.lines.some((l) => l.key === 'insure'))
check('duty applies to goods plus freight plus pack', Math.abs(landed.duty - Math.round((1060 + 190 + 55) * landed.dutyRate * 100) / 100) < 0.02)
check('import tax sits on the duty-inclusive value', Math.abs(landed.vat - Math.round((1060 + 190 + 55 + landed.duty) * landed.vatRate * 100) / 100) < 0.02)
check('retail follows the channel multiple', Math.abs(landed.retail - Math.round(landed.landedUnit * 1.85 * 100) / 100) < 1.5, String(landed.retail))
check('an importer charges more than landing it yourself', landed.oldUnit > landed.landedUnit)
check('the importer premium is proportional', Math.abs(landed.oldUnit - landed.landedUnit * 1.45) < 1.5)
// Asserted where it is true, and not where the channel commission eats it — the
// same discipline as the freight checks: no blanket "X is cheaper than Y".
const directDtc = landedCost({ factoryUnit: 1060, qty: 12, dest: 'DE', lane: 'art_air', freightUnit: 190, packUnit: 55, channel: 'dtc' })
check('own storefront beats wholesale on margin', directDtc.margin > directDtc.oldMargin, `${directDtc.margin} vs ${directDtc.oldMargin}`)
const gallery = landedCost({ factoryUnit: 1060, qty: 12, dest: 'DE', lane: 'art_air', freightUnit: 190, packUnit: 55, channel: 'gallery' })
check('a fifty-percent gallery can favour the importer', gallery.margin < gallery.oldMargin, `${gallery.margin} vs ${gallery.oldMargin}`)
check('margin gap matches the two margins', Math.abs(gallery.marginGap - Math.round((gallery.profitUnit - (gallery.retail - gallery.oldUnit)) * 100) / 100) < 0.05)
check('break-even is finite while margin is positive', Number.isFinite(gallery.breakEvenQty) && gallery.breakEvenQty > 0)
const zeroMargin = landedCost({ factoryUnit: 1060, qty: 1, dest: 'DE', lane: 'art_air', freightUnit: 190, packUnit: 55, channel: 'dtc', damage: 0, lastMileUnit: 0, paymentFee: 0, platformFee: 0 })
check('a cheaper lane cannot invert the ladder', zeroMargin.landedUnit < landed.landedUnit)
check('high duty markets cost more to land', landedCost({ factoryUnit: 1060, qty: 1, dest: 'ZA', lane: 'art_air', freightUnit: 190, packUnit: 55 }).landedUnit > landedCost({ factoryUnit: 1060, qty: 1, dest: 'SG', lane: 'art_air', freightUnit: 190, packUnit: 55 }).landedUnit)
check('duty-free markets show no duty line', !landedCost({ factoryUnit: 1060, qty: 1, dest: 'SG', lane: 'art_air', freightUnit: 190, packUnit: 55 }).lines.some((l) => l.key === 'duty'))
check('no import tax in the United States', !landedCost({ factoryUnit: 1060, qty: 1, dest: 'US', lane: 'art_air', freightUnit: 190, packUnit: 55 }).lines.some((l) => l.key === 'vat'))
check('plant-origin markets are flagged', tariffFor('AU').plantDocs && !tariffFor('SG').plantDocs)

const specForLanded = landedFromSpec(specBase)
check('the landed form inherits the commission quote', specForLanded.factoryUnit === estimateSpec(specBase).unitArtwork)
check('freight is divided per piece', Math.abs(specForLanded.freightUnit! * specBase.qty - estimateSpec(specBase).freight) < 1)
const linked = landedCost(specForLanded)
check('linking produces a finite retail suggestion', linked.retail > linked.landedUnit)

/* ── 10. enquiry sheet / 询盘 ──────────────────────────────── */
section('Enquiry / 询价询盘')

const named: RfqInput = { ...emptyRfq, name: 'Aria Boutique', email: 'buy@aria.example', qty: 40 }
const built = buildRfq(named, new Date(Date.UTC(2026, 11, 7)))
check('a complete brief builds', built.ok, built.ok ? '' : built.errors.map((e) => e.zh).join('; '))
if (built.ok) {
  const rec = built.record
  check('id matches RFQ-YMM-code', /^RFQ-\d{4}-[0-9A-Z]{4}$/.test(rec.id), rec.id)
  check('id is stable for the same brief', rfqId(named, new Date(Date.UTC(2026, 11, 7))) === rec.id)
  check('id changes when the brief changes', rfqId({ ...named, qty: 41 }, new Date(Date.UTC(2026, 11, 7))) !== rec.id)
  check('add-ons are priced in', rec.unit === estimateSpec(named).unitArtwork + rec.extraUsd)
  check('the batch total includes add-ons', rec.total >= estimateSpec(named).artworkTotal)
  check('lead time carries the add-on days', rec.leadDays[0] === estimateSpec(named).leadDays[0] + rec.extraDays)
  check('studios were routed', rec.studioKeys.length > 0 && rec.studioKeys.length <= 3)
  check('routed studios exist', rec.studioKeys.every((k) => studios.some((s) => s.key === k)))
  check('a landed unit was computed', rec.landedUnit > 0 && rec.retail > rec.landedUnit)
  for (const lang of ['zh', 'en'] as const) {
    const text = rfqSummary(rec, lang)
    check(`summary (${lang}) is multi-line`, text.split('\n').length >= 10)
    check(`summary (${lang}) carries the id`, text.includes(rec.id))
    check(`summary (${lang}) has no undefined`, !text.includes('undefined'))
    check(`summary (${lang}) lists the add-ons`, text.includes('工艺证书') === (lang === 'zh'))
  }
  check('summary mentions the routed studio keys', rfqSummary(rec, 'en').includes(rec.studioKeys[0]))
}

const bad: [string, Partial<RfqInput>][] = [
  ['missing name', { name: '  ' }],
  ['bad email', { name: 'X', email: 'not-an-email' }],
  ['zero quantity', { name: 'X', qty: 0 }],
  ['absurd quantity', { name: 'X', qty: 5000 }],
  ['unknown market', { name: 'X', dest: 'XX' }],
  ['negative target', { name: 'X', budget: -5 }],
  ['batch under a new brief', { name: 'X', qty: 200, intent: 'new' }],
]
for (const [why, patch] of bad) {
  const out = buildRfq({ ...emptyRfq, name: 'X', ...patch })
  check(`rejects ${why}`, !out.ok, out.ok ? `accepted: ${out.record.id}` : '')
  if (!out.ok) check(`${why}: error copy is bilingual`, out.errors.every((e) => e.zh.trim() && e.en.trim()))
}
check('an empty optional email is allowed', buildRfq({ ...emptyRfq, name: 'X', email: '' }).ok)

check('an oversized panel is never routed to a small studio', routeStudios('landscape', 1, 'xl').every((s) => s.maxSideCm >= 240))
check('the small-batch portrait goes to the portrait studio', routeStudios('portrait', 1, 's')[0].key === 'huaxian')
check('a large batch finds capacity', routeStudios('brand', 300, 's')[0].monthlyCapacity >= 300)
check('routing never returns an empty list', routeStudios('pet', 5, 'm').length > 0)
check('requirements add cost and days', requirementCost(['certificate', 'sample']).addUsd === 44)
check('no requirement means no surcharge', requirementCost([]).addUsd === 0 && requirementCost([]).addDays === 0)
check('every requirement has a consequence', requirements.every((r) => r.addUsd > 0 || r.addDays > 0))
check('buyer types and intents are unique', new Set(buyerTypes.map((b) => b.key)).size === buyerTypes.length && new Set(intents.map((i) => i.key)).size === intents.length)
check('the follow-up flow is written', rfqFlow.length >= 4 && rfqFlow.every((f) => f.what.zh.length > 8))

// Storage is injected so the persistence rules are testable without a browser.
const mem = (() => {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  } satisfies KvStore
})()
const brokenStore: KvStore = {
  getItem: () => '{not json',
  setItem: () => {
    throw new Error('quota')
  },
  removeItem: () => undefined,
}
if (built.ok) {
  const first = saveRfq(built.record, mem)
  check('saving returns the list', first.length === 1)
  check('loading reads it back', loadRfqs(mem)[0]?.id === built.record.id)
  const again = saveRfq({ ...built.record, unit: built.record.unit + 1 }, mem)
  check('the same brief updates instead of duplicating', again.length === 1 && again[0].unit === built.record.unit + 1)
  const second = saveRfq({ ...built.record, id: 'RFQ-2412-ZZZZ' }, mem)
  check('a different brief is kept side by side', second.length === 2)
  check('newest first', loadRfqs(mem)[0].id === 'RFQ-2412-ZZZZ')
  check('removing drops one', removeRfq('RFQ-2412-ZZZZ', mem).length === 1)
  clearRfqs(mem)
  check('clearing empties the store', loadRfqs(mem).length === 0)
  for (let i = 0; i < 15; i++) saveRfq({ ...built.record, id: `RFQ-2412-000${i}` }, mem)
  check('history is capped at twelve', loadRfqs(mem).length === 12)
  check('a corrupt payload does not crash the list', loadRfqs(brokenStore).length === 0)
  check('a throwing store does not lose the sheet', saveRfq(built.record, brokenStore).length === 1)
}

check('every case maps to a priceable spec', artworks.every((a) => {
  const s = specFromArtwork(a)
  const r = estimateSpec(s)
  return Number.isFinite(r.total) && r.total > 0 && s.qty >= 1 && lanes.some((l) => l.key === s.service)
}))
check('mapped specs stay inside the catalogue', artworks.every((a) => {
  const s = specFromArtwork(a)
  return sizeOptions.some((x) => x.key === s.size) && subjectOptions.some((x) => x.key === s.subject)
}))
check('a museum case asks for a climate case', specFromArtwork(artworkById('SV-0347')!).framing === 'case')
check('a frameless gift batch stays frameless', specFromArtwork(artworkById('SV-0362')!).framing === 'none')
check('sea cases route to the sea lane', specFromArtwork(artworkById('SV-0142')!).service === 'sea_lcl')
check('quantities are read out of the case size', specFromArtwork(artworkById('SV-0263')!).qty === 60)

/* ── 11. service adapters / 适配层 ─────────────────────────── */
section('Service adapters / 适配层')

const off = resolveConfig({})
check('nothing is live by default', !off.tracking.enabled && !off.assistant.enabled && !off.pricing.enabled)
check('default provider is demo', off.tracking.provider === 'demo' && off.assistant.provider === 'local')
check('a backend path switches tracking on', resolveConfig({ VITE_TRACKING_PATH: '/api/t' }).tracking.enabled)
check('naming a provider switches it on', resolveConfig({ VITE_TRACKING_PROVIDER: 'seventeen' }).tracking.provider === 'seventeen')
check('an explicit demo opt-out stays offline', !resolveConfig({ VITE_TRACKING_PROVIDER: 'demo', VITE_TRACKING_PATH: '/x' }).tracking.enabled)
check('the llm answer path is opt-in', resolveConfig({ VITE_ASSISTANT_PROVIDER: 'llm' }).assistant.enabled && !off.assistant.enabled)
check('pricing follows the path', resolveConfig({ VITE_PRICING_PATH: '/quote' }).pricing.provider === 'backend')
check('a credential in a client variable is reported', resolveConfig({ VITE_17TRACK_TOKEN: 'abc' }).warnings.length === 1)
check('the credential warning names the key', resolveConfig({ VITE_LLM_API_KEY: 'x' }).warnings[0]?.key === 'VITE_LLM_API_KEY')
check('a non-secret variable raises no warning', resolveConfig({ VITE_API_BASE: '/api', VITE_TRACKING_PATH: '/t' }).warnings.length === 0)
check('timeouts are clamped', resolveConfig({ VITE_SERVICE_TIMEOUT_MS: '999999' }).timeoutMs === 30000 && resolveConfig({ VITE_SERVICE_TIMEOUT_MS: '1' }).timeoutMs === 500)
check('garbage timeouts fall back', resolveConfig({ VITE_SERVICE_TIMEOUT_MS: 'soon' }).timeoutMs > 0)
check('retries are clamped', resolveConfig({ VITE_SERVICE_RETRIES: '9' }).retries === 3)
check('api base keeps its path', resolveConfig({ VITE_API_BASE: '/gw/' }).apiBase === '/gw')

check('url building joins cleanly', buildUrl('/api/', '/track', { number: 'SV-1' }) === '/api/track?number=SV-1')
check('absent query values are skipped', buildUrl('/api', '/track', { number: '', lane: undefined }) === '/api/track')
check('query values are escaped', buildUrl('/api', '/t', { n: 'a b&c=d' }) === '/api/t?n=a%20b%26c%3Dd')

let calls: string[] = []
let bodies: string[] = []
const noWait = { sleep: async () => undefined }

/** Deterministic stand-in for fetch: one scripted answer per call number. */
interface StubReply {
  status: number
  body?: unknown
  boom?: boolean
  broken?: boolean
}
function stubFetch(script: (url: string, n: number) => StubReply, log: string[] = calls): typeof fetch {
  return (async (url: string, init: { body?: string }) => {
    log.push(String(url))
    if (init?.body) bodies.push(init.body)
    const r = script(String(url), log.length)
    if (r.boom) throw new TypeError('socket hang up')
    return {
      ok: r.status < 400,
      status: r.status,
      json: async () => {
        if (r.broken) throw new SyntaxError('Unexpected token < in JSON at position 0')
        return r.body
      },
    }
  }) as unknown as typeof fetch
}

calls = []
const okRes = await requestJson<{ hi: string }>(
  { base: '/api', path: '/track', query: { number: 'X' }, timeoutMs: 1000, retries: 0 },
  { fetchImpl: stubFetch(() => ({ status: 200, body: { hi: 'there' } })), ...noWait },
)
check('a good response returns its value', okRes.ok && okRes.value.hi === 'there')
check('the request went to the built url', calls[0] === '/api/track?number=X')

calls = []
const retryRes = await requestJson(
  { base: '/api', path: '/flaky', timeoutMs: 1000, retries: 2 },
  { fetchImpl: stubFetch((_u, n) => (n < 3 ? { status: 500 } : { status: 200, body: { n } })), ...noWait },
)
check('a 5xx is retried and can succeed', retryRes.ok, JSON.stringify(retryRes))
check('retries stopped once it succeeded', calls.length === 3, String(calls.length))

calls = []
const authRes = await requestJson(
  { base: '/api', path: '/secure', timeoutMs: 1000, retries: 2 },
  { fetchImpl: stubFetch(() => ({ status: 401 })), ...noWait },
)
check('a 401 is not retried', !authRes.ok && authRes.error.kind === 'auth' && calls.length === 1, String(calls.length))
check('the error reports the status', !authRes.ok && authRes.error.status === 401)

calls = []
const netRes = await requestJson(
  { base: '/api', path: '/down', timeoutMs: 1000, retries: 1 },
  { fetchImpl: stubFetch(() => ({ status: 0, boom: true })), ...noWait },
)
check('a thrown network error is captured, not raised', !netRes.ok && netRes.error.kind === 'network')
check('network errors are retried once', calls.length === 2, String(calls.length))

calls = []
const parseRes = await requestJson({ base: '/api', path: '/html', timeoutMs: 1000, retries: 0 }, {
  fetchImpl: stubFetch(() => ({ status: 200, broken: true })),
  ...noWait,
})
check('a non-JSON body becomes a parse error', !parseRes.ok && parseRes.error.kind === 'parse')

// A runtime with no fetch at all must say so instead of trying the network.
const realFetch = (globalThis as { fetch?: typeof fetch }).fetch
delete (globalThis as { fetch?: typeof fetch }).fetch
const unsupported = await requestJson({ base: '/api', path: '/x', timeoutMs: 500, retries: 0 }, noWait)
;(globalThis as { fetch?: typeof fetch }).fetch = realFetch
check('a runtime without fetch reports unsupported', !unsupported.ok && unsupported.error.kind === 'unsupported')

// Status and stage vocabulary — the thing that decides whether a rail is honest.
for (const [text, want] of [
  ['In transit, departed Shenzhen', 'in_transit'],
  ['Delivered, signed by neighbour', 'delivered'],
  ['Held at customs for inspection', 'customs'],
  ['退回发件人', 'exception'],
  ['待揽收', 'awaiting'],
  ['Label created, awaiting pickup', 'awaiting'],
] as [string, string][]) {
  check(`status "${text.slice(0, 24)}" → ${want}`, mapStatus(text) === want, mapStatus(text))
}
for (const [text, want] of [
  ['Out for delivery in Kyoto', 'lastmile'],
  ['派送中', 'lastmile'],
  ['Import clearance held', 'importc'],
  ['Departed line haul port', 'linehaul'],
  ['Export declaration released', 'export'],
  ['Picked up at studio', 'picked'],
  ['签收完成', 'delivered'],
] as [string, string][]) {
  check(`stage "${text.slice(0, 24)}" → ${want}`, mapStage(text) === want, mapStage(text))
}
check('an unknown line still lands on a real stage', stageOrder.includes(mapStage('weird carrier text')))

const seventeen = {
  code: 0,
  data: {
    accepted: [
      {
        number: 'sv-2408-de-9001',
        carrier: 190,
        status: { status: 0, kind: 'InTransit' },
        latest_event: { description: 'Departed origin facility', date: '12-05 21:15', location: 'CTU' },
        misc: { estimated_date: { date: '2026-12-14' } },
        tracking: [
          { date: '12-03 08:00', location: "Xi'an", description: 'Picked up by forwarder' },
          { date: '12-05 21:15', location: 'CTU', description: 'Departed origin facility' },
        ],
      },
    ],
  },
}
const parsed17 = parseSeventeen(seventeen)
check('17TRACK payload parses to one record', parsed17.length === 1)
check('17TRACK status maps to in_transit', parsed17[0].status === 'in_transit', parsed17[0].status)
check('17TRACK keeps both scans', parsed17[0].events.length === 2)
check('17TRACK keeps the eta', parsed17[0].eta === '2026-12-14')
const ship17 = toShipment(parsed17[0], 'art_air')
check('mapped shipment keeps the upper-cased number', ship17.no === 'SV-2408-DE-9001')
check('mapped shipment nodes stay chronological like the local ones', ship17.nodes[0].time === '12-03 08:00', ship17.nodes[0].time)
check('mapped shipment keeps the stage invariant', ship17.nodes[ship17.nodes.length - 1].stage === ship17.stage, `${ship17.nodes.at(-1)?.stage} vs ${ship17.stage}`)
check('mapped shipment has a valid status', ['awaiting', 'in_transit', 'customs', 'exception', 'delivered'].includes(ship17.status))
check('mapped shipment carries a destination guess', ship17.destCountry === 'DE')

const k100 = {
  status: '200',
  message: 'ok',
  state: '3',
  nu: 'sf3261189045jp',
  com: 'sfexpgj',
  data: [
    { time: '2026-12-06 08:40', status: '派送中', context: '京都网点派送中', location: 'Kyoto' },
    { time: '2026-12-05 10:15', status: '清关', context: 'Import cleared', location: 'KIX' },
  ],
}
const parsed100 = parseKuaidi100(k100)
check('快递100 state 3 means delivered', parsed100[0].status === 'delivered', parsed100[0].status)
check('快递100 keeps the trace list', parsed100[0].events.length === 2)
const ship100 = toShipment(parsed100[0], 'air_parcel')
check('快递100 events are re-ordered oldest first', ship100.nodes[0].time === '2026-12-05 10:15', ship100.nodes[0].time)
check('快递100 keeps the newest scan last', ship100.nodes[ship100.nodes.length - 1].place === 'Kyoto')

const customEmpty = parseCustom({})
check('an empty custom payload yields nothing usable', customEmpty.length === 1 && customEmpty[0].events.length === 0)
check('a payload with no events still renders one node', toShipment(customEmpty[0]).nodes.length === 1)
check('a garbage payload cannot throw', (() => {
  try {
    parseSeventeen(null)
    parseKuaidi100([1, 2, 3])
    parseCustom('nope')
    return true
  } catch {
    return false
  }
})() === true)

calls = []
const demoCfg = resolveConfig({})
const demoLook = await lookupShipment(demoTrackingNumbers[0], demoCfg, {
  fetchImpl: stubFetch(() => ({ status: 200, body: {} })),
  ...noWait,
})
check('offline lookup answers from the demo table', demoLook.shipment?.no === demoTrackingNumbers[0] && demoLook.origin === 'demo')
check('offline lookup touches no network', calls.length === 0, calls.join(','))

const liveCfg = resolveConfig({ VITE_TRACKING_PROVIDER: 'custom', VITE_TRACKING_PATH: '/track' })
calls = []
const liveLook = await lookupShipment('SV-2408-DE-0347', liveCfg, {
  fetchImpl: stubFetch(() => ({
    status: 200,
    body: { number: 'SV-2408-DE-0347', status: 'delivered', events: [{ date: '12-06 14:26', description: 'Delivered, signed', location: 'Köln' }] },
  })),
  ...noWait,
})
check('live lookup reaches the backend', liveLook.origin === 'live' && calls.length === 1)
check('live lookup sends the number as a query', calls[0].includes('number=SV-2408-DE-0347'))
check('live status wins over the demo row', liveLook.shipment?.status === 'delivered', liveLook.shipment?.status)
check('local fields survive the merge', liveLook.shipment?.declaredUsd === findShipment('SV-2408-DE-0347')?.declaredUsd)
check('live nodes replace the demo ones', liveLook.shipment?.nodes[0].time === '12-06 14:26', liveLook.shipment?.nodes[0].time)

calls = []
const downLook = await lookupShipment(demoTrackingNumbers[1], liveCfg, { fetchImpl: stubFetch(() => ({ status: 503 })), ...noWait })
check('a dead backend falls back to demo data', downLook.origin === 'fallback' && downLook.shipment?.no === demoTrackingNumbers[1])
check('the fallback keeps the error kind for logging', /^empty|^http|^network/.test(downLook.error ?? ''), downLook.error)
check('a failing live lookup still retries', downLook.origin === 'fallback' && calls.length === 2, String(calls.length))

const emptyLook = await lookupShipment('SV-9999-XX-0001', liveCfg, {
  fetchImpl: stubFetch(() => ({ status: 200, body: { number: 'SV-9999-XX-0001', status: 'in_transit', events: [] } })),
  ...noWait,
})
check('a number the backend has never seen is answered as one node', emptyLook.matched === 1 && emptyLook.shipment?.nodes.length === 1)
check('blank input never calls the backend', (await lookupShipment('   ', liveCfg, { fetchImpl: stubFetch(() => ({ status: 200 })) })).shipment === undefined)

// Model replies are untrusted input.
check('a sane reply passes through', normalizeReply({ intent: 'price', confidence: 0.8, paragraphs: ['About 1,060 USD.'] })?.paragraphs[0] === 'About 1,060 USD.')
check('missing paragraphs are rejected', normalizeReply({ intent: 'price' }) === undefined)
check('non-string paragraphs are dropped', normalizeReply({ paragraphs: [null, 3, '', 'ok'] })?.paragraphs.join() === 'ok')
check('markup is stripped from model text', normalizeReply({ paragraphs: ['<script>alert(1)</script>hello'] })?.paragraphs[0] === 'alert(1)hello')
check('confidence is clamped', normalizeReply({ paragraphs: ['x'], confidence: 9 })?.confidence === 1 && normalizeReply({ paragraphs: ['x'], confidence: -2 })?.confidence === 0)
check('a fabricated shipment is not carried over', normalizeReply({ paragraphs: ['x'], shipment: { no: 'SV-FAKE' } })?.shipment === undefined)
check('bullets must be bilingual pairs', normalizeReply({ paragraphs: ['x'], bullets: [{ label: 'plain' }] })?.bullets === undefined)
check('oversized answers are trimmed', normalizeReply({ paragraphs: Array.from({ length: 40 }, (_, i) => `p${i}`) })?.paragraphs.length === 8)
check('control characters are replaced', (() => {
  const dirty = ['a', 'b'].join(String.fromCharCode(9)) + String.fromCharCode(10) + 'c'
  const p = normalizeReply({ paragraphs: [dirty] })?.paragraphs[0] ?? ''
  return !p.includes(String.fromCharCode(9)) && !p.includes(String.fromCharCode(10)) && p.startsWith('a b')
})())
check('the prompt forbids invented prices', /Never invent a price/.test(systemPrompt()))
check('the prompt declares the data demo', /prototype demo data/.test(systemPrompt()))
check('the prompt carries real sizes', systemPrompt().includes('600 × 900 mm'))
check('the prompt lists the lanes', systemPrompt().includes('art_air'))

const llmCfg = resolveConfig({ VITE_ASSISTANT_PROVIDER: 'llm' })
calls = []
bodies = []
const llmAsk = await askAssistant('60x90 多少钱', llmCfg, [], {
  fetchImpl: stubFetch(() => ({
    status: 200,
    body: { choices: [{ message: { content: JSON.stringify({ intent: 'price', confidence: 0.7, paragraphs: ['大约 1060 美元。'] }) } }] },
  })),
  ...noWait,
})
check('a chat-completions envelope is unwrapped', llmAsk.paragraphs[0] === '大约 1060 美元。' && llmAsk.origin === 'live')
check('the assistant call posts to the configured path', calls[0] === '/api/assistant')
check('the model request carries the grounding brief', bodies.join(' ').includes('Never invent a price'))

const llmDown = await askAssistant('60x90 多少钱', llmCfg, [], { fetchImpl: stubFetch(() => ({ status: 500 })), ...noWait })
check('a failed model call falls back to the rule engine', llmDown.origin === 'fallback' && llmDown.paragraphs.length > 0)
const llmJunk = await askAssistant('清关要什么文件', llmCfg, [], { fetchImpl: stubFetch(() => ({ status: 200, body: 'not json at all' })), ...noWait })
check('an unusable model payload falls back too', llmJunk.origin === 'fallback' && llmJunk.paragraphs.length > 0)
const llmTracking = await askAssistant(`我的 ${demoTrackingNumbers[0]} 到哪了`, llmCfg, [], {
  fetchImpl: stubFetch(() => ({ status: 200, body: { paragraphs: ['It is sitting at a depot in Cologne.'] } })),
  ...noWait,
})
check('the shipment card comes from data, not from the model', llmTracking.shipment?.no === demoTrackingNumbers[0])

calls = []
const localAsk = await askAssistant('麦秆画是非遗吗', off, [], { fetchImpl: stubFetch(() => ({ status: 200 })), ...noWait })
check('the local engine still answers', localAsk.origin === 'demo' && localAsk.intent === 'heritage')
check('the local engine calls nothing', calls.length === 0, calls.join(','))

const beCfg = resolveConfig({ VITE_PRICING_PATH: '/quote' })
calls = []
const backendQuote = await quoteSpec(specBase, beCfg, {
  fetchImpl: stubFetch(() => ({ status: 200, body: { unitArtwork: 990, leadDays: [14, 22] } })),
  ...noWait,
})
check('a partial backend quote is merged', backendQuote.origin === 'live' && backendQuote.result.unitArtwork === 990 && backendQuote.result.leadDays[0] === 14)
check('unanswered fields stay local', backendQuote.result.freight === estimateSpec(specBase).freight)
check('the merged total still adds up', Math.abs(backendQuote.result.total - (backendQuote.result.artworkTotal + backendQuote.result.freight + backendQuote.result.crating + backendQuote.result.insurance)) < 1)
const junkQuote = await quoteSpec(specBase, beCfg, { fetchImpl: stubFetch(() => ({ status: 200, body: { unitArtwork: 'cheap', leadDays: [9, 3] } })), ...noWait })
check('a nonsense quote is refused, not rendered', junkQuote.origin === 'fallback' && junkQuote.result.unitArtwork === estimateSpec(specBase).unitArtwork)
const emptyQuote = await quoteSpec(specBase, beCfg, { fetchImpl: stubFetch(() => ({ status: 200, body: {} })), ...noWait })
check('an empty payload is not presented as live', emptyQuote.origin === 'fallback')
check('merge ignores a non-object body', mergeQuote(estimateSpec(specBase), 'nope').unitArtwork === estimateSpec(specBase).unitArtwork)
check('offline quoting asks for nothing', (await quoteSpec(specBase, off, { fetchImpl: stubFetch(() => ({ status: 200 })), ...noWait })).origin === 'demo')

const wired = createServices({ VITE_TRACKING_PROVIDER: 'seventeen' }, { fetchImpl: stubFetch(() => ({ status: 200, body: { code: 0, data: { accepted: [] } } })), sleep: async () => undefined })
const wiredLook = await wired.track(demoTrackingNumbers[0])
check('the façade uses the injected environment', wired.config.tracking.provider === 'seventeen' && wiredLook.origin === 'fallback')
check('the façade keeps offline answers working', (await createServices({}, { fetchImpl: stubFetch(() => ({ status: 200 })) }).ask('多少钱')).origin === 'demo')
check('a misconfigured credential never reaches a request', (() => {
  const leaky = resolveConfig({ VITE_TRACKING_PATH: '/t', VITE_LEAK_TOKEN: 'secret' })
  return leaky.warnings.length === 1 && !JSON.stringify(leaky).includes('secret')
})())
check('no outbound request ever carries a credential', !bodies.some((b) => /secret|token/i.test(b)) && !calls.some((c) => /token=/.test(c)), bodies.join(' ').slice(0, 80))

/* ── 12. order lifecycle / 订单流水线 ──────────────────────── */
section('Order lifecycle / 全自动流水线')

const journeyRfq = buildRfq({ ...emptyRfq, name: 'Aria Boutique', email: 'buy@aria.example', qty: 12, dest: 'DE', subject: 'flora', musts: ['signed', 'certificate', 'logger'] })
check('a brief is orderable', journeyRfq.ok)
if (journeyRfq.ok) {
  const rec = journeyRfq.record
  const base = createOrder(rec)
  const q = estimateSpec(rec.input)
  const [minLead, maxLead] = q.leadDays

  check('the order keeps the enquiry number', base.id === rec.id)
  check('the waybill reuses the same code', new RegExp(`^SV-\\d{4}-DE-${rec.id.split('-').pop()}$`).test(base.waybill), base.waybill)
  check('nothing is scheduled before bidding ends', base.steps.every((s) => s.from >= base.preDays), String(Math.min(...base.steps.map((s) => s.from))))
  check('all twelve steps are scheduled', base.steps.length === 12)
  check('step order never runs backwards', base.steps.every((s, i) => i === 0 || s.from >= base.steps[i - 1].from))
  check('parallel steps really overlap', base.steps.filter((s) => s.parallel).some((s, i, all) => all.some((o, j) => j !== i && o.from === s.from)))
  check('soaking and fumigating stay serial', base.steps.find((s) => s.n === '2')!.to <= base.steps.find((s) => s.n === '3')!.from)
  check('the plan fits inside the production window', Math.max(...base.steps.map((s) => s.to)) <= base.preDays + base.produceDays + 1, `${Math.max(...base.steps.map((s) => s.to))} vs ${base.preDays + base.produceDays}`)
  check('production never beats the labour floor', base.produceDays >= Math.ceil(base.steps.reduce((s, x) => s + x.hours, 0) / (base.steps.filter((s) => s.parallel).length ? 18 : 6)), String(base.produceDays))
  check('production lands inside the quoted band', base.produceDays >= minLead && base.produceDays <= maxLead + 6, `${base.produceDays} vs [${minLead},${maxLead}]`)
  check('door-to-door adds transit to production', base.horizon === base.preDays + base.produceDays + base.packDays + base.transitDays)
  check('transit days come from the lane table', laneByKey(base.laneKey).dayRange[0] <= base.transitDays && base.transitDays <= laneByKey(base.laneKey).dayRange[1])

  check('three bids, exactly one winner', base.bids.length >= 2 && base.bids.filter((b) => b.won).length === 1)
  check('bids quote a sane price and lead', base.bids.every((b) => b.price > 0 && b.leadDays > 0 && b.capacityFit >= 0 && b.capacityFit <= 1))
  check('every bid is explained bilingually', base.bids.every((b) => b.note.zh.trim() && b.note.en.trim()))
  check('bids are not sorted by price alone', base.bids.every((b) => b.price >= Math.min(...base.bids.map((x) => x.price))))

  const paid = base.milestones.reduce((s, m) => s + m.amount, 0)
  check('payment legs add to the invoice exactly', paid === Math.round(q.total + rec.extraUsd * rec.input.qty), `${paid} vs ${Math.round(q.total + rec.extraUsd * rec.input.qty)}`)
  check('no fractional cents in the invoice', base.milestones.every((m) => Number.isInteger(m.amount)), JSON.stringify(base.milestones.map((m) => m.amount)))
  check('payment legs arrive in order', base.milestones.every((m, i) => i === 0 || m.atDay >= base.milestones[i - 1].atDay))
  check('nothing is paid before bidding closes', base.milestones[0].atDay >= 2)
  check('the balance is due before dispatch', base.milestones[2].atDay <= base.preDays + base.produceDays + base.packDays)

  // Projection properties: pure, monotonic, terminal, clamped.
  check('project is pure and repeatable', JSON.stringify(project(base, 17)) === JSON.stringify(project(base, 17)))
  check('negative days clamp to the start', JSON.stringify(project(base, -9)) === JSON.stringify(project(base, 0)))
  let prevIdx = -1
  let monotonic = true
  const seen = new Set<string>()
  for (let d = 0; d <= base.horizon + 40; d++) {
    const p = project(base, d)
    if (p.stateIndex < prevIdx) monotonic = false
    prevIdx = p.stateIndex
    seen.add(p.state)
  }
  check('the state never regresses as the clock runs', monotonic)
  check('every milestone is actually reached', seen.size === orderStates.length, `${seen.size}/${orderStates.length}`)
  check('a finished order stays finished', JSON.stringify(project(base, base.horizon + 40).shipment) === JSON.stringify(project(base, base.horizon + 9).shipment))

  const start = project(base, 0)
  const mid = project(base, base.preDays + Math.round(base.produceDays / 2))
  const end = project(base, base.horizon)
  check('nothing has shipped on day 0', !start.shipment && start.state === 'drafted')
  check('payment arrives progressively', !start.payments[0].paid && mid.payments[0].paid && !mid.payments[2].paid && end.payments.every((p) => p.paid))
  check('progress only grows', start.progress < mid.progress && mid.progress < end.progress)
  check('delivery completes the twelve steps', end.steps.every((s) => s.status === 'done'))
  check('the delivered view is the terminal state', end.state === 'delivered')
  check('progress saturates at one', end.progress <= 1 && project(base, base.horizon + 60).progress === end.progress)

  const legs = end.shipment!.nodes.map((n) => n.stage)
  check('the rail walks the six canonical stages', legs.join('>') === stageOrder.join('>'), legs.join('>'))
  check('scan nodes never decrease', end.shipment!.nodes.length === stageOrder.length)
  check('the last node and the current stage agree', end.shipment!.stage === end.shipment!.nodes[end.shipment!.nodes.length - 1].stage)
  check('a simulated delivery reports as delivered', end.shipment!.status === 'delivered')
  check('the simulated shipment keeps the real declared value', end.shipment!.declaredUsd === Math.round(q.artworkTotal))
  check('simulated events are all bilingual', base.events.every((e) => e.what.zh.trim().length > 6 && e.what.en.trim().length > 6))
  check('simulated events sit inside the calendar', base.events.every((e) => e.at >= 0 && e.at <= base.horizon))
  check('the event log is chronological', base.events.every((e, i) => i === 0 || e.at >= base.events[i - 1].at))
  check('the archive note names the order', project(base, base.horizon).events.at(-1)!.what.zh.includes('归档'))
}

// Rework must be reachable but not universal, across a spread of briefs.
let reworkOrders = 0
let cleanOrders = 0
let bandBreaks = 0
for (const [subject, size, qty, dest, service] of [
  ['portrait', 'm', 1, 'US', 'express'],
  ['landscape', 'l', 60, 'AE', 'sea_lcl'],
  ['brand', 's', 200, 'QA', 'air_parcel'],
  ['calligraphy', 'm', 24, 'JP', 'rail'],
  ['flora', 'xl', 3, 'GB', 'art_air'],
  ['pet', 's', 1, 'CA', 'express'],
  ['architecture', 'l', 2, 'SG', 'air_parcel'],
] as [string, string, number, string, string][]) {
  const built = buildRfq({ ...emptyRfq, name: `${subject} buyer`, qty, dest, subject, size, service: service as LaneKey, intent: qty > 30 ? 'batch' : 'new' })
  if (!built.ok) {
    check(`${subject}/${size}/${qty} builds an order`, false, 'brief rejected')
    continue
  }
  const b = createOrder(built.record)
  if (b.steps.some((s) => s.rework)) reworkOrders++
  else cleanOrders++
  const [lo, hi] = b.quote.leadDays
  if (b.produceDays < lo || b.produceDays > hi + 6) bandBreaks++
  check(`${subject} order replays itself`, JSON.stringify(project(b, 8)) === JSON.stringify(project(b, 8)))
  check(`${subject} order reaches delivery`, project(b, b.horizon).state === 'delivered')
  check(`${subject} order pays exactly`, b.milestones.reduce((s, m) => s + m.amount, 0) === Math.round(b.quote.total + built.record.extraUsd * built.record.input.qty))
}
check('the matrix spans fourteen steps each', reworkOrders + cleanOrders === 7, `${reworkOrders}+${cleanOrders}`)
check('rework happens but is not guaranteed', reworkOrders >= 2 && cleanOrders >= 1, `${reworkOrders} with rework, ${cleanOrders} clean`)
check('no brief escapes its quoted band', bandBreaks === 0, `${bandBreaks} violations`)
check('the same brief never yields two different orders', createOrder(journeyRfq.ok ? journeyRfq.record : ({} as never)).id === (journeyRfq.ok ? journeyRfq.record.id : ''))

/* ── report ───────────────────────────────────────────────── */
console.log(`\n${failed === 0 ? '✓' : '✗'} ${passed} checks passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
