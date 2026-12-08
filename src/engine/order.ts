import { bi } from '../i18n/lang'
import type { Bi } from '../i18n/lang'
import { craftSteps } from '../data/content'
import type { StageKey } from '../data/content'
import { laneByKey } from '../data/logistics'
import type { ScanNode, Shipment, ShipmentStatus } from '../data/logistics'
import { studios } from '../data/inquiry'
import type { Studio } from '../data/inquiry'
import { estimateSpec } from './pricing'
import type { SpecResult } from './pricing'
import { craftBreakdown } from './craft'
import { requirementCost, routeStudios } from './inquiry'
import type { RfqInput, RfqRecord } from './inquiry'

/* ============================================================
   订单流水线 / Order lifecycle
   The site has always *described* this chain in prose. This module
   actually runs it, so a stakeholder can watch an enquiry become a
   delivered panel.

   Two rules hold it together:

   1. It is a pure projection, not a mutable state machine.
      `project(base, day)` recomputes the whole order from the enquiry
      and a day number. Nothing can regress, nothing can double-apply,
      and the same (base, day) always gives the same answer — the clock
      lives only in the UI.
   2. No number is invented here. The twelve steps contribute their
      hours and parallelism (engine/craft), the calendar comes from the
      quoted band (engine/pricing), the transit legs come from the lane
      table (data/logistics) and the money from the quote. The simulation
      replays what the calculators already promised.
   ============================================================ */

/** Ten milestones, in order. Terminal states are `delivered` and `cancelled`. */
export const orderStates = [
  'drafted',
  'quoted',
  'accepted',
  'proofing',
  'scheduled',
  'producing',
  'packed',
  'inTransit',
  'delivered',
] as const

export type OrderState = (typeof orderStates)[number]

export const stateLabel: Record<OrderState, Bi> = {
  drafted: bi('询盘已生成', 'Enquiry filed'),
  quoted: bi('工坊抢单中', 'Studios bidding'),
  accepted: bi('已接受并付定金', 'Accepted, deposit paid'),
  proofing: bi('出稿与人工复勾', 'Draft and hand refinement'),
  scheduled: bi('排产完成', 'Scheduled'),
  producing: bi('工序制作中', 'In production'),
  packed: bi('装框与一物一码', 'Framed and coded'),
  inTransit: bi('干线与清关', 'In transit'),
  delivered: bi('已签收并归档', 'Delivered and archived'),
}

/**
 * Which steps may run side by side. This is the decoupling claim from the
 * innovation section made executable: drying and dyeing can be farmed out,
 * soaking, fumigating, assembling and coating must not.
 */
const waves: { steps: number[]; parallel: boolean }[] = [
  { steps: [1], parallel: true },
  { steps: [2, 3], parallel: false },
  { steps: [4, 5, 6, 7], parallel: true },
  { steps: [8, 9], parallel: true },
  { steps: [10], parallel: false },
  { steps: [11, 12], parallel: false },
]

/** Steps where a first-pass failure is plausible: fine cutting, burning, relief. */
const reworkProne = [7, 8, 9, 10]

const HOURS_PER_DAY = 6

export interface Bid {
  studioKey: string
  price: number
  leadDays: number
  /** Share of this order the studio can actually absorb. */
  capacityFit: number
  /** How well the subject matches the studio's stated strengths. */
  strength: number
  won: boolean
  note: Bi
}

export interface Milestone {
  key: 'deposit' | 'progress' | 'balance'
  label: Bi
  share: number
  amount: number
  atDay: number
}

export interface StepPlan {
  n: string
  name: Bi
  studioKey: string
  from: number
  to: number
  hours: number
  crew: number
  parallel: boolean
  qc: Bi
  role: Bi
  /** Days added when this step's quality gate fails the first time. */
  rework: boolean
}

export interface OrderBase {
  id: string
  waybill: string
  createdAt: string
  buyer: string
  dest: string
  qty: number
  sizeKey: string
  subjectKey: string
  laneKey: ReturnType<typeof laneByKey>['key']
  quote: SpecResult
  horizon: number
  preDays: number
  packDays: number
  transitDays: number
  produceDays: number
  bids: Bid[]
  milestones: Milestone[]
  steps: StepPlan[]
  events: { at: number; what: Bi }[]
}

/* ── deterministic pseudo-randomness ───────────────────────
 * Seeded from the enquiry number, so the same order replays the same
 * trajectory: a demo that changes on refresh is a demo nobody trusts.
 */
