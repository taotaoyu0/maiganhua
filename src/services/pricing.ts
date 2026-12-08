/* ============================================================
   服务适配层 · 报价
   Swap point for backend pricing, so the rate table can stop living
   in the browser. The local engine remains the fallback and the
   offline path, and a partial backend answer is merged field by
   field only when each field is a sane number.
   ============================================================ */

import { estimateSpec } from '../engine/pricing'
import type { SpecInput, SpecResult } from '../engine/pricing'
import { requestJson } from './http'
import type { HttpDeps } from './http'
import type { DataOrigin, ServiceConfig } from './config'

export interface QuoteOutcome {
  result: SpecResult
  origin: DataOrigin
  error?: string
}

const positive = (v: unknown): number | undefined => {
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined
}

const dayBand = (v: unknown): [number, number] | undefined => {
  if (!Array.isArray(v) || v.length < 2) return undefined
  const a = positive(v[0])
  const b = positive(v[1])
  return a !== undefined && b !== undefined && b >= a ? [a, b] : undefined
}

/** Merge only the fields a backend actually answered; everything else stays local. */
export function mergeQuote(local: SpecResult, payload: unknown): SpecResult {
  const o = payload !== null && typeof payload === 'object' && !Array.isArray(payload) ? (payload as Record<string, unknown>) : undefined
  if (!o) return local
  const next: SpecResult = { ...local }
  const unit = positive(o.unitArtwork)
  if (unit !== undefined) next.unitArtwork = unit
  const artworkTotal = positive(o.artworkTotal)
  if (artworkTotal !== undefined) next.artworkTotal = artworkTotal
  const freight = positive(o.freight)
  if (freight !== undefined) next.freight = freight
  const crating = positive(o.crating)
  if (crating !== undefined) next.crating = crating
  const insurance = positive(o.insurance)
  if (insurance !== undefined) next.insurance = insurance
  const chargeable = positive(o.chargeableKg)
  if (chargeable !== undefined) next.chargeableKg = chargeable
  const band = dayBand(o.leadDays)
  if (band) next.leadDays = band
  const total = positive(o.total)
  next.total = total ?? next.artworkTotal + next.freight + next.crating + next.insurance
  return next
}

export async function quoteSpec(spec: SpecInput, cfg: ServiceConfig, deps: HttpDeps = {}): Promise<QuoteOutcome> {
  const local = estimateSpec(spec)
  if (!cfg.pricing.enabled) return { result: local, origin: 'demo' }

  const res = await requestJson<unknown>(
    {
      base: cfg.apiBase,
      path: cfg.pricing.path,
      method: 'POST',
      body: spec,
      timeoutMs: cfg.timeoutMs,
      retries: 0,
    },
    deps,
  )

  if (!res.ok) return { result: local, origin: 'fallback', error: `${res.error.kind} (${res.error.status ?? 'no status'})` }
  const merged = mergeQuote(local, res.value)
  if (!differs(local, merged)) return { result: local, origin: 'fallback', error: 'empty: backend returned no usable fields' }
  return { result: merged, origin: 'live' }
}

/** True only when the backend actually moved a number, so a meaningless payload cannot masquerade as live data. */
export function differs(a: SpecResult, b: SpecResult): boolean {
  return (
    a.unitArtwork !== b.unitArtwork ||
    a.artworkTotal !== b.artworkTotal ||
    a.freight !== b.freight ||
    a.crating !== b.crating ||
    a.insurance !== b.insurance ||
    a.chargeableKg !== b.chargeableKg ||
    a.total !== b.total ||
    a.leadDays[0] !== b.leadDays[0] ||
    a.leadDays[1] !== b.leadDays[1]
  )
}
