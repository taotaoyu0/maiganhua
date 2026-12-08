/* ============================================================
   服务适配层 · 出口
   One import surface for the UI: `services.track()`, `services.ask()`,
   `services.quote()`. Each call resolves live or offline on its own,
   and reports which one it used so the interface can label it.
   ============================================================ */

import { bi } from '../i18n/lang'
import type { Bi } from '../i18n/lang'
import { loadConfig, resolveConfig } from './config'
import type { DataOrigin, EnvMap, ServiceConfig } from './config'
import type { HttpDeps } from './http'
import type { SpecInput, SpecResult } from '../engine/pricing'
import type { Reply } from '../engine/assistant'
import type { Shipment } from '../data/logistics'
import { lookupMany, lookupShipment } from './tracking'
import type { TrackingOutcome } from './tracking'
import { askAssistant } from './assistant'
import type { AskResult, LlmMessage } from './assistant'
import { quoteSpec } from './pricing'
import type { QuoteOutcome } from './pricing'

export interface Services {
  config: ServiceConfig
  track: (no: string) => Promise<TrackingOutcome>
  trackMany: (nos: string[]) => Promise<TrackingOutcome[]>
  ask: (question: string, history?: LlmMessage[]) => Promise<AskResult>
  quote: (spec: SpecInput) => Promise<QuoteOutcome>
}

/** Pass an env map and a fetch stub to exercise every branch without a browser. */
export function createServices(env?: EnvMap, deps: HttpDeps = {}): Services {
  const config = env ? resolveConfig(env) : loadConfig()
  return {
    config,
    track: (no) => lookupShipment(no, config, deps),
    trackMany: (nos) => lookupMany(nos, config, deps),
    ask: (question, history = []) => askAssistant(question, config, history, deps),
    quote: (spec) => quoteSpec(spec, config, deps),
  }
}

export const services = createServices()

/** pill-* classes already exist in the stylesheet. */
export const originTone: Record<DataOrigin, string> = {
  live: 'pill-ok',
  demo: 'pill-neutral',
  fallback: 'pill-warn',
}

export const originLabel: Record<DataOrigin, Bi> = {
  live: bi('实时', 'Live'),
  demo: bi('演示数据', 'Demo data'),
  fallback: bi('已回退到演示', 'Fell back to demo'),
}

export function anyLive(cfg: ServiceConfig): boolean {
  return cfg.tracking.enabled || cfg.assistant.enabled || cfg.pricing.enabled
}

export function configSummary(cfg: ServiceConfig): { label: Bi; state: Bi }[] {
  const on = (enabled: boolean): Bi => (enabled ? bi('已接后端', 'Backend wired') : bi('本地演示', 'Local demo'))
  return [
    { label: bi('物流查询', 'Tracking'), state: on(cfg.tracking.enabled) },
    { label: bi('AI 客服', 'Assistant'), state: on(cfg.assistant.enabled) },
    { label: bi('报价服务', 'Pricing'), state: on(cfg.pricing.enabled) },
  ]
}

export type { DataOrigin, ServiceConfig, EnvMap, TrackingOutcome, AskResult, QuoteOutcome, LlmMessage, Reply, SpecResult, Shipment }
export { resolveConfig, loadConfig, readViteEnv } from './config'
export { buildUrl, requestJson } from './http'
export { mapStage, mapStatus, parseByProvider, parseCustom, parseKuaidi100, parseSeventeen, toShipment } from './tracking'
export { normalizeReply, systemPrompt } from './assistant'
export { mergeQuote } from './pricing'
