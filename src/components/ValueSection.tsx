import { useLang } from '../i18n/lang'
import { ui, valuePillars } from '../data/content'
import SectionHeading from './SectionHeading'

export default function ValueSection() {
  const { t, lang } = useLang()

  return (
    <section id="value" className="sect-value">
      <div className="wrap">
        <SectionHeading eyebrow={ui.value.eyebrow} title={ui.value.title} intro={ui.value.intro} />

        <div className="grid g2 value-grid">
          {valuePillars.map((p, i) => (
            <article className={`value card ${p.key}`} key={p.key} style={{ ['--i' as string]: i }}>
              <div className="value-top">
                <span className="value-mark" aria-hidden>
                  {p.mark}
                </span>
                <h3>{lang === 'zh' ? p.title.zh : p.title.en}</h3>
              </div>
              <p className="value-sum">{lang === 'zh' ? p.summary.zh : p.summary.en}</p>
              <ul className="value-points">
                {p.points.map((pt) => (
                  <li key={pt.zh}>{t(pt)}</li>
                ))}
              </ul>
              <p className="value-alt">{lang === 'zh' ? p.summary.en : p.summary.zh}</p>
            </article>
          ))}
        </div>

        <div className="value-verdict">
          <p className="eyebrow">{lang === 'zh' ? '一句话' : 'In one line'}</p>
          <blockquote>
            {lang === 'zh' ? (
              <>
                只算经济账，麦秆画是一门<em>小生意</em>；
                把文化、社会与生态三项一起计入，它才是一门<em>值得做品牌的生意</em>——
                因为它同时解决了秸秆出路、乡村就业与非遗传承三个外部性问题。
              </>
            ) : (
              <>
                Counted in money alone, straw painting is a <em>small trade</em>. Add cultural, social and
                ecological value and it becomes a <em>brandable business</em> — because one order simultaneously
                answers straw disposal, rural employment and heritage succession.
              </>
            )}
          </blockquote>
        </div>
      </div>
    </section>
  )
}