function seedOf(id: string): () => number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round1 = (n: number) => Math.round(n * 10) / 10

/** `SV-2412-DE-7K3A` — same code as the enquiry, so one identity across the chain. */
export function waybillFor(rfq: RfqRecord): string {
  const at = new Date(rfq.createdAt)
  const stamp = `${String(at.getFullYear()).slice(2)}${String(at.getMonth() + 1).padStart(2, '0')}`
  const code = rfq.id.split('-').pop() ?? '0000'
  return `SV-${stamp}-${rfq.input.dest}-${code}`
}

export function createOrder(rfq: RfqRecord, at = new Date(rfq.createdAt)): OrderBase {
  const rand = seedOf(rfq.id)
  const spec: RfqInput = rfq.input
  const quote = estimateSpec({ ...spec, qty: Math.max(1, Math.round(spec.qty)) })
  const { addDays } = requirementCost(spec.musts)
  const routed = routeStudios(spec.subject, Math.max(1, Math.round(spec.qty)), spec.size)
  const lane = laneByKey(spec.service)

  /* Two calendars, deliberately kept apart because the site quotes them apart:
     the production band comes from engine/pricing (`leadDays`, which excludes
     line haul) and the transit band comes from the lane table. Adding them gives
     the door-to-door day, so the pipeline can never claim a delivery date the
     commission page did not price. */
  const [minLead, maxLead] = quote.leadDays
  const preDays = spec.rush ? 3 : 5
  const packDays = 2
  const transitDays = Math.round(lane.dayRange[0] + rand() * (lane.dayRange[1] - lane.dayRange[0]))

  /* Bids: a spread around the quoted unit price. The cheapest bidder is not
     automatically chosen — capacity and subject fit are scored too. */
  const bids: Bid[] = routed.map((s: Studio, i) => {
    const jitter = 0.9 + rand() * 0.22
    const capacityFit = Math.min(1, s.monthlyCapacity / Math.max(1, spec.qty))
    return {
      studioKey: s.key,
      price: Math.round(quote.unitArtwork * jitter),
      leadDays: Math.round((minLead + maxLead) / 2 * (0.88 + rand() * 0.3)),
      capacityFit: round1(capacityFit),
      strength: s.strengths.includes(spec.subject) ? 1 : 0.55,
      won: false,
      note: i === 0 ? bi('报价最接近工时成本', 'Closest to the labour cost') : bi('产能余量更大', 'More free capacity'),
    }
  })
  const scoreOf = (b: Bid) =>
    (b.price / Math.max(1, quote.unitArtwork)) * 0.5 +
    (b.leadDays / Math.max(1, maxLead)) * 0.3 +
    (1 - b.capacityFit) * 0.2 -
    b.strength * 0.12
  if (bids.length) bids.reduce((a, b) => (scoreOf(b) < scoreOf(a) ? b : a)).won = true

  const bd = craftBreakdown({
    subject: spec.subject,
    size: spec.size,
    tone: spec.tone,
    framing: spec.framing,
    qty: 1,
    dest: spec.dest,
    service: spec.service,
    rush: spec.rush,
    insurance: spec.insurance,
  })

  /* Hard floor: no schedule can beat the hours divided by the crew that actually
     has them. This is what makes the 工序解耦 claim measurable. */
  const crewOf = (parallel: boolean) => Math.max(1, parallel ? bids.length || 1 : 1)
  const hoursOf = (n: number) => bd.steps.find((x) => x.step.n === String(n))?.hours ?? craftSteps.find((s) => s.n === String(n))?.hours ?? 1
  const labourFloor = Math.ceil(
    waves.reduce((sum, w) => {
      const each = w.steps.map((n) => hoursOf(n) / (crewOf(w.parallel) * HOURS_PER_DAY))
      return sum + (w.parallel ? Math.max(...each) : each.reduce((a, b) => a + b, 0))
    }, 0),
  )
  const seededProduce = Math.round(minLead + rand() * Math.max(0, maxLead - minLead))
  const produceDays = Math.max(labourFloor, seededProduce, 6) + addDays
  const horizon = preDays + produceDays + packDays + transitDays

  /* Payment: 30 / 40 / 30 of the quoted total. Rounded to whole dollars first,
     then split with the remainder on the last leg, so the three legs add up to
     the invoice exactly instead of by rounding luck. */
  const total = Math.round(quote.total + rfq.extraUsd * Math.max(1, Math.round(spec.qty)))
  const packedAt = preDays + produceDays + packDays
  const deposit = Math.round(total * 0.3)
  const progress = Math.round(total * 0.4)
  const milestones: Milestone[] = [
    { key: 'deposit', label: bi('定金 30%', 'Deposit 30%'), share: 0.3, amount: deposit, atDay: 2 },
    { key: 'progress', label: bi('中期款 40%（首批过质检）', 'Progress 40% (first QC pass)'), share: 0.4, amount: progress, atDay: preDays + Math.round(produceDays * 0.55) },
    { key: 'balance', label: bi('尾款 30%（出厂前）', 'Balance 30% (before dispatch)'), share: 0.3, amount: total - deposit - progress, atDay: packedAt },
  ]

  /* Schedule. Wave duration is the *longest* member when the steps can be farmed
     out and the sum when they cannot — that difference is exactly the 工序解耦
     claim, and it is why 染色 and 剪贴 share a window here. Boundaries are taken
     from a running fraction of `produceDays`, so the plan fills the quoted
     calendar instead of drifting past it. */
  const waveDaysOf = (w: { steps: number[]; parallel: boolean }) => {
    const each = w.steps.map((n) => hoursOf(n) / (crewOf(w.parallel) * HOURS_PER_DAY))
    return w.parallel ? Math.max(...each) : each.reduce((a, b) => a + b, 0)
  }
  const weightSum = waves.reduce((s, w) => s + waveDaysOf(w), 0) || 1

  const steps: StepPlan[] = []
  let acc = 0
  for (const w of waves) {
    const from = preDays + Math.round(acc)
    acc += (waveDaysOf(w) / weightSum) * produceDays
    const to = Math.max(from + 1, preDays + Math.round(acc))
    let inner = from
    for (const n of w.steps) {
      const step = craftSteps.find((s) => s.n === String(n))!
      const share = w.parallel ? to : Math.min(to, inner + Math.max(1, Math.round(((to - from) * (hoursOf(n) / crewOf(false))) / (waveDaysOf(w) * HOURS_PER_DAY))))
      const rework = reworkProne.includes(n) && rand() < 0.34
      steps.push({
        n: step.n,
        name: step.name,
        studioKey: pickStudio(bids, step.packable, rand, n),
        from: w.parallel ? from : inner,
        to: share,
        hours: hoursOf(n),
        crew: crewOf(w.parallel),
        parallel: w.parallel,
        qc: step.qc,
        role: step.role,
        rework,
      })
      inner = share
    }
  }

  const events: { at: number; what: Bi }[] = [
    { at: 0, what: bi(`询盘 ${rfq.id} 生成，按工序包拆单`, `Enquiry ${rfq.id} filed and split into process packages`) },
    { at: 1, what: bi(`${bids.length} 家工坊收到工序包与产能占用`, `${bids.length} studios received the packages against booked capacity`) },
    { at: 2, what: bi('48 小时抢单截止，收到报价', 'Bidding closed, quotes received') },
    { at: 2, what: bi(`${winnerOf(bids)} 中标，定金 30% 到账`, `${winnerOf(bids)} awarded; deposit of 30% received`) },
    { at: 3, what: bi('限制色域转贴块图，人工复勾开始', 'Gamut-clamped application map, hand refinement starts') },
    { at: preDays - 1, what: bi('确认稿与色卡编号锁定', 'Draft and dye-card numbers locked') },
    { at: preDays, what: bi('排产表下发，各工序包进入工坊队列', 'Schedule issued; each package enters its studio queue') },
    ...steps.filter((s) => s.rework).map((s) => ({
      at: Math.max(preDays, s.to - 1),
      what: bi(
        `${s.name.zh}未过质检，退回返工 2 天`,
        `${s.name.en} failed its quality gate and returned for two days of rework`,
      ),
    })),
    { at: packedAt, what: bi('装框、一物一码、木架与湿度记录仪封箱', 'Framed, coded, crated and a humidity logger sealed in') },
    { at: packedAt, what: bi('尾款到账，出口报关文件提交', 'Balance received; export filing submitted') },
    { at: horizon, what: bi(`签收，溯源档案归档并生成翻单模板`, 'Delivered; provenance filed and a repeat template created') },
  ].sort((a, b) => a.at - b.at)

  return {
    id: rfq.id,
    waybill: waybillFor(rfq),
    createdAt: at.toISOString(),
    buyer: spec.name.trim() || spec.email.split('@')[0] || '—',
    dest: spec.dest,
    qty: Math.max(1, Math.round(spec.qty)),
    sizeKey: spec.size,
    subjectKey: spec.subject,
    laneKey: spec.service,
    quote,
    horizon,
    preDays,
    packDays,
    transitDays,
    produceDays,
    bids,
    milestones,
    steps,
    events,
  }
}

