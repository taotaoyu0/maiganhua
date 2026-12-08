import { bi } from '../i18n/lang'
import type { Bi, Lang } from '../i18n/lang'
import { buyerTypes, intents, requirements, studios } from '../data/inquiry'
import type { Studio } from '../data/inquiry'
import { countryList } from '../data/logistics'
import { framingOptions, sizeOptions, subjectOptions, toneOptions } from '../data/artworks'
import { estimateSpec } from './pricing'
import type { SpecInput } from './pricing'
import { landedCost } from './landed'

/* ============================================================
   询盘单 / Enquiry sheet
   Pure builders, so the same code path runs under Node checks and
   in the browser — and nothing leaves the device.
   ============================================================ */

export interface RfqInput extends SpecInput {
  name: string
  email: string
  buyerType: string
  intent: string
  /** 0 means "no target price given". */
  budget: number
  byDate: string
  reference: string
  notes: string
  musts: string[]
}

export interface RfqRecord {
  id: string
  createdAt: string
  input: RfqInput
  studioKeys: string[]
  extraUsd: number
  extraDays: number
  unit: number
  total: number
  leadDays: [number, number]
  landedUnit: number
  retail: number
  chargeableKg: number
}

export type RfqOutcome = { ok: true; record: RfqRecord } | { ok: false; errors: Bi[] }

export const emptyRfq: RfqInput = {
  name: '',
  email: '',
  buyerType: 'retail',
  intent: 'new',
  subject: 'flora',
  size: 'm',
  tone: 'natural',
  framing: 'wood',
  qty: 1,
  dest: 'DE',
  service: 'art_air',
  rush: false,
  insurance: true,
  budget: 0,
  byDate: '',
  reference: '',
  notes: '',
  musts: ['certificate'],
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const pick = (list: { key: string; label: Bi }[], key: string): Bi =>
  list.find((x) => x.key === key)?.label ?? bi('未指定', 'not specified')

/** Stable per-brief code: the same form filled twice yields one enquiry, not two. */
function briefCode(input: RfqInput): string {
  const seed = [input.name, input.email, input.intent, input.subject, input.size, input.qty, input.dest]
    .join('|')
    .toLowerCase()
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 4)
}

