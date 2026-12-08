import { bi } from '../i18n/lang'
import type { Bi } from '../i18n/lang'
import { channelByKey, firstOrderFixedUsd, tariffFor, wholesaleExtraFactor } from '../data/landed'
import type { LaneKey } from '../data/logistics'
import { estimateFreight } from '../data/logistics'
import { estimateSpec } from './pricing'
import type { SpecInput } from './pricing'

/* ============================================================
   到手价 / Landed cost
   ============================================================ */

export interface LandedInput {
  /** Workshop price per piece, excluding anything that happens after the crate closes. */
  factoryUnit: number
  qty: number
  dest: string
  lane: LaneKey
  /** Line haul per piece. Pass 0 to have it derived from the lane and weight. */
  freightUnit?: number
  /** Crating and export paperwork per piece. */
  packUnit?: number
  /** Insurance per piece. */
  insureUnit?: number
  /** Weight used to derive freight when freightUnit is not given. */
  weightKg?: number
  damage?: number
  lastMileUnit?: number
  paymentFee?: number
  platformFee?: number
  channel?: string
}

export interface LandedLine {
  key: string
  label: Bi
  unit: number
  /** Share of the landed cost, 0..1. */
  share: number
}

export interface LandedResult {
  lines: LandedLine[]
  landedUnit: number
  landedTotal: number
  dutyRate: number
  vatRate: number
  duty: number
  vat: number
  plantDocs: boolean
  retail: number
  channelKey: string
  channelLabel: Bi
  channelTake: number
  channelDays: number
  /** Margin on the retail price after the channel takes its cut. */
  margin: number
  /** Same sale bought from an import wholesaler instead of commissioned direct. */
  oldUnit: number
  oldMargin: number
  marginGap: number
  profitUnit: number
  breakEvenQty: number
  perPieceWeightKg: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Defaults a first-time buyer would not think to price in. Demo basis. */
const DEFAULTS = {
  damage: 0.03,
  lastMileUnit: 60,
  paymentFee: 0.025,
  platformFee: 0.04,
  channel: 'dtc',
}

export function landedCost(input: LandedInput): LandedResult {
  const qty = Math.max(1, Math.round(input.qty || 1))
  const tariff = tariffFor(input.dest)
  const channel = channelByKey(input.channel ?? DEFAULTS.channel)

  const goods = Math.max(0, round2(input.factoryUnit))
  const weight = input.weightKg ?? goods / 90
  const freight =
    input.freightUnit ??
    round2(
      estimateFreight({ lane: input.lane, country: input.dest, weightKg: weight * qty, artPack: goods > 200 }).total /
        qty,
    )
  const pack = input.packUnit ?? 0
  const insure = input.insureUnit ?? 0

  // Customs value: goods plus whatever it cost to get them to the border.
  const customsBase = goods + freight + pack
  const dutyAmount = round2(customsBase * tariff.duty)
  const vatAmount = round2((customsBase + dutyAmount) * tariff.vat)
  const lastMile = input.lastMileUnit ?? DEFAULTS.lastMileUnit
  const damage = round2(customsBase * (input.damage ?? DEFAULTS.damage))
  const payment = round2(customsBase * (input.paymentFee ?? DEFAULTS.paymentFee))
  const platform = round2((customsBase + dutyAmount + vatAmount) * (input.platformFee ?? DEFAULTS.platformFee))

  const values: [string, Bi, number][] = [
    ['goods', bi('作品出厂价', 'Workshop price'), goods],
    ['freight', bi('头程运费', 'Line-haul freight'), round2(freight)],
    ['pack', bi('木架包装与出口报关', 'Crating and export filing'), round2(pack)],
    ['duty', bi('进口关税', 'Import duty'), dutyAmount],
    ['vat', bi('进口环节税', 'Import-stage tax'), vatAmount],
    ['lastmile', bi('末端派送与安装', 'Last mile and fitting'), round2(lastMile)],
    ['damage', bi('破损与翘曲拨备', 'Breakage and warp provision'), damage],
    ['payment', bi('收款与汇兑', 'Payment and FX'), payment],
    ['platform', bi('平台服务费', 'Platform fee'), platform],
    ['insure', bi('货物保险', 'Insurance'), round2(insure)],
  ]

  const landedUnit = round2(values.reduce((s, [, , v]) => s + v, 0)) || 0
  const lines: LandedLine[] = values
    .filter(([, , v]) => v > 0)
    .map(([key, label, v]) => ({
      key,
      label,
      unit: v,
      share: landedUnit > 0 ? Math.round((v / landedUnit) * 1000) / 1000 : 0,
    }))

  const retail = round2(landedUnit * channel.multiple)
  const channelTake = round2(retail * channel.take)
  const profitUnit = round2(retail - landedUnit - channelTake)
  const oldUnit = round2(landedUnit * wholesaleExtraFactor)
  const oldProfit = round2(retail - oldUnit)

  return {
    lines,
    landedUnit,
    landedTotal: round2(landedUnit * qty),
    dutyRate: tariff.duty,
    vatRate: tariff.vat,
    duty: dutyAmount,
    vat: vatAmount,
    plantDocs: tariff.plantDocs,
    retail,
    channelKey: channel.key,
    channelLabel: channel.label,
    channelTake,
    channelDays: channel.cashDays,
    margin: retail > 0 ? Math.round((profitUnit / retail) * 1000) / 1000 : 0,
    oldUnit,
    oldMargin: retail > 0 ? Math.round((oldProfit / retail) * 1000) / 1000 : 0,
    marginGap: round2(profitUnit - oldProfit),
    profitUnit,
    breakEvenQty: profitUnit > 0 ? Math.ceil(firstOrderFixedUsd / profitUnit) : Infinity,
    perPieceWeightKg: round2(weight),
  }
}

/** Fill the landed-cost form from a commission spec so the two pages never diverge. */
export function landedFromSpec(spec: SpecInput): LandedInput {
  const r = estimateSpec(spec)
  const qty = Math.max(1, spec.qty)
  return {
    factoryUnit: r.unitArtwork,
    qty,
    dest: spec.dest,
    lane: spec.service,
    freightUnit: round2(r.freight / qty),
    packUnit: round2(r.crating / qty),
    insureUnit: r.insurance ? round2(r.insurance / qty) : 0,
    weightKg: r.chargeableKg,
  }
}
