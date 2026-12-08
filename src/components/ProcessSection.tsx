import { useMemo, useState } from 'react'
import { useLang } from '../i18n/lang'
import { ui, craftSteps } from '../data/content'
import { sizeOptions, subjectOptions } from '../data/artworks'
import type { LaneKey } from '../data/logistics'
import { craftBreakdown, LABOR_USD_PER_HOUR } from '../engine/craft'
import type { SpecInput } from '../engine/pricing'
import SectionHeading from './SectionHeading'

export default function ProcessSection() {
  const { t, lang } = useLang()
  const [size, setSize] = useState('m')
  const [subject, setSubject] = useState('landscape')

  const spec: SpecInput = {
    subject,
    size,
    tone: 'natural',
    framing: 'wood',
    qty: 1,
    dest: 'DE',
    service: 'art_air' as LaneKey,
    rush: false,
    insurance: false,
  }
  const bd = useMemo(() => craftBreakdown(spec), [size, subject])
  const sizeOpt = sizeOptions.find((s) => s.key === size) ?? sizeOptions[1]

  const money = (n: number): string => `$${n.toLocaleString()}`
  const days = (h: number): string => (h / 8).toFixed(1)
  const pool = [
    { label: ui.process.laborLabel, value: bd.labor, tone: 'gold' as const },
    { label: ui.process.materialLabel, value: bd.material, tone: 'moss' as const },
    { label: ui.process.overheadLabel, value: bd.overhead, tone: 'ink' as const },
    { label: ui.process.framingLabel, value: bd.framing, tone: 'cinnabar' as const },
  ]
  const poolTotal = pool.reduce((s, x) => s + x.value, 0)

  return (
    <section id="process" className="sect-process">
      <div className="wrap">
        <SectionHeading eyebrow={ui.process.eyebrow} title={ui.process.title} intro={ui.process.intro} />

        <div className="craft-link-panel card">
          <div>
            <p className="sub-title-sm">{t(ui.process.linkTitle)}</p>
            <p className="note">{t(ui.process.linkIntro)}</p>
          </div>
          <div className="craft-controls">
            <span className="field-label">{t(ui.process.sizeLabel)}</span>
            <div className="chips">
              {sizeOptions.map((s) => (
                <button
                  type="button"
                  key={s.key}
                  className={`chip chip-sm ${size === s.key ? 'on' : ''}`}
                  onClick={() => setSize(s.key)}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <span className="field-label">{t(ui.process.subjectLabel)}</span>
            <div className="chips">
              {subjectOptions.map((s) => (
                <button
                  type="button"
                  key={s.key}
                  className={`chip chip-sm ${subject === s.key ? 'on' : ''}`}
                  onClick={() => setSubject(s.key)}
                >
                  {t(s.label)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="craft">
          {craftSteps.map((s, i) => {
            const row = bd.steps.find((x) => x.step.n === s.n)
            const hours = row?.hours ?? 0
            return (
              <div className="craft-step" key={s.n} style={{ ['--i' as string]: i }}>
                <span className="craft-n">{s.n.padStart(2, '0')}</span>
                <h4>{t(s.name)}</h4>
                <p>{t(s.note)}</p>
                <div className="craft-hours">
                  <strong>{hours.toFixed(1)}</strong>
                  <span>{lang === 'zh' ? '小时' : 'h'}</span>
                </div>
                <span className="craft-bar" aria-hidden>
                  <span style={{ width: `${Math.round((hours / (bd.heaviest.hours || 1)) * 100)}%` }} />
                </span>
                <p className="craft-qc">{t(s.qc)}</p>
                <p className="craft-meta">
                  <span>{t(s.role)}</span>
                  <span className={`tag ${s.packable ? 'tag-ok' : 'tag-quiet'}`}>
                    {t(s.packable ? ui.process.packLabel : ui.process.seqLabel)}
                  </span>
                </p>
                {i < craftSteps.length - 1 && <span className="craft-link" aria-hidden />}
              </div>
            )
          })}
        </div>

        <div className="craft-cost">
          <div className="craft-cost-lines">
            <div className="ccc">
              <span className="ccc-k">{t(ui.process.totalHours)}</span>
              <strong className="ccc-v">
                {bd.totalHours.toFixed(1)} h
                <small>
                  ≈ {days(bd.totalHours)} {t(ui.process.daysLabel)}
                </small>
              </strong>
            </div>
            <div className="ccc">
              <span className="ccc-k">{t(ui.process.perHour)}</span>
              <strong className="ccc-v">
                {money(LABOR_USD_PER_HOUR)}
                <small>/ h</small>
              </strong>
            </div>
            <div className="ccc">
              <span className="ccc-k">{t(ui.process.heaviestLabel)}</span>
              <strong className="ccc-v">
                {t(bd.heaviest.step.name)}
                <small>
                  {bd.heaviest.hours.toFixed(1)} h · {money(bd.heaviest.cost)}
                </small>
              </strong>
            </div>
            <div className="ccc">
              <span className="ccc-k">{t(ui.process.unitTie)}</span>
              <strong className="ccc-v">
                {money(bd.unit)}
                <small>
                  {lang === 'zh' ? `${sizeOpt.label} · 实木框` : `${sizeOpt.label} · wood frame`}
                </small>
              </strong>
            </div>
          </div>

          <ul className="craft-pool">
            {pool.map((p) => (
              <li key={p.label.zh} className={`pool-${p.tone}`}>
                <span className="pool-label">{t(p.label)}</span>
                <span className="pool-bar" aria-hidden>
                  <span style={{ width: `${poolTotal ? Math.round((p.value / poolTotal) * 100) : 0}%` }} />
                </span>
                <span className="pool-value">
                  {money(p.value)}
                  <small>{poolTotal ? `${Math.round((p.value / poolTotal) * 100)}%` : '0%'}</small>
                </span>
              </li>
            ))}
          </ul>

          <p className="note">
            {lang === 'zh'
              ? `全部串行需要 ${days(bd.totalHours)} 个手工日；把 ${bd.packableCount} 道可拆包工序并行派发后，关键路径降到 ${days(bd.parallelHours)} 个手工日。`
              : `Run in order that is ${days(bd.totalHours)} maker-days. Once the ${bd.packableCount} packable steps are farmed out in parallel, the critical path falls to ${days(bd.parallelHours)} maker-days.`}
          </p>
          <p className="note">{t(ui.process.parallelNote)}</p>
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
