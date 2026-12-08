import { useEffect, useState } from 'react'
import { useLang } from '../i18n/lang'
import type { Bi } from '../i18n/lang'
import { ui } from '../data/content'
import type { View } from '../App'

const links: { id: string; label: Bi }[] = [
  { id: 'background', label: ui.nav.background },
  { id: 'showcase', label: ui.nav.showcase },
  { id: 'value', label: ui.nav.value },
  { id: 'innovation', label: ui.nav.innovation },
  { id: 'process', label: ui.nav.process },
]

export default function Nav({ view, go, onAsk }: { view: View; go: (t: string) => void; onAsk: () => void }) {
  const { t, lang, setLang } = useLang()
  const [solid, setSolid] = useState(false)

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`nav ${solid || view !== 'home' ? 'nav-solid' : ''}`}>
      <div className="wrap nav-inner">
        <button className="brand" onClick={() => go('home')} aria-label={t(ui.brand)}>
          <span className="seal" aria-hidden>
            麦
          </span>
          <span className="brand-text">
            <strong>{t(ui.brand)}</strong>
            <small>{lang === 'zh' ? 'STRAW VOYAGE · 跨境定制' : '麦香远洋 · 跨境定制'}</small>
          </span>
        </button>

        <nav className="nav-links" aria-label="Primary">
          {links.map((l) => (
            <button
              key={l.id}
              className="nav-link"
              onClick={() => go(l.id)}
              title={lang === 'zh' ? undefined : t(l.label)}
            >
              {lang === 'zh' ? t(l.label) : l.label.en}
            </button>
          ))}
          <button className={`nav-link ${view === 'track' ? 'on' : ''}`} onClick={() => go('track')}>
            {t(ui.nav.logistics)}
          </button>
          <button className={`nav-link ${view === 'rfq' ? 'on' : ''}`} onClick={() => go('rfq')}>
            {t(ui.nav.rfq)}
          </button>
          <button className={`nav-link ${view === 'landed' ? 'on' : ''}`} onClick={() => go('landed')}>
            {t(ui.nav.landed)}
          </button>
          <button className={`nav-link ${view === 'order' ? 'on' : ''}`} onClick={() => go('order')}>
            {t(ui.nav.order)}
          </button>
        </nav>

        <div className="nav-actions">
          <div className="lang-switch" role="group" aria-label="Language">
            <button className={lang === 'zh' ? 'on' : ''} onClick={() => setLang('zh')} lang="zh-CN">
              中
            </button>
            <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')} lang="en">
              EN
            </button>
          </div>
          <button className="btn btn-ghost btn-sm ask-btn" onClick={onAsk}>
            <span aria-hidden>✦</span> {t(ui.assistant.open)}
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => go('commission')}>
            {t(ui.nav.custom)}
          </button>
        </div>
      </div>
    </header>
  )
}
