/**
 * Server-render smoke test: proves every component mounts without throwing,
 * that both language paths produce copy, and that the procedural SVG never
 * emits NaN coordinates (the failure mode of the patch generators).
 *
 * Run: npm run smoke
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import type { ReactElement } from 'react'
import App from '../src/App'
import StrawArt from '../src/components/StrawArt'
import TrackPage from '../src/components/TrackPage'
import CommissionPage from '../src/components/CommissionPage'
import CasePage from '../src/components/CasePage'
import RfqPage from '../src/components/RfqPage'
import LandedPage from '../src/components/LandedPage'
import OrderPage from '../src/components/OrderPage'
import { buildRfq, emptyRfq } from '../src/engine/inquiry'
import type { RfqRecord } from '../src/engine/inquiry'
import { LanguageProvider } from '../src/i18n/lang'
import { artworks } from '../src/data/artworks'

let failed = 0
let passed = 0

function check(name: string, cond: boolean, detail = '') {
  if (cond) passed++
  else {
    failed++
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const count = (h: string, re: RegExp) => (h.match(re) ?? []).length

// LanguageProvider hydrates its initial choice from storage; shim it per render.
function withLang<T>(lang: 'zh' | 'en', node: () => T): string {
  const store = new Map<string, string>([['straw-voyage-lang', lang]])
  ;(globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  }
  return renderToStaticMarkup(createElement(LanguageProvider, null, node()))
}

const noop = () => {}
const noop2 = (_x: unknown) => {}

// Bind the label to the pill itself — a stray "Demo data" elsewhere on the page
// must not satisfy the provenance assertion.
const demoPill = (lang: 'zh' | 'en') => `class="pill pill-neutral">${lang === 'zh' ? '演示数据' : 'Demo data'}<`

function tryRender(name: string, lang: 'zh' | 'en', node: () => ReactElement): string {
  try {
    return withLang(lang, node)
  } catch (e) {
    check(`${name} renders (${lang})`, false, e instanceof Error ? `${e.message} | ${e.stack?.split('\n')[1]?.trim()}` : String(e))
    return ''
  }
}

console.log('\nHome view / 首页')

for (const lang of ['zh', 'en'] as const) {
  const html = tryRender('App', lang, () => createElement(App))
  if (!html) continue
  check(`home: substantial output (${lang})`, html.length > 6000, `${html.length} chars`)
  check(`${lang}: no literal undefined`, !html.includes('undefined'))
  check(`${lang}: no NaN`, !html.includes('NaN'))
  check(`${lang}: hero headline present`, lang === 'zh' ? html.includes('一根麦秆') : html.includes('crossing oceans'))
  check(`${lang}: background section`, lang === 'zh' ? html.includes('千年手艺') : html.includes('thousand-year craft'))
  check(`${lang}: pain points`, lang === 'zh' ? html.includes('四个断点') : html.includes('Four breaks'))
  check(`${lang}: showcase cards`, html.includes('work-id'))
  check(`${lang}: value pillars`, html.includes('value-mark'))
  check(`${lang}: innovation list`, html.includes('inno-item'))
  check(`${lang}: craft steps`, html.includes('craft-step'))
  check(`${lang}: assistant docked`, lang === 'zh' ? html.includes('麦麦') : html.includes('Maimai'))
  check(`${lang}: footer disclaimer`, lang === 'zh' ? html.includes('原型演示') : /not a live service/i.test(html))
}

console.log('\nFeature pages / 功能页')

for (const lang of ['zh', 'en'] as const) {
  const track = tryRender('TrackPage', lang, () => createElement(TrackPage, { initial: '', onAsk: noop }))
  if (track) {
    check(`track: renders shipment cards (${lang})`, track.includes('ship-no'))
    check(`track: renders stage rail (${lang})`, track.includes('ship-stages'))
    check(`track: renders scan history (${lang})`, track.includes('ship-nodes'))
    check(`track: renders freight estimator (${lang})`, track.includes('quote-total'))
    check(`track: renders lane table (${lang})`, track.includes('lane-table'))
    check(`track: renders customs checklist (${lang})`, track.includes('check-list'))
    // The landing state shows compact previews, which deliberately drop the humidity log.
    check(`track: compact previews hide the humidity log (${lang})`, !track.includes('humid-svg'))
    check(`${lang}: track page has no NaN`, !track.includes('NaN'))
  }

  const comm = tryRender('CommissionPage', lang, () => createElement(CommissionPage, { onTrack: noop, onRfq: noop2, onLanded: noop2 }))
  check(`commission: renders substantive markup (${lang})`, comm.length > 2000, `${comm.length} bytes`)
  if (comm) {
    check(`commission: renders form (${lang})`, comm.includes('comm-form'))
    check(`commission: renders live price (${lang})`, comm.includes('price-value'))
    check(`commission: renders spec sheet (${lang})`, comm.includes('spec-sheet'))
    check(`commission: renders preview art (${lang})`, comm.includes('preview'))
    // The quote panel must disclose where its numbers came from, and an
    // unconfigured backend must never be dressed up as a live one.
    check(`commission: quote carries exactly one provenance pill (${lang})`, count(comm, /class="pill pill-neutral"/g) === 1)
    check(`commission: offline quote never claims live (${lang})`, count(comm, /class="pill pill-ok"/g) === 0)
    check(`commission: the provenance pill itself reads as demo data (${lang})`, comm.includes(demoPill(lang)))
    check(`commission: states the offline promise (${lang})`, lang === 'zh' ? comm.includes('断网可用') : comm.includes('works offline'))
    check(`${lang}: commission has no NaN`, !comm.includes('NaN'))
  }
}

// A tracking number handed in from the assistant must surface that exact shipment.
const seeded = tryRender('TrackPage', 'zh', () =>
  createElement(TrackPage, { initial: 'SV-2408-DE-0347', onAsk: noop }),
)
check('preseeded number shows its shipment', seeded.includes('SV-2408-DE-0347'))
check('preseeded shipment shows Cologne clearance state', seeded.includes('清关中') || seeded.includes('进口清关'))
check('full (non-compact) card renders the humidity log', seeded.includes('humid-svg'))
check('full card renders the scan timeline', seeded.includes('ship-nodes'))
check('full card renders stage rail labels', seeded.includes('ship-stage-label'))
const bad = tryRender('TrackPage', 'zh', () => createElement(TrackPage, { initial: 'SV-0000-XX-9999', onAsk: noop }))
check('unknown number shows the not-found notice', bad.includes('未查询到该单号'))

console.log('\nDeeper sections / 深化区块')

for (const lang of ['zh', 'en'] as const) {
  const html = tryRender('App', lang, () => createElement(App))
  if (!html) continue
  check(`home: quantified break bars (${lang})`, html.includes('bar-row') && html.includes('pain-headline'))
  check(`home: each break has a takeaway (${lang})`, count(html, /pain-take-label/g) === 4, String(count(html, /pain-take-label/g)))
  check(`home: value indicators are wired (${lang})`, html.includes('value-caret'))
  check(`home: attribution stack renders (${lang})`, html.includes('stack-seg') && html.includes('ledger-notes'))
  check(`home: craft hours panel renders (${lang})`, html.includes('craft-hours') && html.includes('craft-pool'))
  check(`home: every step reports hand hours (${lang})`, count(html, /craft-hours/g) === 12, String(count(html, /craft-hours/g)))
  check(`home: quality gates are shown (${lang})`, count(html, /craft-qc/g) === 12)
  check(`home: case links are on every card (${lang})`, count(html, /work-foot/g) === artworks.length, String(count(html, /work-foot/g)))
  check(`home: no NaN in the new bars (${lang})`, !/width:\s*NaN%/.test(html))
}

console.log('\nCase detail / 案例详情')

for (const a of artworks) {
  const html = tryRender('CasePage', 'zh', () =>
    createElement(CasePage, { id: a.id, onBack: noop, onOpenCase: noop, onRfq: noop2, onLanded: noop2, onTrack: noop }),
  )
  if (!html) continue
  check(`case ${a.id}: renders the title`, html.includes(a.title.zh))
  check(`case ${a.id}: shows the brief`, html.includes('case-brief'))
  check(`case ${a.id}: shows craft parameters`, count(html, /case-specs/) > 0 && html.includes(a.constraints[0].value.zh))
  check(`case ${a.id}: shows the timeline`, count(html, /case-timeline/) > 0 && count(html, /ct-at/g) === a.timeline.length, String(count(html, /ct-at/g)))
  check(`case ${a.id}: shows outcomes`, count(html, /class="outcome"/g) === a.outcome.length, String(count(html, /class="outcome"/g)))
  check(`case ${a.id}: lists the steps that mattered`, count(html, /case-step-n/g) === a.steps.length, String(count(html, /case-step-n/g)))
  check(`case ${a.id}: renders variation art`, count(html, /case-var"/g) === 3, String(count(html, /case-var"/g)))
  check(`case ${a.id}: offers both follow-up actions`, html.includes('按这个规格询价') && html.includes('算一下到手价'))
  check(`case ${a.id}: no undefined`, !html.includes('undefined'))
  check(`case ${a.id}: no NaN`, !html.includes('NaN'))
}

const enCase = tryRender('CasePage', 'en', () =>
  createElement(CasePage, { id: 'SV-0142', onBack: noop, onOpenCase: noop, onRfq: noop2, onLanded: noop2, onTrack: noop }),
)
check('case page switches the main heading', enCase.includes('Caravan in the Dunes'))
check('case page keeps the counter-language heading', enCase.includes('沙漠驼铃'))
check('case page renders English specs', enCase.includes('Honeycomb board'))
const linkedCase = tryRender('CasePage', 'zh', () =>
  createElement(CasePage, { id: 'SV-0347', onBack: noop, onOpenCase: noop, onRfq: noop2, onLanded: noop2, onTrack: noop }),
)
check('a shipped case links its waybill', linkedCase.includes('SV-2408-DE-0347') && linkedCase.includes('对应运单'))
check('a case with no waybill hides the block', !tryRender('CasePage', 'zh', () => createElement(CasePage, { id: 'SV-0371', onBack: noop, onOpenCase: noop, onRfq: noop2, onLanded: noop2, onTrack: noop })).includes('对应运单'))
const fallbackCase = tryRender('CasePage', 'zh', () =>
  createElement(CasePage, { id: 'NOPE', onBack: noop, onOpenCase: noop, onRfq: noop2, onLanded: noop2, onTrack: noop }),
)
check('an unknown case id still renders something', fallbackCase.length > 4000 && fallbackCase.includes('case-brief'))

console.log('\nEnquiry & landed pages / 询盘与到手价')

for (const lang of ['zh', 'en'] as const) {
  const rfq = tryRender('RfqPage', lang, () => createElement(RfqPage, { onLanded: noop2, onOrder: noop2, onAsk: noop }))
  check(`rfq: renders substantive markup (${lang})`, rfq.length > 2000, `${rfq.length} bytes`)
  if (rfq) {
    check(`rfq: renders the form (${lang})`, rfq.includes('rfq-form'))
    check(`rfq: asks who is asking (${lang})`, lang === 'zh' ? rfq.includes('买手店') : rfq.includes('Concept store'))
    check(`rfq: renders live reference price (${lang})`, rfq.includes('price-value'))
    check(`rfq: quote carries exactly one provenance pill (${lang})`, count(rfq, /class="pill pill-neutral"/g) === 1)
    check(`rfq: offline quote never claims live (${lang})`, count(rfq, /class="pill pill-ok"/g) === 0)
    check(`rfq: the provenance pill itself reads as demo data (${lang})`, rfq.includes(demoPill(lang)))
    check(`rfq: states the offline promise (${lang})`, lang === 'zh' ? rfq.includes('断网可用') : rfq.includes('works offline'))
    check(`rfq: renders the requirement list (${lang})`, count(rfq, /class="must /g) === 6 || count(rfq, /must on/g) > 0)
    check(`rfq: routes to studios (${lang})`, rfq.includes('route-list'))
    check(`rfq: shows the follow-up flow (${lang})`, rfq.includes('rfq-flow'))
    check(`rfq: no sheet before submit (${lang})`, !rfq.includes('rfq-sheet'))
    check(`rfq: reports an empty saved list (${lang})`, rfq.includes('这台设备上还没有保存过询盘') || rfq.includes('No enquiries saved'))
    check(`rfq: no undefined (${lang})`, !rfq.includes('undefined'))
    check(`rfq: no NaN (${lang})`, !rfq.includes('NaN'))
  }

  const landedHtml = tryRender('LandedPage', lang, () => createElement(LandedPage, { onRfq: noop, onTrack: noop }))
  check(`landed: renders substantive markup (${lang})`, landedHtml.length > 2000, `${landedHtml.length} bytes`)
  if (landedHtml) {
    check(`landed: renders the breakdown (${lang})`, landedHtml.includes('quote-lines'))
    check(`landed: renders the cost stack (${lang})`, landedHtml.includes('landed-stack') && landedHtml.includes('stack-seg'))
    check(`landed: compares against wholesale (${lang})`, landedHtml.includes('landed-vs') && count(landedHtml, /vs-row/g) === 2)
    check(`landed: shows sliders (${lang})`, count(landedHtml, /type="range"/g) >= 5, String(count(landedHtml, /type="range"/g)))
    check(`landed: warns about plant paperwork (${lang})`, landedHtml.includes('熏蒸') || landedHtml.includes('fumigation') || landedHtml.includes('plant'))
    check(`landed: carries the tax disclaimer (${lang})`, landedHtml.includes('海关归类') || landedHtml.includes('Customs classification'))
    check(`landed: no NaN (${lang})`, !landedHtml.includes('NaN'))
    check(`landed: no undefined (${lang})`, !landedHtml.includes('undefined'))
  }
}

const prefilled = tryRender('LandedPage', 'zh', () =>
  createElement(LandedPage, { prefill: { factoryUnit: 2400, qty: 3, dest: 'JP', lane: 'express' }, onRfq: noop, onTrack: noop }),
)
check('landed page honours a prefilled case basis', prefilled.includes('2400') && prefilled.includes('日本') && !prefilled.includes('NaN'))

// Every interactive page must render substantive markup on its own — the per-page
// loops below guard with `if (html)`, so this is what stops a blank render hiding.
for (const [name, html] of [
  ['RfqPage', tryRender('RfqPage', 'zh', () => createElement(RfqPage, { onLanded: noop2, onOrder: noop2, onAsk: noop }))],
  ['LandedPage', tryRender('LandedPage', 'zh', () => createElement(LandedPage, { onRfq: noop, onTrack: noop }))],
  ['CasePage', tryRender('CasePage', 'zh', () => createElement(CasePage, { id: 'SV-0198', onBack: noop, onOpenCase: noop, onRfq: noop2, onLanded: noop2, onTrack: noop }))],
  ['OrderPage', tryRender('OrderPage', 'zh', () => createElement(OrderPage, { onRfq: noop, onTrack: noop, onAsk: noop }))],
] as [string, string][]) {
  check(`${name} renders substantive markup`, html.length > 2000, `${html.length} bytes`)
}

console.log('\nOrder pipeline / 订单流水线')

for (const lang of ['zh', 'en'] as const) {
  const html = tryRender('OrderPage', lang, () => createElement(OrderPage, { onRfq: noop, onTrack: noop, onAsk: noop }))
  const full = html.length > 2000
  // A blank render must fail loudly; silently skipping hides SSR bugs entirely.
  check(`order: renders a full page (${lang})`, full, `${html.length} bytes`)
  if (!full) continue
  check(`order: renders on the server without a clock (${lang})`, html.includes('ord-gantt'))
  check(`order: shows all nine milestones (${lang})`, count(html, /ord-rail-item/g) === 9, String(count(html, /ord-rail-item/g)))
  check(`order: schedules all twelve steps (${lang})`, count(html, /class="ord-row /g) === 12, String(count(html, /class="ord-row /g)))
  // Rows carry a className when they won, so match `<tr` rather than `<tr>`.
  check(`order: lists the studios that bid (${lang})`, count(html, /<tr/g) >= 3 && html.includes('ord-bids'), String(count(html, /<tr/g)))
  check(`order: shows three payment legs (${lang})`, count(html, /ord-pay-label/g) === 3, String(count(html, /ord-pay-label/g)))
  check(`order: starts unshipped (${lang})`, !html.includes('ord-ship'), 'a waybill appeared on day 0')
  check(`order: starts at day zero (${lang})`, html.includes('D+0'))
  check(`order: carries the simulated badge (${lang})`, html.includes('模拟推进') === (lang === 'zh') && html.includes('pill'))
  check(`order: no NaN (${lang})`, !html.includes('NaN'))
  check(`order: no undefined (${lang})`, !html.includes('undefined'))
  check(`order: placeholders are all filled (${lang})`, !/\{\w+\}/.test(html), (html.match(/\{\w+\}/g) ?? []).join(','))
  check(`order: the log renders events (${lang})`, count(html, /ord-log-at/g) >= 9, String(count(html, /ord-log-at/g)))
}

const orderCase = (buildRfq({ ...emptyRfq, name: 'Halcyon Hotel', email: 'f&b@halcyon.example', qty: 8, dest: 'AE', subject: 'architecture', size: 'l', service: 'sea_lcl', intent: 'new', musts: ['certificate', 'install'] }) as { ok: true; record: RfqRecord }).record
const seededHtml = tryRender('OrderPage', 'zh', () =>
  createElement(OrderPage, { seed: orderCase, onRfq: noop, onTrack: noop, onAsk: noop }),
)
check('order page honours a supplied enquiry', seededHtml.includes(orderCase.id) && seededHtml.includes('SV-') && !seededHtml.includes('NaN'))
check('order page shows the waybill code', new RegExp(`SV-\\d{4}-AE-${orderCase.id.split('-').pop()}`).test(seededHtml), orderCase.id)

console.log('\nProcedural art / 程序化图案')

for (const a of artworks) {
  let svg = ''
  try {
    svg = renderToStaticMarkup(createElement(StrawArt, { motif: a.motif, palette: a.palette, ratio: a.ratio, seed: 4 }))
  } catch (e) {
    check(`motif "${a.motif}" renders`, false, e instanceof Error ? e.message : String(e))
    continue
  }
  check(`motif "${a.motif}" has patches`, svg.includes('<polygon'))
  check(`${a.motif}: no NaN points`, !svg.includes('NaN'))
  check(`${a.motif}: no Infinity`, !svg.includes('Infinity'))
  const all = [...svg.matchAll(/points="([^"]+)"/g)].map((m) => m[1].trim().split(/\s+/))
  // Ribbon patches live in the 0..1 scaled group; silhouette pieces are drawn in pixel space.
  const patches = all.filter((p) => p.every((c) => Math.max(...c.split(',').map(Number)) < 2))
  check(`motif "${a.motif}" lays ribbon patches`, patches.length > 0, `${patches.length}`)
  check(`${a.motif}: every patch is a quad`, patches.every((p) => p.length === 4), `sizes ${patches.slice(0, 5).map((p) => p.length)}`)
  check(`${a.motif}: produces enough patches`, patches.length > 40, `${patches.length}`)
  check(`${a.motif}: every silhouette is a closed polygon`, all.every((p) => p.length >= 4))

  // Refinement is a checked property, not a claim: a continuous tonal ramp, more than
  // one layer drawn per ribbon, and one group-level relief over the cut pieces.
  const colours = new Set([...svg.matchAll(/fill="(#[0-9a-fA-F]{3,8}|rgb\([^)]+\))"/g)].map((m) => m[1].toLowerCase()))
  const polys = (svg.match(/<polygon/g) ?? []).length
  check(`${a.motif}: interpolates a tonal ramp, not three flats`, colours.size > 40, `${colours.size} distinct fills`)
  check(`${a.motif}: layers each ribbon`, polys > 250, `${polys} polygons`)
  check(`${a.motif}: lifts the cut pieces with one relief pass`, svg.includes('feDropShadow'))
  check(`${a.motif}: shows substrate fibre and a vignette`, svg.includes('Q 6.5 0 13 3.4') && svg.includes('vignette-'))
  check(`${a.motif}: is mounted with three rules`, (svg.match(/<rect[^>]*stroke="/g) ?? []).length === 3, String((svg.match(/<rect[^>]*stroke="/g) ?? []).length))
  // Coordinates must stay inside the viewBox, otherwise the composition clips.
  const nums = [...svg.matchAll(/points="([^"]+)"/g)].flatMap((m) =>
    m[1].trim().split(/\s+/).flatMap((p) => p.split(',').map(Number)),
  )
  check(`${a.motif}: coordinates finite`, nums.every(Number.isFinite), 'non-finite coordinate')
  check(`${a.motif}: coordinates in canvas`, nums.every((n) => n > -60 && n < 460), `range ${Math.min(...nums).toFixed(1)}..${Math.max(...nums).toFixed(1)}`)
}

for (const ratio of [0.6, 0.75, 1, 1.36, 3]) {
  const svg = renderToStaticMarkup(
    createElement(StrawArt, { motif: 'geometric', palette: ['#c9a25e', '#8c5f2c', '#f0dfbd'], ratio, seed: 8 }),
  )
  check(`ratio ${ratio} renders clean`, !svg.includes('NaN') && svg.includes('<polygon'))
}

console.log('\nCross-language parity / 双语对等')

const zhHtml = withLang('zh', () => createElement(App))
const enHtml = withLang('en', () => createElement(App))
check('same artwork count in both languages', count(zhHtml, /work-id/g) === count(enHtml, /work-id/g) && count(zhHtml, /work-id/g) === artworks.length, `${count(zhHtml, /work-id/g)} vs ${count(enHtml, /work-id/g)}`)
check('same attribution segments in both languages', count(zhHtml, /stack-seg/g) === count(enHtml, /stack-seg/g) && count(zhHtml, /stack-seg/g) > 0, `${count(zhHtml, /stack-seg/g)} vs ${count(enHtml, /stack-seg/g)}`)
check('same quantified bars in both languages', count(zhHtml, /bar-row/g) === count(enHtml, /bar-row/g) && count(zhHtml, /bar-row/g) > 0, `${count(zhHtml, /bar-row/g)} vs ${count(enHtml, /bar-row/g)}`)
check('same craft hours rows in both languages', count(zhHtml, /craft-hours/g) === count(enHtml, /craft-hours/g) && count(zhHtml, /craft-hours/g) === 12)
check('same value pillars in both languages', count(zhHtml, /value-mark/g) === count(enHtml, /value-mark/g) && count(zhHtml, /value-mark/g) === 4)
check('same innovation entries in both languages', count(zhHtml, /inno-item/g) === count(enHtml, /inno-item/g) && count(zhHtml, /inno-item/g) === 6)
check('same craft steps in both languages', count(zhHtml, /craft-step/g) === count(enHtml, /craft-step/g) && count(zhHtml, /craft-step/g) === 12)
check('Chinese view keeps Chinese headings', zhHtml.includes('千年手艺'))
check('English view switches the headings', enHtml.includes('thousand-year craft'))

console.log(`\n${failed === 0 ? '✓' : '✗'} ${passed} checks passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
