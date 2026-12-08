import { useState } from 'react'
import type { ReactNode } from 'react'
import { useLang } from '../i18n/lang'
import { ui } from '../data/content'
import { framingOptions, sizeOptions, subjectOptions, toneOptions } from '../data/artworks'
import { countryList, lanes } from '../data/logistics'
import type { LaneKey } from '../data/logistics'
import { originLabel, originTone } from '../services'
import SectionHeading from './SectionHeading'
import StrawArt from './StrawArt'
import { useQuoteOrigin } from './useQuoteOrigin'

const motifBySubject: Record<string, 'landscape' | 'peony' | 'portrait' | 'geometric' | 'architecture' | 'koi'> = {
  landscape: 'landscape',
  flora: 'peony',
  portrait: 'portrait',
  calligraphy: 'geometric',
  architecture: 'architecture',
  brand: 'geometric',
  pet: 'koi',
}

const toneByTone: Record<string, [string, string, string]> = {
  natural: ['#d9bb84', '#8c5f2c', '#fbf3e2'],
  warm: ['#c08f4e', '#4a2f1a', '#f0dfbd'],
  vivid: ['#cf7a4a', '#37506e', '#f8ead0'],
  mono: ['#b9b0a0', '#2e2018', '#f5f2ea'],
}

export default function CommissionPage({
  onTrack,
  onRfq,
  onLanded,
}: {
  onTrack: () => void
  onRfq: (spec: {
    subject: string
    size: string
    tone: string
    framing: string
    qty: number
    dest: string
    service: LaneKey
    rush: boolean
    insurance: boolean
  }) => void
  onLanded: (spec: {
    subject: string
    size: string
    tone: string
    framing: string
    qty: number
    dest: string
    service: LaneKey
    rush: boolean
    insurance: boolean
  }) => void
}) {
  const { t, lang } = useLang()
  const [spec, setSpec] = useState({
    subject: 'flora',
    size: 'm',
    tone: 'natural',
    framing: 'wood',
    qty: 1,
    dest: 'DE',
    service: 'art_air' as LaneKey,
    rush: false,
    insurance: true,
  })
  const [sent, setSent] = useState(false)

  const { quote: result, origin, liveMode } = useQuoteOrigin(spec)
  const size = sizeOptions.find((s) => s.key === spec.size) ?? sizeOptions[1]
  const tone = toneOptions.find((x) => x.key === spec.tone) ?? toneOptions[0]
  const framing = framingOptions.find((x) => x.key === spec.framing) ?? framingOptions[1]
  const subject = subjectOptions.find((x) => x.key === spec.subject) ?? subjectOptions[0]
  const lane = lanes.find((l) => l.key === spec.service) ?? lanes[1]

  const ratio = size.key === 's' ? 0.75 : size.key === 'm' ? 0.667 : size.key === 'l' ? 0.6 : 2

  return (
    <section id="commission" className="sect-commission">
      <div className="wrap">
        <SectionHeading eyebrow={ui.custom.eyebrow} title={ui.custom.title} intro={ui.custom.intro} />

        <div className="comm">
          <form className="comm-form" onSubmit={(e) => { e.preventDefault(); setSent(true) }}>
            <Field label={t(ui.custom.subject)}>
              <div className="chips">
                {subjectOptions.map((o) => (
                  <button
                    type="button"
                    key={o.key}
                    className={`chip ${spec.subject === o.key ? 'on' : ''}`}
                    onClick={() => setSpec({ ...spec, subject: o.key })}
                  >
                    {t(o.label)}
                    {o.multiplier !== 1 && (
                      <small>{o.multiplier > 1 ? `+${Math.round((o.multiplier - 1) * 100)}%` : `${Math.round((o.multiplier - 1) * 100)}%`}</small>
                    )}
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t(ui.custom.size)}>
              <div className="chips chips-4">
                {sizeOptions.map((o) => (
                  <button
                    type="button"
                    key={o.key}
                    className={`chip ${spec.size === o.key ? 'on' : ''}`}
                    onClick={() => setSpec({ ...spec, size: o.key })}
                  >
                    {o.label}
                    <small>{o.area} m²</small>
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t(ui.custom.tone)}>
              <div className="chips">
                {toneOptions.map((o) => (
                  <button
                    type="button"
                    key={o.key}
                    className={`chip tone-chip ${spec.tone === o.key ? 'on' : ''}`}
                    onClick={() => setSpec({ ...spec, tone: o.key })}
                  >
                    <span className="tone-sw" style={{ background: `linear-gradient(120deg, ${toneByTone[o.key].join(',')})` }} />
                    <span>
                      {t(o.label)}
                      <small>{t(o.note)}</small>
                    </span>
                  </button>
                ))}
              </div>
            </Field>

            <Field label={t(ui.custom.framing)}>
              <div className="chips">
                {framingOptions.map((o) => (
                  <button
                    type="button"
                    key={o.key}
                    className={`chip ${spec.framing === o.key ? 'on' : ''}`}
                    onClick={() => setSpec({ ...spec, framing: o.key })}
                  >
                    {t(o.label)}
                    <small>{o.price ? `+$${o.price}` : t(o.note)}</small>
                  </button>
                ))}
              </div>
            </Field>

            <div className="row-2">
              <Field label={t(ui.custom.qty)}>
                <div className="stepper">
                  <button type="button" onClick={() => setSpec({ ...spec, qty: Math.max(1, spec.qty - 1) })} aria-label="−">
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={spec.qty}
                    onChange={(e) => setSpec({ ...spec, qty: Math.min(500, Math.max(1, Number(e.target.value) || 1)) })}
                  />
                  <button type="button" onClick={() => setSpec({ ...spec, qty: Math.min(500, spec.qty + 1) })} aria-label="+">
                    +
                  </button>
                  {result.discount > 0 && <span className="tag tag-ok">{result.volumeDiscountLabel}</span>}
                </div>
              </Field>

              <Field label={t(ui.custom.dest)}>
                <select value={spec.dest} onChange={(e) => setSpec({ ...spec, dest: e.target.value })}>
                  {countryList.map((c) => (
                    <option key={c.code} value={c.code}>
                      {lang === 'zh' ? `${c.zh} ${c.code}` : `${c.en} (${c.code})`}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label={t(ui.custom.service)}>
              <div className="lane-opts">
                {lanes.map((l) => (
                  <button
                    type="button"
                    key={l.key}
                    className={`lane-opt ${spec.service === l.key ? 'on' : ''}`}
                    onClick={() => setSpec({ ...spec, service: l.key })}
                  >
                    <strong>{t(l.name)}</strong>
                    <small>
                      {l.dayRange[0]}–{l.dayRange[1]} {lang === 'zh' ? '天' : 'days'} · ${l.ratePerKg}/kg
                    </small>
                    <em>{l.humidityControlled ? (lang === 'zh' ? '恒湿舱' : 'Climate') : lang === 'zh' ? '普通舱' : 'Ambient'}</em>
                  </button>
                ))}
              </div>
            </Field>

            <div className="switches">
              <label className="switch">
                <input type="checkbox" checked={spec.rush} onChange={(e) => setSpec({ ...spec, rush: e.target.checked })} />
                <span>{t(ui.custom.rush)}</span>
              </label>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={spec.insurance}
                  onChange={(e) => setSpec({ ...spec, insurance: e.target.checked })}
                />
                <span>{t(ui.custom.insurance)}</span>
              </label>
            </div>

            <div className="comm-actions">
              <button type="submit" className="btn btn-primary">
                {t(ui.custom.submit)} <span aria-hidden>→</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setSpec({
                    subject: 'flora',
                    size: 'm',
                    tone: 'natural',
                    framing: 'wood',
                    qty: 1,
                    dest: 'DE',
                    service: 'art_air',
                    rush: false,
                    insurance: true,
                  })
                  setSent(false)
                }}
              >
                {t(ui.custom.reset)}
              </button>
            </div>

            {sent && (
              <div className="sent" role="status">
                <span className="seal seal-sm" aria-hidden>
                  ✓
                </span>
                <div>
                  <strong>{t(ui.custom.submitted)}</strong>
                  <p className="note">
                    {lang === 'zh'
                      ? `规格单号 BR-${Date.now().toString(36).toUpperCase().slice(-6)} · 已按 ${t(subject.label)} / ${size.label} / ${t(framing.label)} 派给对应工坊。`
                      : `Brief BR-${Date.now().toString(36).toUpperCase().slice(-6)} · routed to matching studios as ${t(subject.label)} / ${size.label} / ${t(framing.label)}.`}
                  </p>
                </div>
              </div>
            )}
          </form>

          <aside className="comm-summary">
            <div className="preview">
              <StrawArt motif={motifBySubject[spec.subject] ?? 'peony'} palette={toneByTone[spec.tone]} ratio={ratio} seed={spec.qty + 9} />
              <span className="preview-tag">{size.label}</span>
            </div>

            <div className="price">
              <div className="panel-head">
                <p className="price-label">{t(ui.custom.resultTotal)}</p>
                <span className={`pill ${originTone[origin]}`}>{t(originLabel[origin])}</span>
              </div>
              <p className="note">
                {t(origin === 'fallback' ? ui.services.degradedNote : liveMode ? ui.services.liveNote : ui.services.demoNote)}
              </p>
              <p className="price-value">
                ${result.total.toLocaleString()}
                <span className="price-unit">
                  {spec.qty > 1 ? `$${Math.round(result.total / spec.qty).toLocaleString()} / ${lang === 'zh' ? '件' : 'pc'}` : ''}
                </span>
              </p>
              <p className="price-lead">
                {t(ui.custom.resultLead)}:{' '}
                <strong>
                  {result.leadDays[0]}–{result.leadDays[1]} {t(ui.custom.days)}
                </strong>
              </p>

              <ul className="price-lines">
                <li>
                  <span>
                    {t(ui.custom.resultBase)} × {spec.qty}
                  </span>
                  <span>${result.artworkTotal.toLocaleString()}</span>
                </li>
                <li>
                  <span>{t(ui.custom.resultFreight)}</span>
                  <span>${Math.round(result.freight).toLocaleString()}</span>
                </li>
                <li>
                  <span>{t(ui.custom.resultPack)}</span>
                  <span>${result.crating.toLocaleString()}</span>
                </li>
                {result.insurance > 0 && (
                  <li>
                    <span>{lang === 'zh' ? '货物保险' : 'Insurance'}</span>
                    <span>${result.insurance.toLocaleString()}</span>
                  </li>
                )}
                {result.discount > 0 && (
                  <li className="ok">
                    <span>{lang === 'zh' ? '批量折扣' : 'Volume discount'}</span>
                    <span>{result.volumeDiscountLabel}</span>
                  </li>
                )}
              </ul>

              <div className="spec-sheet">
                <p className="sub-title-sm">{lang === 'zh' ? '规格单摘要' : 'Brief summary'}</p>
                <dl>
                  <div>
                    <dt>{t(ui.custom.subject)}</dt>
                    <dd>{t(subject.label)}</dd>
                  </div>
                  <div>
                    <dt>{t(ui.custom.size)}</dt>
                    <dd>{size.label}</dd>
                  </div>
                  <div>
                    <dt>{t(ui.custom.tone)}</dt>
                    <dd>{t(tone.label)}</dd>
                  </div>
                  <div>
                    <dt>{t(ui.custom.framing)}</dt>
                    <dd>{t(framing.label)}</dd>
                  </div>
                  <div>
                    <dt>{lang === 'zh' ? '线路' : 'Lane'}</dt>
                    <dd>{t(lane.name)}</dd>
                  </div>
                  <div>
                    <dt>{lang === 'zh' ? '计费重量' : 'Chargeable wt'}</dt>
                    <dd>{result.chargeableKg} kg</dd>
                  </div>
                </dl>
                <p className={`tag ${result.humiditySafe ? 'tag-ok' : 'tag-warn'}`}>
                  {result.humiditySafe
                    ? lang === 'zh'
                      ? '✓ 该线路为恒湿舱位'
                      : '✓ Climate-controlled lane selected'
                    : lang === 'zh'
                      ? '⚠ 该线路非恒湿，建议加调湿内衬'
                      : '⚠ Ambient lane — add a moisture liner'}
                </p>
              </div>

              <p className="note mt-16">{t(ui.custom.disclaimer)}</p>
              <p className="note">{t(ui.custom.craftTie)}</p>
              <div className="comm-cross">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onRfq(spec)}>
                  {t(ui.custom.toRfq)} <span aria-hidden>→</span>
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onLanded(spec)}>
                  {t(ui.custom.toLanded)} <span aria-hidden>→</span>
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={onTrack}>
                  {t(ui.nav.logistics)} <span aria-hidden>→</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      {children}
    </div>
  )
}
