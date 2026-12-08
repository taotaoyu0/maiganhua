import { useLang } from '../i18n/lang'
import { ui, heritageTimeline, painPoints, backgroundStats } from '../data/content'
import SectionHeading from './SectionHeading'
import Bars from './Bars'

const hintByKey: Record<string, typeof ui.background.splitHint> = {
  split: ui.background.splitHint,
  funnel: ui.background.funnelHint,
  rate: ui.background.rateHint,
}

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

              <div className="pain-gap">
                <p className="pain-gap-eyebrow">{t(ui.background.gapTitle)}</p>
                <div className="pain-gap-head">
                  <strong className="pain-headline">{t(p.breakdown.headline)}</strong>
                  <span className="pain-headline-note">{t(p.breakdown.headlineNote)}</span>
                </div>
                <p className="pain-gap-title">{t(p.breakdown.title)}</p>
                <Bars items={p.breakdown.lines} max={p.breakdown.kind === 'split' ? 1 : undefined} />
                <p className="note">{t(hintByKey[p.breakdown.kind])}</p>
                <p className="pain-take">
                  <span className="pain-take-label">{t(ui.background.takeawayLabel)}</span>
                  {t(p.breakdown.takeaway)}
                </p>
              </div>
            </article>
          ))}
        </div>

        <p className="note mt-24">{t(ui.background.statsNote)}</p>
        <p className="note">{t(ui.background.gapTitle)}：{lang === 'zh' ? '下面的每一段拆分都是示意口径。' : 'Every split below is an illustrative basis of calculation.'}</p>
      </div>
    </section>
  )
}
