import { useLang } from '../i18n/lang'
import { ui, heritageTimeline, painPoints, backgroundStats } from '../data/content'
import SectionHeading from './SectionHeading'

export default function BackgroundSection() {
  const { t, lang } = useLang()

  return (
    <section id="background" className="sect-background">
      <div className="wrap">
        <SectionHeading eyebrow={ui.background.eyebrow} title={ui.background.title} intro={ui.background.intro} />

        <div className="tl">
          <p className="sub-title">{t(ui.background.timelineTitle)}</p>
          <ol className="tl-list">
            {heritageTimeline.map((n, i) => (
              <li className="tl-item" key={n.era.zh} style={{ ['--i' as string]: i }}>
                <span className="tl-node" aria-hidden />
                <div className="tl-era">{t(n.era)}</div>
                <h3 className="tl-title">{t(n.title)}</h3>
                <p className="tl-text">{t(n.text)}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="bg-stats" role="list">
          {backgroundStats.map((s) => (
            <div className="bg-stat" role="listitem" key={s.value}>
              <strong>{s.value}</strong>
              <span>{t(s.label)}</span>
            </div>
          ))}
        </div>

        <p className="sub-title mt-48">{t(ui.background.painTitle)}</p>
        <div className="grid g2 pain-grid">
          {painPoints.map((p) => (
            <article className="pain card" key={p.problem.zh}>
              <div className="pain-head">
                <span className="pain-mark" aria-hidden>
                  {p.icon}
                </span>
                <h3>{t(p.problem)}</h3>
              </div>
              <p className="pain-ans">
                <span className="pain-arrow" aria-hidden>
                  ↳
                </span>
                {t(p.answer)}
              </p>
            </article>
          ))}
        </div>

        <p className="note mt-24">{t(ui.background.statsNote)}</p>
        <p className="note">{lang === 'zh' ? '英文界面下同一段落的原文见各卡片对照行。' : 'Chinese wording remains visible on cards as the source language of the craft.'}</p>
      </div>
    </section>
  )
}
