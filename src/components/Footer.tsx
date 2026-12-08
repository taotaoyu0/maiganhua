import { useLang, bi } from '../i18n/lang'
import type { Bi } from '../i18n/lang'
import { ui } from '../data/content'

export default function Footer({ go }: { go: (t: string) => void }) {
  const { t, lang } = useLang()

  const cols: { head: Bi; items: { label: Bi; target: string }[] }[] = [
    {
      head: ui.footer.col1,
      items: [
        { label: ui.nav.background, target: 'background' },
        { label: ui.nav.showcase, target: 'showcase' },
        { label: ui.nav.value, target: 'value' },
        { label: ui.nav.innovation, target: 'innovation' },
        { label: ui.nav.process, target: 'process' },
      ],
    },
    {
      head: ui.footer.col2,
      items: [
        { label: ui.nav.custom, target: 'commission' },
        { label: ui.nav.rfq, target: 'rfq' },
        { label: ui.nav.landed, target: 'landed' },
        { label: ui.nav.order, target: 'order' },
        { label: ui.nav.logistics, target: 'track' },
        { label: bi('清关与单证', 'Customs & documents'), target: 'track' },
        { label: bi('保养与维护', 'Care & maintenance'), target: 'background' },
        { label: bi('批量与代工', 'Bulk & OEM'), target: 'innovation' },
      ],
    },
  ]

  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand">
            <span className="seal" aria-hidden>
              麦
            </span>
            <div>
              <strong>{t(ui.brand)}</strong>
              <p className="foot-tag">{t(ui.footer.tagline)}</p>
            </div>
          </div>

          <div className="foot-cols">
            {cols.map((c) => (
              <div key={c.head.zh}>
                <p className="foot-head">{t(c.head)}</p>
                <ul>
                  {c.items.map((it) => (
                    <li key={it.label.zh}>
                      <button onClick={() => go(it.target)}>{t(it.label)}</button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div>
              <p className="foot-head">{t(ui.footer.col3)}</p>
              <ul>
                <li className="mono-sm">concierge@strawvoyage.example</li>
                <li className="mono-sm">+86 29 0000 0000</li>
                <li>
                  <button onClick={() => go('commission')}>{t(ui.nav.custom)} →</button>
                </li>
              </ul>
              <p className="note mt-16">
                {lang === 'zh' ? '跟单时间：工作日 09:00–19:00 (UTC+8)' : 'Order desk: 09:00–19:00 UTC+8, weekdays'}
              </p>
            </div>
          </div>
        </div>

        <div className="foot-bottom">
          <p className="note">{t(ui.footer.disclaimer)}</p>
          <p className="note">{t(ui.footer.rights)} · © 2026</p>
        </div>
      </div>
    </footer>
  )
}
