import { craftSteps } from '../data/content'
import type { CraftStep } from '../data/content'
import { framingOptions, sizeOptions, subjectOptions } from '../data/artworks'
import { estimateSpec } from './pricing'
import type { SpecInput } from './pricing'

/* ============================================================
   工序 → 报价 的联动
   The price a buyer sees is decomposed from these twelve
   hand-hours instead of being invented per quote, so the
   process section and the commission page cannot disagree.
   ============================================================ */

/** Studio hour rate paid to the maker, USD. Demo basis. */
export const LABOR_USD_PER_HOUR = 9.5

/** Straw, dye, substrate and adhesive per square metre, USD. Demo basis. */
export const MATERIAL_USD_PER_M2 = 42

/**
 * Hours per panel scale with area, but not proportionally: a larger panel keeps
 * the same stalks and the same detail vocabulary, so time per square metre falls.
 */
const sizeHourFactor: Record<string, number> = { s: 0.36, m: 1, l: 2.25, xl: 4.4 }

export const sizeHours = (sizeKey: string): number => sizeHourFactor[sizeKey] ?? 1

export interface CraftStepCost {
  step: CraftStep
  hours: number
  cost: number
  /** Share of the labour pool, 0..1. */
  share: number
}

export interface CraftBreakdown {
  steps: CraftStepCost[]
  totalHours: number
  labor: number
  material: number
  overhead: number
  framing: number
  /** The unit price this reconciles against — straight from the pricing engine. */
  unit: number
  perHour: number
  packableCount: number
  heaviest: CraftStepCost
  /** Hours if one bench did everything in order. */
  serialHours: number
  /** Hours once the packable steps are spread across studios. */
  parallelHours: number
}

/**
 * Hours for one step at a given size and subject. `subjectWeight` decides how
 * much of a subject's extra complexity lands here: soaking is throughput and
 * ignores the brief, pyrography is the brief.
 */
export function stepHours(step: CraftStep, sizeKey: string, subjectKey: string): number {
  const subject = subjectOptions.find((s) => s.key === subjectKey) ?? subjectOptions[0]
  const scaled = step.hours * (1 + (subject.multiplier - 1) * step.subjectWeight)
  return Math.round(scaled * sizeHours(sizeKey) * 10) / 10
}

export function craftBreakdown(input: SpecInput): CraftBreakdown {
  const size = sizeOptions.find((s) => s.key === input.size) ?? sizeOptions[1]
  const framing = framingOptions.find((f) => f.key === input.framing) ?? framingOptions[1]

  const steps = craftSteps.map((step) => ({ step, hours: stepHours(step, input.size, input.subject) }))
  const totalHours = Math.round(steps.reduce((s, x) => s + x.hours, 0) * 10) / 10
  const labor = Math.round(totalHours * LABOR_USD_PER_HOUR)
  const material = Math.round(size.area * MATERIAL_USD_PER_M2)
  const unit = estimateSpec(input).unitArtwork
  const framingCost = framing.price

  const pool = labor || 1
  const stepsCost: CraftStepCost[] = steps.map((x) => {
    const cost = Math.round(x.hours * LABOR_USD_PER_HOUR)
    return {
      step: x.step,
      hours: x.hours,
      cost,
      share: Math.round((cost / pool) * 1000) / 1000,
    }
  })

  const packable = stepsCost.filter((x) => x.step.packable)
  const serial = stepsCost.filter((x) => !x.step.packable)
  const serialHours = Math.round(steps.reduce((s, x) => s + x.hours, 0) * 10) / 10
  const parallelHours =
    Math.round((serial.reduce((s, x) => s + x.hours, 0) + Math.max(0, ...packable.map((x) => x.hours))) * 10) / 10

  return {
    steps: stepsCost,
    totalHours,
    labor,
    material,
    // Whatever the quote carries beyond hours, feedstock and the frame: design,
    // quality gates, breakage allowance and studio overhead.
    overhead: Math.max(0, unit - framingCost - labor - material),
    framing: framingCost,
    unit,
    perHour: LABOR_USD_PER_HOUR,
    packableCount: packable.length,
    heaviest: stepsCost.reduce((a, b) => (b.hours > a.hours ? b : a)),
    serialHours,
    parallelHours,
  }
}

/** Cheap assertion used by the checks: the decomposition must not exceed the quote. */
export function reconcilesWithin(step: number, tolerance = 1): boolean {
  return Number.isFinite(step) && step >= 0 && Math.abs(step) <= tolerance
}
