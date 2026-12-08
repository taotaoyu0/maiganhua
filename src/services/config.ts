/* ============================================================
   服务适配层 · 配置
   Service adapters, configured at runtime.

   Security rule this module exists to enforce: a VITE_* variable is
   compiled into the client bundle, so it is public to anyone who opens
   devtools. Third-party credentials (17TRACK, 快递100, an LLM key) must
   never appear here. The browser only ever talks to **your** backend,
   which holds the secrets and adds them on the server side.
   ============================================================ */

export interface EnvMap {
  readonly [key: string]: string | undefined
}

export type TrackingProvider = 'demo' | 'seventeen' | 'kuaidi100' | 'custom'
export type AssistantProvider = 'local' | 'llm'
export type PricingProvider = 'local' | 'backend'
/** Where a rendered value came from. Surfaced in the UI so demo data is never mistaken for live. */
export type DataOrigin = 'live' | 'demo' | 'fallback'

export interface ServiceWarning {
  key: string
  note: string
}

export interface ServiceConfig {
  /** Base path of your own backend. Defaults to a same-origin /api prefix. */
  apiBase: string
  tracking: { provider: TrackingProvider; path: string; enabled: boolean }
  assistant: { provider: AssistantProvider; path: string; model: string; enabled: boolean }
  pricing: { provider: PricingProvider; path: string; enabled: boolean }
  timeoutMs: number
  retries: number
  warnings: ServiceWarning[]
}

export const DEFAULT_TIMEOUT_MS = 6000
export const DEFAULT_RETRIES = 1

/** Variable names the client is allowed to know about. */
export const ENV_KEYS = {
  apiBase: 'VITE_API_BASE',
  trackingProvider: 'VITE_TRACKING_PROVIDER',
  trackingPath: 'VITE_TRACKING_PATH',
  assistantProvider: 'VITE_ASSISTANT_PROVIDER',
  assistantPath: 'VITE_ASSISTANT_PATH',
  assistantModel: 'VITE_ASSISTANT_MODEL',
  pricingPath: 'VITE_PRICING_PATH',
  timeout: 'VITE_SERVICE_TIMEOUT_MS',
  retries: 'VITE_SERVICE_RETRIES',
} as const

/** Names that would be a credential in the browser if anyone set them. */
const SECRETISH = /^VITE_[A-Z0-9_]*(KEY|TOKEN|SECRET|SIGN|PASSWORD|PASSWD)[A-Z0-9_]*$/
const SECRET_NOTE =
  'A credential in a VITE_ variable ships inside the client bundle. Move it to the backend proxy and delete it from the environment.'

const clampInt = (raw: string | undefined, fallback: number, min: number, max: number): number => {
  const n = Number(raw)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

const trimSlash = (s: string): string => s.replace(/\/+$/, '')

/**
 * Pure on purpose: pass an env map and get a config, so the whole matrix is
 * assertable without a browser or a real environment.
 */
export function resolveConfig(env: EnvMap): ServiceConfig {
  const warnings: ServiceWarning[] = []
  for (const key of Object.keys(env)) {
    const value = env[key]
    if (SECRETISH.test(key) && value && value.trim()) warnings.push({ key, note: SECRET_NOTE })
  }

  const apiBase = trimSlash(env[ENV_KEYS.apiBase]?.trim() || '/api') || '/api'

  const rawTracking = (env[ENV_KEYS.trackingProvider] ?? '').trim().toLowerCase()
  const trackingPath = env[ENV_KEYS.trackingPath]?.trim() || '/track'
  const provider: TrackingProvider =
    rawTracking === 'seventeen' || rawTracking === 'kuaidi100' || rawTracking === 'custom'
      ? rawTracking
      : rawTracking === 'demo'
        ? 'demo'
        : env[ENV_KEYS.trackingPath]
          ? 'custom'
          : 'demo'

  const rawAssistant = (env[ENV_KEYS.assistantProvider] ?? '').trim().toLowerCase()
  const assistantProvider: AssistantProvider = rawAssistant === 'llm' ? 'llm' : 'local'

  const pricingPath = env[ENV_KEYS.pricingPath]?.trim()

  return {
    apiBase,
    tracking: { provider, path: trackingPath, enabled: provider !== 'demo' },
    assistant: {
      provider: assistantProvider,
      path: env[ENV_KEYS.assistantPath]?.trim() || '/assistant',
      model: env[ENV_KEYS.assistantModel]?.trim() || 'unspecified',
      enabled: assistantProvider === 'llm',
    },
    pricing: {
      provider: pricingPath ? 'backend' : 'local',
      path: pricingPath || '/quote',
      enabled: Boolean(pricingPath),
    },
    timeoutMs: clampInt(env[ENV_KEYS.timeout], DEFAULT_TIMEOUT_MS, 500, 30000),
    retries: clampInt(env[ENV_KEYS.retries], DEFAULT_RETRIES, 0, 3),
    warnings,
  }
}

/**
 * Reads Vite's env object without assuming it exists — the same modules run
 * under Node in the check scripts, where there is no `import.meta.env`.
 */
export function readViteEnv(): EnvMap {
  try {
    const meta = import.meta as unknown as { env?: EnvMap }
    return meta.env ?? {}
  } catch {
    return {}
  }
}

export function loadConfig(overrides?: EnvMap): ServiceConfig {
  return resolveConfig(overrides ?? readViteEnv())
}

export function originOf(enabled: boolean, succeeded: boolean): DataOrigin {
  if (!enabled) return 'demo'
  return succeeded ? 'live' : 'fallback'
}
