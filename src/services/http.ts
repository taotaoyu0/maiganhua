/* ============================================================
   服务适配层 · HTTP
   A deliberately small JSON client: timeout, bounded retries, and an
   error value instead of a thrown exception. Everything is injectable
   so the whole failure matrix is covered by the check scripts without
   a network.
   ============================================================ */

export type ErrorKind = 'network' | 'timeout' | 'http' | 'auth' | 'parse' | 'empty' | 'unsupported'

export interface ServiceError {
  kind: ErrorKind
  message: string
  status?: number
  retryable: boolean
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: ServiceError }

export interface SignalLike {
  readonly aborted: boolean
}

export interface ResponseLike {
  readonly ok: boolean
  readonly status: number
  json(): Promise<unknown>
}

export interface RequestInitLike {
  method: string
  headers: Record<string, string>
  body?: string
  signal?: SignalLike
}

export type FetchLike = (url: string, init: RequestInitLike) => Promise<ResponseLike>

export interface HttpDeps {
  fetchImpl?: FetchLike
  sleep?: (ms: number) => Promise<void>
}

export interface HttpRequest {
  base: string
  path: string
  method?: 'GET' | 'POST'
  query?: Record<string, string | number | undefined>
  body?: unknown
  headers?: Record<string, string>
  timeoutMs: number
  retries: number
}

function defaultFetch(): FetchLike | undefined {
  const f = (globalThis as { fetch?: FetchLike }).fetch
  if (typeof f !== 'function') return undefined
  // fetch must keep window/globalThis as its receiver or the browser throws.
  return f.bind(globalThis) as FetchLike
}

export function buildUrl(base: string, path: string, query?: HttpRequest['query']): string {
  const head = base.replace(/\/+$/, '')
  const tail = path.startsWith('/') ? path : `/${path}`
  const url = `${head}${tail}`
  const pairs = Object.entries(query ?? {}).filter(([, v]) => v !== undefined && `${v}` !== '')
  if (!pairs.length) return url
  // Query values are the one place a tracking number can smuggle a URL rewrite.
  const qs = pairs.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&')
  return `${url}?${qs}`
}

const err = (kind: ErrorKind, message: string, status?: number): { ok: false; error: ServiceError } => {
  const retryable = kind === 'network' || kind === 'timeout' || (kind === 'http' && Boolean(status && status >= 500))
  return { ok: false, error: { kind, message, status, retryable } }
}

/** Never interpolate headers or bodies into a message — they can carry a token. */
function describe(e: unknown): string {
  if (e instanceof Error) return e.message.slice(0, 160)
  if (typeof e === 'string') return e.slice(0, 160)
  return 'unknown error'
}

const backoff = (attempt: number): number => 200 * 2 ** attempt

const wait = async (ms: number, deps: HttpDeps): Promise<void> => {
  if (deps.sleep) return deps.sleep(ms)
  const timer = (globalThis as { setTimeout?: (fn: () => void, ms: number) => unknown }).setTimeout
  if (timer) await new Promise<void>((resolve) => void timer(() => resolve(), ms))
}

export async function requestJson<T>(req: HttpRequest, deps: HttpDeps = {}): Promise<Result<T>> {
  const doFetch = deps.fetchImpl ?? defaultFetch()
  if (!doFetch) return err('unsupported', 'no fetch implementation in this runtime')

  const url = buildUrl(req.base, req.path, req.query)
  const attempts = Math.max(1, req.retries + 1)
  let last: { ok: false; error: ServiceError } = err('network', 'request never ran')

  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await wait(backoff(attempt - 1), deps)

    let controller: { abort(): void; signal: SignalLike } | undefined
    const Controller = (globalThis as { AbortController?: new () => { abort(): void; signal: SignalLike } }).AbortController
    if (Controller) controller = new Controller()
    const timer = (globalThis as { setTimeout?: (fn: () => void, ms: number) => unknown }).setTimeout
    const cancel = controller && timer ? timer(() => controller?.abort(), req.timeoutMs) : undefined
    const clear = (globalThis as { clearTimeout?: (h: unknown) => void }).clearTimeout

    try {
      const res = await doFetch(url, {
        method: req.method ?? (req.body === undefined ? 'GET' : 'POST'),
        headers: { accept: 'application/json', ...(req.body !== undefined ? { 'content-type': 'application/json' } : {}), ...req.headers },
        body: req.body === undefined ? undefined : JSON.stringify(req.body),
        signal: controller?.signal,
      })

      if (!res.ok) {
        last = res.status === 401 || res.status === 403
          ? err('auth', `${req.path} rejected the backend credentials`, res.status)
          : err('http', `${req.path} returned ${res.status}`, res.status)
        if (!last.error.retryable) return last
        continue
      }

      let value: unknown
      try {
        value = await res.json()
      } catch (e) {
        return err('parse', `${req.path} sent a body that is not JSON: ${describe(e)}`, res.status)
      }
      if (value === null || value === undefined) return err('empty', `${req.path} returned an empty body`, res.status)
      return { ok: true, value: value as T }
    } catch (e) {
      const aborted = Boolean(controller?.signal.aborted)
      last = err(aborted ? 'timeout' : 'network', aborted ? `${req.path} timed out after ${req.timeoutMs}ms` : `${req.path} could not reach the backend: ${describe(e)}`)
      if (!last.error.retryable) return last
    } finally {
      if (cancel && clear) clear(cancel)
    }
  }

  return last
}

export function errorText(e: ServiceError): string {
  return `${e.kind}: ${e.message}`
}
