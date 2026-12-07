import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export type Lang = 'zh' | 'en'

/** A bilingual string pair. Every piece of copy in the app is stored this way so
 *  zh/en cannot drift out of sync — adding a string forces both languages. */
export interface Bi {
  zh: string
  en: string
}

export const bi = (zh: string, en: string): Bi => ({ zh, en })

interface LangContextValue {
  lang: Lang
  setLang: (l: Lang) => void
  toggle: () => void
  /** Resolve a bilingual value for the active language. */
  t: (value: Bi) => string
}

const LangContext = createContext<LangContextValue | null>(null)

const STORAGE_KEY = 'straw-voyage-lang'

function detectInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'zh' || saved === 'en') return saved
    if (navigator.language?.toLowerCase().startsWith('zh')) return 'zh'
    return 'en'
  } catch {
    return 'zh'
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectInitialLang)

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem(STORAGE_KEY, l)
    } catch {
      /* storage unavailable — language simply won't persist */
    }
    document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'
  }, [])

  const toggle = useCallback(() => setLang(lang === 'zh' ? 'en' : 'zh'), [lang, setLang])

  const value = useMemo<LangContextValue>(
    () => ({ lang, setLang, toggle, t: (v: Bi) => v[lang] }),
    [lang, setLang, toggle],
  )

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext)
  if (!ctx) throw new Error('useLang must be used inside <LanguageProvider>')
  return ctx
}

/** Format a number as USD; prices are quoted in USD because the platform sells cross-border. */
export function usd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}