/** Sum of wave weights, used to stretch the schedule onto the quoted calendar. */
function winnerOf(bids: Bid[]): string {
  const w = bids.find((b) => b.won)
  return w ? (studios.find((s) => s.key === w.studioKey)?.name.zh ?? w.studioKey) : '—'
}

function pickStudio(bids: Bid[], packable: boolean, rand: () => number, n: number): string {
  const pool = bids.filter((b) => b.capacityFit > 0.2)
  if (!pool.length) return bids[0]?.studioKey ?? 'huaxian'
  if (!packable) return bids.find((b) => b.won)?.studioKey ?? pool[0].studioKey
  return pool[(n + Math.floor(rand() * pool.length)) % pool.length].studioKey
}

/* ── projection ──────────────────────────────────────────── */

export interface StepProgress extends StepPlan {
  status: 'pending' | 'active' | 'done' | 'reworking'
  pct: number
}

export interface OrderView {
  base: OrderBase
  day: number
  state: OrderState
  stateIndex: number
  steps: StepProgress[]
  payments: (Milestone & { paid: boolean })[]
  shipment?: Shipment
  shipmentStage?: StageKey
  events: { at: number; what: Bi; past: boolean }[]
  progress: number
  reworkDays: number
  studioLoad: { key: string; days: number }[]
  eta: string
}