function stamp(d: Date): string {
  return `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function rfqId(input: RfqInput, at = new Date()): string {
  return `RFQ-${stamp(at)}-${briefCode(input)}`
}

/** Studios that can actually take this job: right subject, big enough, capacity for the batch. */
export function routeStudios(subjectKey: string, qty: number, sizeKey: string): Studio[] {
  const size = sizeOptions.find((s) => s.key === sizeKey) ?? sizeOptions[1]
  return studios
    .filter((s) => s.maxSideCm >= size.maxSideCm)
    .map((s) => {
      let score = 0
      if (s.strengths.includes(subjectKey)) score += 3
      score += s.monthlyCapacity >= qty ? 2 : -1
      score -= Math.abs(s.leadBias) / 10
      return { s, score }
    })
    .sort((a, b) => b.score - a.score || b.s.monthlyCapacity - a.s.monthlyCapacity)
    .slice(0, 3)
    .map((x) => x.s)
}

export function requirementCost(musts: string[]): { addUsd: number; addDays: number } {
  return requirements.reduce(
    (acc, r) => (musts.includes(r.key) ? { addUsd: acc.addUsd + r.addUsd, addDays: acc.addDays + r.addDays } : acc),
    { addUsd: 0, addDays: 0 },
  )
}

export function validateRfq(input: RfqInput): Bi[] {
  const errors: Bi[] = []
  if (!input.name.trim()) errors.push(bi('请填写姓名或机构名。', 'Give a name or organisation.'))
  if (input.email.trim() && !EMAIL.test(input.email.trim()))
    errors.push(bi('邮箱格式看起来不对。', 'That email address does not look right.'))
  if (!Number.isFinite(input.qty) || input.qty < 1 || input.qty > 2000)
    errors.push(bi('数量要在 1 到 2000 件之间。', 'Quantity must sit between 1 and 2000 pieces.'))
  if (!countryList.some((c) => c.code === input.dest))
    errors.push(bi('请选择有效的落地市场。', 'Pick a destination we can quote to.'))
  if (input.budget < 0) errors.push(bi('目标单价要么留空，要么大于 0。', 'Target price stays empty or above zero.'))
  if (input.qty >= 100 && input.intent === 'new')
    errors.push(
      bi(
        '上百件请改选「批量代工」，工坊才按工序包报价。',
        'For hundreds of pieces choose the batch option, or studios cannot bid by process package.',
      ),
    )
  return errors
}

export function buildRfq(input: RfqInput, at = new Date()): RfqOutcome {
  const errors = validateRfq(input)
  if (errors.length) return { ok: false, errors }

  const spec: SpecInput = {
    subject: input.subject,
    size: input.size,
    tone: input.tone,
    framing: input.framing,
    qty: Math.max(1, Math.round(input.qty)),
    dest: input.dest,
    service: input.service,
    rush: input.rush,
    insurance: input.insurance,
  }
  const quote = estimateSpec(spec)
  const { addUsd, addDays } = requirementCost(input.musts)
  const unit = quote.unitArtwork + addUsd
  const landed = landedCost({
    factoryUnit: unit,
    qty: spec.qty,
    dest: spec.dest,
    lane: spec.service,
    freightUnit: quote.freight / spec.qty,
    packUnit: quote.crating / spec.qty,
    insureUnit: quote.insurance / spec.qty,
    weightKg: quote.chargeableKg,
  })

  return {
    ok: true,
    record: {
      id: rfqId(input, at),
      createdAt: at.toISOString(),
      input: { ...input, musts: [...input.musts] },
      studioKeys: routeStudios(input.subject, spec.qty, input.size).map((s) => s.key),
      extraUsd: addUsd,
      extraDays: addDays,
      unit: Math.round(unit),
      total: Math.round(quote.artworkTotal + addUsd * spec.qty + quote.freight + quote.crating + quote.insurance),
      leadDays: [quote.leadDays[0] + addDays, quote.leadDays[1] + addDays],
      landedUnit: Math.round(landed.landedUnit),
      retail: Math.round(landed.retail),
      chargeableKg: quote.chargeableKg,
    },
  }
}

/** Plain text, so it pastes cleanly into an email, a sheet or a messaging app. */
export function rfqSummary(rec: RfqRecord, lang: Lang): string {
  const zh = lang === 'zh'
  const i = rec.input
  const adds = requirements.filter((r) => i.musts.includes(r.key)).map((r) => r.label[lang])
  const specLine = [
    pick(subjectOptions, i.subject)[lang],
    sizeOptions.find((s) => s.key === i.size)?.label ?? i.size,
    pick(toneOptions, i.tone)[lang],
    pick(framingOptions, i.framing)[lang],
  ].join(' / ')

  const lines = [
    zh ? `询盘编号 ${rec.id}` : `Enquiry ${rec.id}`,
    zh ? `联系 ${i.name}${i.email ? ` / ${i.email}` : ''}` : `Contact ${i.name}${i.email ? ` / ${i.email}` : ''}`,
    zh
      ? `身份 ${pick(buyerTypes, i.buyerType)[lang]} · 类型 ${pick(intents, i.intent)[lang]}`
      : `Buyer ${pick(buyerTypes, i.buyerType)[lang]} · request ${pick(intents, i.intent)[lang]}`,
    zh ? `规格 ${specLine} · ${i.qty} 件 · 发往 ${i.dest}` : `Spec ${specLine} · ${i.qty} pcs · to ${i.dest}`,
    zh
      ? `线路 ${i.service}${i.rush ? ' · 加急' : ''}${i.insurance ? ' · 已投保' : ''}`
      : `Lane ${i.service}${i.rush ? ' · rush' : ''}${i.insurance ? ' · insured' : ''}`,
    zh
      ? `参考报价 单件 ${rec.unit} 美元 · 整批 ${rec.total} 美元 · 工期 ${rec.leadDays[0]}–${rec.leadDays[1]} 天`
      : `Reference USD ${rec.unit} per piece · batch ${rec.total} · lead ${rec.leadDays[0]}–${rec.leadDays[1]} days`,
    zh
      ? `到手成本 ${rec.landedUnit} 美元每件 · 建议零售 ${rec.retail} 美元`
      : `Landed ${rec.landedUnit} USD per piece · suggested retail ${rec.retail} USD`,
    zh ? `交付必选 ${adds.length ? adds.join('、') : '无'}` : `Delivery requirements ${adds.length ? adds.join(', ') : 'none'}`,
    zh ? `建议派单 ${rec.studioKeys.join(' / ')}` : `Routed to ${rec.studioKeys.join(' / ')}`,
    zh ? `计费重量 ${rec.chargeableKg} 千克` : `Chargeable weight ${rec.chargeableKg} kg`,
  ]
  if (i.budget > 0) lines.push(zh ? `目标单价 ${i.budget} 美元` : `Target price USD ${i.budget}`)
  if (i.byDate) lines.push(zh ? `希望到货 ${i.byDate}` : `Needed by ${i.byDate}`)
  if (i.reference.trim()) lines.push(zh ? `参考素材 ${i.reference.trim()}` : `References ${i.reference.trim()}`)
  if (i.notes.trim()) lines.push(zh ? `补充说明 ${i.notes.trim()}` : `Notes ${i.notes.trim()}`)
  return lines.join('\n')
}

/* ── Device-local persistence ─────────────────────────────── */

export interface KvStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const RFQ_KEY = 'straw-voyage-rfq'

/** Degrades to a no-op store under SSR or in private mode; never throws. */
function browserStore(): KvStore {
  try {
    if (typeof localStorage === 'undefined') throw new Error('no storage')
    return localStorage
  } catch {
    return { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }
  }
}

export function loadRfqs(store: KvStore = browserStore()): RfqRecord[] {
  const raw = store.getItem(RFQ_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed.filter((r) => r && typeof r.id === 'string') as RfqRecord[]) : []
  } catch {
    return []
  }
}

export function saveRfq(rec: RfqRecord, store: KvStore = browserStore()): RfqRecord[] {
  const next = [rec, ...loadRfqs(store).filter((r) => r.id !== rec.id)].slice(0, 12)
  try {
    store.setItem(RFQ_KEY, JSON.stringify(next))
  } catch {
    /* quota or privacy mode — the sheet still renders, it simply is not kept */
  }
  return next
}

export function removeRfq(id: string, store: KvStore = browserStore()): RfqRecord[] {
  const next = loadRfqs(store).filter((r) => r.id !== id)
  try {
    store.setItem(RFQ_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  return next
}

export function clearRfqs(store: KvStore = browserStore()): void {
  try {
    store.removeItem(RFQ_KEY)
  } catch {
    /* ignore */
  }
}
