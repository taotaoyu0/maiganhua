import { useLang } from '../i18n/lang'
import { ui, craftSteps } from '../data/content'
import SectionHeading from './SectionHeading'

export default function ProcessSection() {
  const { t, lang } = useLang()

  return (
    <section id="process" className="sect-process">
      <div className="wrap">
        <SectionHeading eyebrow={ui.process.eyebrow} title={ui.process.title} intro={ui.process.intro} />

        <div className="craft">
          {craftSteps.map((s, i) => (
            <div className="craft-step" key={s.n} style={{ ['--i' as string]: i }}>
              <span className="craft-n">{s.n.padStart(2, '0')}</span>
              <h4>{t(s.name)}</h4>
              <p>{t(s.note)}</p>
              {i < craftSteps.length - 1 && <span className="craft-link" aria-hidden />}
            </div>
          ))}
        </div>

        <div className="craft-foot">
          <p className="craft-quote">
            {lang === 'zh'
              ? '「刮青」决定了这幅画能不能透光，也决定了它值不值这个价。'
              : 'Scraping decides whether light passes through — and whether the piece earns its price.'}
          </p>
          <p className="note">
            {lang === 'zh'
              ? '这也是平台把工序拆包派给不同工坊的前提：染色与剪贴可以并行，交期才压得下来。'
              : 'It is also why the platform packages steps separately: dyeing and laying run in parallel, which is what compresses lead time.'}
          </p>
        </div>
      </div>
    </section>
  )
}