const dayToIso = (base: OrderBase, day: number): string => {
  const d = new Date(base.createdAt)
  d.setUTCDate(d.getUTCDate() + day)
  return `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

/** The day each milestone is reached. Derived from the schedule, never typed twice. */
function stateAtDay(base: OrderBase): { state: OrderState; day: number }[] {
  const packedAt = base.horizon - base.transitDays
  return [
    { state: 'drafted', day: 0 },
    { state: 'quoted', day: 1 },
    { state: 'accepted', day: 2 },
    { state: 'proofing', day: 3 },
    { state: 'scheduled', day: Math.max(3, base.preDays - 1) },
    { state: 'producing', day: base.preDays },
    { state: 'packed', day: packedAt },
    { state: 'inTransit', day: packedAt + 1 },
    { state: 'delivered', day: base.horizon },
  ]
}

export function project(base: OrderBase, day: number): OrderView {
  const d = Math.max(0, Math.round(day))
  const packedAt = base.horizon - base.transitDays
  const legs = transitLegs(base)

  let state: OrderState = 'drafted'
  for (const m of stateAtDay(base)) if (d >= m.day) state = m.state

  const steps: StepProgress[] = base.steps.map((s) => {
    const span = Math.max(1, s.to - s.from)
    const raw = (d - s.from) / span
    const pct = Math.min(1, Math.max(0, raw))
    const status: StepProgress['status'] =
      pct >= 1 ? (s.rework && d < s.to + 1 ? 'reworking' : 'done') : pct > 0 ? 'active' : 'pending'
    return { ...s, pct, status }
  })

  const payments = base.milestones.map((m) => ({ ...m, paid: d >= m.atDay }))

  const shipment = d >= packedAt ? shipmentFor(base, d, legs) : undefined

  const done = steps.filter((s) => s.status === 'done' || s.status === 'reworking').length
  const transitDone = Math.min(legs.length, Math.max(0, d - packedAt))
  const progress = Math.min(1, (done / Math.max(1, steps.length)) * 0.6 + (transitDone / legs.length) * 0.4)

  const load = new Map<string, number>()
  for (const s of base.steps) load.set(s.studioKey, (load.get(s.studioKey) ?? 0) + (s.to - s.from))

  return {
    base,
    day: d,
    state,
    stateIndex: orderStates.indexOf(state),
    steps,
    payments,
    shipment,
    shipmentStage: shipment?.stage,
    events: base.events.map((e) => ({ ...e, past: d >= e.at })),
    progress,
    reworkDays: base.steps.filter((s) => s.rework).length * 2,
    studioLoad: [...load.entries()].map(([key, days]) => ({ key, days })).sort((a, b) => b.days - a.days),
    eta: dayToIso(base, base.horizon),
  }
}

interface Leg {
  stage: StageKey
  day: number
  place: string
  what: Bi
}

/** Six rail legs spread across the lane's own day range. */
function transitLegs(base: OrderBase): Leg[] {
  const lane = laneByKey(base.laneKey)
  const packedAt = base.horizon - base.transitDays
  const legs: Leg[] = [
    { stage: 'picked', day: packedAt, place: 'CN', what: bi('出厂交接，木架与记录仪上秤', 'Handed over at origin, weighed with crate and logger') },
    { stage: 'export', day: packedAt + 1, place: 'CTU', what: bi('出口报关放行，熏蒸证明附卷', 'Export cleared, fumigation certificate filed') },
    { stage: 'linehaul', day: packedAt + Math.round(base.transitDays * 0.45), place: '—', what: bi(`${lane.name.zh}离港`, `${lane.name.en} departed`) },
    { stage: 'importc', day: packedAt + Math.round(base.transitDays * 0.82), place: base.dest, what: bi('进口清关查验', 'Import clearance and inspection') },
    { stage: 'lastmile', day: base.horizon - 1, place: base.dest, what: bi('末端派送与上门安装', 'Last mile and on-site fitting') },
    { stage: 'delivered', day: base.horizon, place: base.dest, what: bi('签收，箱内湿度曲线导出交付', 'Signed; in-box humidity curve exported to the buyer') },
  ]
  return legs.map((l) => ({ ...l, day: Math.max(packedAt, Math.min(base.horizon, l.day)) }))
}

/**
 * Synthesised in the app's own Shipment shape, so the existing card renders a
 * simulated order with no special case. It is still labelled as simulated by the
 * caller — it must never be presented as a live carrier feed.
 */
function shipmentFor(base: OrderBase, day: number, legs: Leg[]): Shipment {
  const reached = legs.filter((l) => l.day <= day)
  const last = reached[reached.length - 1] ?? legs[0]
  const nodes: ScanNode[] = reached.map((l) => ({
    time: `${dayToIso(base, l.day)} D+${l.day}`,
    stage: l.stage,
    status: l.what,
    place: l.place,
  }))
  const status: ShipmentStatus =
    last.stage === 'delivered' ? 'delivered' : last.stage === 'importc' ? 'customs' : 'in_transit'
  return {
    no: base.waybill,
    carrierCode: 'SV',
    service: laneByKey(base.laneKey).name,
    lane: base.laneKey,
    origin: 'CTU',
    destCountry: base.dest,
    destCity: base.dest,
    contents: bi(`麦秆画定制 ${base.qty} 件`, `${base.qty} commissioned straw panels`),
    artworkId: base.id,
    chargeableKg: base.quote.chargeableKg,
    declaredUsd: Math.round(base.quote.artworkTotal),
    incoterm: 'CIP',
    hsCode: '以海关实际归类为准',
    stage: last.stage,
    status,
    eta: `D+${base.horizon}`,
    nodes: nodes.length ? nodes : [{ time: '—', stage: last.stage, status: last.what, place: last.place }],
  }
}

export function stageTone(s: OrderState): string {
  const i = orderStates.indexOf(s)
  return i >= orderStates.length - 1 ? 'pill-ok' : i <= 1 ? 'pill-neutral' : 'pill-gold'
}

export const simulateLabel = bi('模拟推进', 'Simulated')

export const simulateNote = bi(
  '这是本地演示：时钟、抢单、质检返工与运单节点都由页面按已有引擎推算，不连接任何外部系统。',
  'This is a local demo: the clock, the bidding, the rework and the scan nodes are all computed in the page from the engines already in this build. Nothing external is contacted.',
)

/** A ready-made order so the view works before anyone fills a form. */
export const demoRfqSeed: RfqInput = {
  name: 'Aria Boutique',
  email: 'buy@aria.example',
  buyerType: 'retail',
  intent: 'batch',
  subject: 'flora',
  size: 'm',
  tone: 'natural',
  framing: 'wood',
  qty: 12,
  dest: 'DE',
  service: 'art_air',
  rush: false,
  insurance: true,
  budget: 0,
  byDate: '',
  reference: '两张画廊实景图，色号限制在暖麦与墨绿',
  notes: '分两批交付，首批赶在春季展前。',
  musts: ['signed', 'certificate', 'logger'],
}
