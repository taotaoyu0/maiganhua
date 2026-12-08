/* ============================================================
   报价来源 · Quote provenance hook
   Gives a screen a backend quote without ever making it depend on one.
   ============================================================ */

import { useEffect, useMemo, useState } from 'react'
import { estimateSpec } from '../engine/pricing'
import type { SpecInput, SpecResult } from '../engine/pricing'
import { services } from '../services'
import type { DataOrigin } from '../services'

/**
 * The local engine always answers first, so the page is complete under
 * `renderToString` and works with no network at all; a backend quote can only
 * replace that number, never gate it. `origin` tells the UI which one is on
 * screen, so a demo price is never shown as if a carrier had quoted it.
 */
export function useQuoteOrigin(spec: SpecInput): { quote: SpecResult; origin: DataOrigin; liveMode: boolean } {
  const liveMode = services.config.pricing.enabled
  const local = useMemo(() => estimateSpec(spec), [spec])
  const [remote, setRemote] = useState<{ at: string; result: SpecResult; origin: DataOrigin } | null>(null)

  // Keyed by value, not by object identity: the callers rebuild `spec` on every
  // keystroke in unrelated fields, and refetching a price for that would hammer
  // the backend. `spec` inside the effect is always the object that produced
  // this exact `at`, so listing `at` as the dependency stays correct.
  const at = JSON.stringify(spec)
  useEffect(() => {
    if (!liveMode) return
    let cancelled = false
    void services.quote(spec).then((o) => {
      if (cancelled) return
      if (o.origin === 'fallback') console.warn('[quote] fell back to the local engine:', o.error)
      setRemote({ at, result: o.result, origin: o.origin })
    })
    return () => {
      cancelled = true
    }
  }, [at, liveMode])

  const fresh = remote !== null && remote.at === at ? remote : null
  return { quote: fresh?.result ?? local, origin: fresh?.origin ?? 'demo', liveMode }
}
