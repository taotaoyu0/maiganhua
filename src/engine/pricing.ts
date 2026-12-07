import { framingOptions, sizeOptions, subjectOptions, toneOptions } from '../data/artworks'
import { estimateFreight, laneByKey, volumetricKg } from '../data/logistics'
import type { LaneKey } from '../data/logistics'

export interface SpecInput {
  subject: string
  size: string
  tone: string
  framing: string
  qty: number
  dest: string
  service: LaneKey
  rush: boolean
  insurance: boolean
}

export interface SpecResult {
  unitArtwork: number
  artworkTotal: number
  discount: number
  freight: number
  crating: number
  insurance: number
  total: number
  chargeableKg: number
  leadDays: [number, number]
  volumeDiscountLabel: string
  humiditySafe: boolean
}

/** Thickness drives volumetric weight far more than actual weight — a framed panel is mostly air. */
const thicknessByFraming: Record<string, number> = { none: 1.5, wood: 5, float: 6, case: 12 }

const MATERIAL_KG_PER_M2 = 7

export function volumeDiscount(qty: number): number {
  if (qty >= 120) return 0.18
  if (qty >= 60) return 0.14
  if (qty >= 30) return 0.1
  if (qty >= 10) return 0.06
  return 0
}

export function estimateSpec(input: SpecInput): SpecResult {
  const size = sizeOptions.find((s) => s.key === input.size) ?? sizeOptions[1]
  const subject = subjectOptions.find((s) => s.key === input.subject) ?? subjectOptions[0]
  const tone = toneOptions.find((t) => t.key === input.tone) ?? toneOptions[0]
  const framing = framingOptions.find((f) => f.key === input.framing) ?? framingOptions[1]
  const qty = Math.max(1, Math.round(input.qty))

  const unitArtwork = Math.round(
    (size.basePrice * subject.multiplier * tone.multiplier + framing.price) / 5,
  ) * 5

  const discount = volumeDiscount(qty)
  const artworkTotal = Math.round(unitArtwork * qty * (1 - discount))

  const kgEach = Math.max(
    volumetricKg(size.area, thicknessByFraming[input.framing] ?? 5),
    size.area * MATERIAL_KG_PER_M2,
  )
  const chargeableKg = Math.round(kgEach * qty * 10) / 10

  const quote = estimateFreight({
    lane: input.service,
    country: input.dest,
    weightKg: chargeableKg,
    artPack: input.framing !== 'none',
  })

  const crating = Math.round(size.area * qty * 90 * (input.framing === 'none' ? 0.35 : 1))
  const insurance = input.insurance ? Math.round(artworkTotal * 0.03) : 0

  const baseDays = size.baseDays + subject.days
  const rushDays = input.rush ? Math.round(baseDays * 0.7) : baseDays
  const qtyDays = qty > 1 ? Math.round(Math.sqrt(qty) * 2.2) : 0
  const min = rushDays + qtyDays
  const max = Math.round(min * 1.45) + (input.service === 'sea_lcl' ? 20 : 0)

  return {
    unitArtwork,
    artworkTotal,
    discount,
    freight: quote.total,
    crating,
    insurance,
    total: artworkTotal + quote.total + crating + insurance,
    chargeableKg,
    leadDays: [min, max],
    volumeDiscountLabel: discount ? `-${Math.round(discount * 100)}%` : '—',
    humiditySafe: laneByKey(input.service).humidityControlled,
  }
}

/** Quick one-line estimate used by the assistant when a buyer only gives a size. */
export function roughEstimate(areaLabel: string, dest: string): SpecResult | null {
  const match = sizeOptions.find((s) => s.label.replace(/\s/g, '') === areaLabel.replace(/\s/g, ''))
  const preset = sizeOptions.find((s) => s.key === areaLabel)
  const chosen = match ?? preset
  if (!chosen) return null
  return estimateSpec({
    subject: 'flora',
    size: chosen.key,
    tone: 'natural',
    framing: 'wood',
    qty: 1,
    dest,
    service: 'art_air',
    rush: false,
    insurance: false,
  })
}
