import { useState } from 'react'
import { useLang } from '../i18n/lang'
import { ui, innovations } from '../data/content'
import SectionHeading from './SectionHeading'

export default function InnovationSection() {
  const { t, lang } = useLang()
  const [active, setActive] = useState(0)
  const cur = innovations[active]

  return (
    <section id="innovation" className="sect-innovation panel-dark">
      <div className="wrap">
        <SectionHeading eyebrow={ui.innovation.eyebrow} title={ui.innovation.title} intro={ui.innovation.intro} />

        <div className="inno">
          <ol className="inno-list">
            {innovations.map((n, i) => (
              <li key={n.no}>
                <button
                  className={`inno-item ${i === active ? 'on' : ''}`}
                  onClick={() => setActive(i)}
                  aria-pressed={i === active}
                >
                  <span className="inno-no">{n.no}</span>
                  <span className="inno-meta">
                    <span className="inno-field">{t(n.field)}</span>
                    <span className="inno-title">{lang === 'zh' ? n.title.zh : n.title.en}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <div className="inno-detail card-dark" key={cur.no}>
            <div className="inno-detail-head">
              <span className="inno-detail-no">{cur.no}</span>
              <div>
                <p className="inno-field">{t(cur.field)}</p>
                <h3>{lang === 'zh' ? cur.title.zh : cur.title.en}</h3>
              </div>
            </div>
            <p className="inno-body">{lang === 'zh' ? cur.detail.zh : cur.detail.en}</p>
            <p className="inno-alt">{lang === 'zh' ? cur.detail.en : cur.detail.zh}</p>
            <div className="inno-foot">
              <span className="inno-metric">{t(cur.metric)}</span>
              <span className="note">
                {lang === 'zh' ? `创新点 ${active + 1} / ${innovations.length}` : `Change ${active + 1} of ${innovations.length}`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
