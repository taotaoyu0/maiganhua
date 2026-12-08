import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/** No @types/node in this project, and none is needed for two lookups. */
const env: Record<string, string | undefined> =
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {}

/**
 * Dev proxy so the browser can reach a carrier or a model without ever seeing a
 * credential: VITE_* variables are inlined into the bundle, so keys must live
 * here (server-side) and be attached to the forwarded request instead.
 *
 * Inactive unless the matching variable is set — `npm run dev` keeps working
 * offline on demo data. In production, put the same rewrite at your edge or
 * origin server; this file does not ship.
 */
function forward(from: string, target: string | undefined, to: string, auth?: string) {
  if (!target) return {}
  return {
    [from]: {
      target,
      changeOrigin: true,
      secure: true,
      rewrite: (url: string) => url.replace(new RegExp(`^${from}`), to),
      headers: auth ? { authorization: auth } : undefined,
    },
  }
}

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    port: 5173,
    open: false,
    proxy: {
      ...forward('/api/track', env.TRACKING_PROXY_TARGET, '', env.TRACKING_PROXY_AUTH),
      ...forward('/api/assistant', env.LLM_PROXY_TARGET, '/v1/chat/completions', env.LLM_PROXY_AUTH),
      ...forward('/api/quote', env.PRICING_PROXY_TARGET, '', env.PRICING_PROXY_AUTH),
    },
  },
})
