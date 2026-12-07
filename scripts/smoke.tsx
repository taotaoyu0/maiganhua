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

  const comm = tryRender('CommissionPage', lang, () => createElement(CommissionPage, { onTrack: noop }))
  if (comm) {
    check(`commission: renders form (${lang})`, comm.includes('comm-form'))
    check(`commission: renders live price (${lang})`, comm.includes('price-value'))
    check(`commission: renders spec sheet (${lang})`, comm.includes('spec-sheet'))
    check(`commission: renders preview art (${lang})`, comm.includes('preview'))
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
const count = (h: string, re: RegExp) => (h.match(re) ?? []).length
check('same artwork count in both languages', count(zhHtml, /work-id/g) === count(enHtml, /work-id/g) && count(zhHtml, /work-id/g) > 0, `${count(zhHtml, /work-id/g)} vs ${count(enHtml, /work-id/g)}`)
check('same value pillars in both languages', count(zhHtml, /value-mark/g) === count(enHtml, /value-mark/g) && count(zhHtml, /value-mark/g) === 4)
check('same innovation entries in both languages', count(zhHtml, /inno-item/g) === count(enHtml, /inno-item/g) && count(zhHtml, /inno-item/g) === 6)
check('same craft steps in both languages', count(zhHtml, /craft-step/g) === count(enHtml, /craft-step/g) && count(zhHtml, /craft-step/g) === 12)
check('Chinese view keeps Chinese headings', zhHtml.includes('千年手艺'))
check('English view switches the headings', enHtml.includes('thousand-year craft'))

console.log(`\n${failed === 0 ? '✓' : '✗'} ${passed} checks passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
