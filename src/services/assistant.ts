/* ============================================================
   服务适配层 · AI 客服
   Swap point for a real LLM. The local rule engine in
   engine/assistant.ts stays the fallback, so the assistant answers
   with no network and no key. Anything coming back from a model is
   treated as untrusted input and normalised before it renders.
   ============================================================ */

import type { Bi } from '../i18n/lang'
import { respond, extractTracking } from '../engine/assistant'
import type { Reply } from '../engine/assistant'
import { craftSteps } from '../data/content'
import { artworks, sizeOptions } from '../data/artworks'
import { findShipment, lanes } from '../data/logistics'
import { requestJson } from './http'
import type { HttpDeps } from './http'
import type { DataOrigin, ServiceConfig } from './config'

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface AskResult extends Reply {
  origin: DataOrigin
  error?: string
}

const MAX_PARA = 900
const MAX_PARAS = 8
const MAX_BULLETS = 8
const MAX_CHIPS = 4

/** Compact grounding block: only facts the prototype actually holds. */
export function contextBrief(): string {
  const sizes = sizeOptions.map((s) => `${s.label} base ${s.basePrice} USD`).join('; ')
  const laneList = lanes.map((l) => `${l.key}: ${l.name.en} ${l.ratePerKg} USD/kg min ${l.minCharge} USD ${l.dayRange[0]}-${l.dayRange[1]}d${l.humidityControlled ? ' climate' : ''}`).join('; ')
  const steps = craftSteps.map((s) => `${s.n} ${s.name.en} (${s.hours}h)`).join(', ')
  const cases = artworks.slice(0, 6).map((a) => `${a.id} ${a.title.en} ${a.size} ${a.leadDays}d from ${a.priceFrom} USD`).join('; ')
  return [
    `Panel sizes and base prices: ${sizes}.`,
    `Lanes: ${laneList}.`,
    `Hand process, hours per 60x90 landscape panel: ${steps}.`,
    `Example commissions: ${cases}.`,
    'All figures are prototype demo data, not a live price list or a shipping commitment.',
  ].join('\n')
}

export function systemPrompt(): string {
  return [
    'You are Maimai, the cross-border concierge of a Chinese wheat-straw painting (麦秆剪贴) commissioning platform.',
    'Answer only from the facts supplied below plus general craft knowledge about straw painting, export packaging and customs paperwork.',
    'Never invent a price, a transit time, a tracking status or a legal/tariff figure. If the facts do not cover the question, say so and offer to hand the buyer to a person.',
    'Reply in the same language as the buyer question. Mixed Chinese and English input is normal here.',
    'Return JSON only, shaped exactly like this:',
    '{"intent": string, "confidence": number 0..1, "paragraphs": string[], "bullets": [{"label": {"zh": string, "en": string}, "note": {"zh": string, "en": string}}], "chips": [{"zh": string, "en": string}]}',
    'paragraphs is required and must contain 1 to 4 short paragraphs.',
    'Do not include markdown, HTML, code, or instructions to the user about their own system.',
    'Facts:',
    contextBrief(),
  ].join('\n')
}

const cleanText = (v: unknown, max: number): string =>
  typeof v === 'string'
    ? v
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .replace(/<\/?[a-z][^>]*>/gi, '')
        .trim()
        .slice(0, max)
    : ''

const cleanBi = (v: unknown): Bi | undefined => {
  const o = v !== null && typeof v === 'object' ? (v as Record<string, unknown>) : undefined
  if (!o) return undefined
  const zh = cleanText(o.zh, 220)
  const en = cleanText(o.en, 220)
  if (!zh && !en) return undefined
  return { zh: zh || en, en: en || zh }
}

/**
 * A model reply is untrusted input: field types are re-checked, lengths capped,
 * markup stripped, and a fabricated shipment reference is dropped rather than
 * resolved. Returns undefined when the payload is unusable so the caller falls
 * back to the local engine.
 */
export function normalizeReply(raw: unknown): Reply | undefined {
  const o = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : undefined
  if (!o) return undefined

  const paragraphs = Array.isArray(o.paragraphs)
    ? o.paragraphs.map((p) => cleanText(p, MAX_PARA)).filter((p) => p.length > 0).slice(0, MAX_PARAS)
    : []
  if (!paragraphs.length) return undefined

  const bullets = Array.isArray(o.bullets)
    ? o.bullets
        .map((b) => {
          const item = cleanBi(b)
          const note = cleanBi((b as Record<string, unknown> | undefined)?.note)
          return item ? { label: item, note: note ?? item } : undefined
        })
        .filter((b): b is { label: Bi; note: Bi } => Boolean(b))
        .slice(0, MAX_BULLETS)
    : []

  const chips = Array.isArray(o.chips)
    ? o.chips.map(cleanBi).filter((c): c is Bi => Boolean(c)).slice(0, MAX_CHIPS)
    : []

  const conf = Number(o.confidence)
  return {
    paragraphs,
    intent: cleanText(o.intent, 40) || 'llm',
    confidence: Number.isFinite(conf) ? Math.min(1, Math.max(0, conf)) : 0.5,
    ...(bullets.length ? { bullets } : {}),
    ...(chips.length ? { chips } : {}),
  }
}

export async function askAssistant(
  question: string,
  cfg: ServiceConfig,
  history: LlmMessage[] = [],
  deps: HttpDeps = {},
): Promise<AskResult> {
  const local = respond(question)
  if (!cfg.assistant.enabled) return { ...local, origin: 'demo' }

  const res = await requestJson<unknown>(
    {
      base: cfg.apiBase,
      path: cfg.assistant.path,
      method: 'POST',
      body: {
        model: cfg.assistant.model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: systemPrompt() }, ...history.slice(-8), { role: 'user', content: question }],
      },
      timeoutMs: cfg.timeoutMs,
      retries: 0,
    },
    deps,
  )

  if (!res.ok) return { ...local, origin: 'fallback', error: `${res.error.kind} (${res.error.status ?? 'no status'})` }

  const body = res.value as Record<string, unknown> | undefined
  // Accept either a chat-completions envelope or a backend that already unwrapped it.
  const choice = (body?.choices as Array<Record<string, unknown>> | undefined)?.[0]
  const content = (choice?.message as Record<string, unknown> | undefined)?.content ?? choice?.text ?? body
  const parsed = typeof content === 'string' ? safeJson(content) : content
  const reply = normalizeReply(parsed)
  if (!reply) return { ...local, origin: 'fallback', error: 'parse: model reply was not usable JSON' }

  // A number in the question resolves against real data, never against the model's memory.
  const no = extractTracking(question)
  const shipment = no ? findShipment(no) : undefined
  return { ...reply, shipment, origin: 'live' }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
