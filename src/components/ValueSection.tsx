import { useState } from 'react'
import { useLang } from '../i18n/lang'
import { ui, valueLedger, valuePillars } from '../data/content'
import SectionHeading from './SectionHeading'
import Bars, { StackBar } from './Bars'

const pct = (share: number): string => `${Math.round(share * 100)}%`

export default function ValueSection() {
  const { t, lang } = useLang()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [viewKey, setViewKey] = useState<'traditional' | 'platform'>('traditional')

  const view = valueLedger.find((v) => v.key === viewKey) ?? valueLedger[0]
  const other = valueLedger.find((v) => v.key !== viewKey) ?? valueLedger[1]
  const sum = view.lines.reduce((s, l) => s + l.share, 0)
  const gap = view.makerShare - other.makerShare

  return (
    <section id="value" className="sect-value">
      <div className="wrap">
        <SectionHeading eyebrow={ui.value.eyebrow} title={ui.value.title} intro={ui.value.intro} />

        <p className="note">{t(ui.value.metricsHint)}</p>
        <div className="grid g2 value-grid">
          {valuePillars.map((p, i) => {
            const open = openKey === p.key
            return (
              <article className={`value card ${p.key} ${open ? 'open' : ''}`} key={p.key} style={{ ['--i' as string]: i }}>
                <h3 className="value-h3">
                  <button
                    type="button"
                    className="value-top"
                    onClick={() => setOpenKey(open ? null : p.key)}
                    aria-expanded={open}
                  >
                    <span className="value-mark" aria-hidden>
                      {p.mark}
                    </span>
                    <span className="value-head">
                      {lang === 'zh' ? p.title.zh : p.title.en}
                      <small>
                        {open
                          ? lang === 'zh'
                            ? '收起指标'
                            : 'Hide indicators'
                          : lang === 'zh'
                            ? '展开这一维的指标'
                            : "Show this dimension's indicators"}
                      </small>
                    </span>
                    <span className={`value-caret ${open ? 'up' : ''}`} aria-hidden>
                      ⌄
                    </span>
                  </button>
                </h3>

                <p className="value-sum">{lang === 'zh' ? p.summary.zh : p.summary.en}</p>
                <ul className="value-points">
                  {p.points.map((pt) => (
                    <li key={pt.zh}>{t(pt)}</li>
                  ))}
                </ul>

                {open && (
                  <div className="value-metrics">
                    <p className="sub-title-sm">{t(ui.value.metricsTitle)}</p>
                    {p.metrics.map((m) => (
                      <div className="metric" key={m.label.zh}>
                        <div className="metric-head">
                          <span className="metric-label">{t(m.label)}</span>
                          <strong className="metric-value">{t(m.value)}</strong>
                        </div>
                        <Bars items={[{ label: m.label, display: m.value, share: m.share }]} />
                        <p className="metric-caption">{t(m.caption)}</p>
                      </div>
                    ))}
                  </div>
                )}

                <p className="value-alt">{lang === 'zh' ? p.summary.en : p.summary.zh}</p>
              </article>
            )
          })}
        </div>

        <div className="ledger">
          <div className="ledger-head">
            <div>
              <p className="sub-title">{t(ui.value.ledgerTitle)}</p>
              <p className="note">{t(ui.value.ledgerIntro)}</p>
            </div>
            <div className="filters" role="tablist" aria-label={lang === 'zh' ? '算法' : 'Accounting view'}>
              {valueLedger.map((v) => (
                <button
                  key={v.key}
                  role="tab"
                  aria-selected={viewKey === v.key}
                  className={`filter ${viewKey === v.key ? 'on' : ''}`}
                  onClick={() => setViewKey(v.key)}
                >
                  {t(v.label)}
                  <span className="filter-n">{pct(v.makerShare)}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="ledger-caption">{t(view.caption)}</p>

          <StackBar
            items={view.lines.map((l) => ({ label: l.who, share: l.share }))}
            sumLabel={ui.value.ledgerCheck}
          />

          <ul className="ledger-notes">
            {view.lines.map((l, i) => (
              <li key={l.who.zh}>
                <span className={`ledger-dot tone-${i % 8}`} aria-hidden />
                <strong>{t(l.who)}</strong>
                <span className="ledger-share">{pct(l.share)}</span>
                <p>{t(l.note)}</p>
              </li>
            ))}
          </ul>

          <div className="ledger-foot">
            <span className={`tag ${Math.abs(sum - 1) < 0.005 ? 'tag-ok' : 'tag-warn'}`}>
              {t(ui.value.ledgerCheck)} {pct(sum)}
            </span>
            <span className="tag tag-quiet">
              {t(ui.value.makerShareLabel)} {pct(view.makerShare)}
              {gap !== 0 && ` (${gap > 0 ? '+' : '−'}${pct(Math.abs(gap))})`}
            </span>
          </div>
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
