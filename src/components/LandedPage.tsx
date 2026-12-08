import { useMemo, useState } from 'react'
import { useLang } from '../i18n/lang'
import { ui } from '../data/content'
import { sizeOptions, subjectOptions } from '../data/artworks'
import { countryList, lanes } from '../data/logistics'
import type { LaneKey } from '../data/logistics'
import { channels, tariffFor } from '../data/landed'
import { estimateSpec } from '../engine/pricing'
import { landedCost } from '../engine/landed'
import type { LandedInput } from '../engine/landed'
import SectionHeading from './SectionHeading'
import { StackBar } from './Bars'

const money = (n: number): string => `$${Math.round(n).toLocaleString()}`
const pctOf = (n: number): string => `${Math.round(n * 1000) / 10}%`

export default function LandedPage({
  prefill,
  onRfq,
  onTrack,
}: {
  prefill?: Partial<LandedInput>
  onRfq: () => void
  onTrack: () => void
}) {
  const { t, lang } = useLang()

  const [basis, setBasis] = useState<'spec' | 'manual'>(prefill?.factoryUnit ? 'manual' : 'spec')
  const [spec, setSpec] = useState({
    subject: 'landscape',
    size: 'm',
    dest: 'DE',
    lane: 'art_air' as LaneKey,
    qty: 12,
  })
  const [manual, setManual] = useState({
    factoryUnit: prefill?.factoryUnit ?? 1060,
    dest: prefill?.dest ?? 'DE',
    lane: (prefill?.lane ?? 'art_air') as LaneKey,
    qty: prefill?.qty ?? 12,
    freightUnit: prefill?.freightUnit ?? 0,
    packUnit: prefill?.packUnit ?? 0,
  })

  const [damage, setDamage] = useState(prefill?.damage ?? 0.03)
  const [lastMile, setLastMile] = useState(prefill?.lastMileUnit ?? 60)
  const [paymentFee, setPaymentFee] = useState(prefill?.paymentFee ?? 0.025)
  const [platformFee, setPlatformFee] = useState(prefill?.platformFee ?? 0.04)
  const [channel, setChannel] = useState(prefill?.channel ?? 'dtc')

  const fromSpec = useMemo(() => {
    const r = estimateSpec({
      subject: spec.subject,
      size: spec.size,
      tone: 'natural',
      framing: 'wood',
      qty: spec.qty,
      dest: spec.dest,
      service: spec.lane,
      rush: false,
      insurance: false,
    })
    return {
      factoryUnit: r.unitArtwork,
      qty: spec.qty,
      dest: spec.dest,
      lane: spec.lane,
      freightUnit: r.freight / spec.qty,
      packUnit: r.crating / spec.qty,
      insureUnit: 0,
      weightKg: r.chargeableKg,
    }
  }, [spec])

  const active: LandedInput = basis === 'spec' ? fromSpec : manual
  const tariff = tariffFor(active.dest)
  const res = useMemo(() => landedCost({ ...active, damage, lastMileUnit: lastMile, paymentFee, platformFee, channel }), [
    active,
    damage,
    lastMile,
    paymentFee,
    platformFee,
    channel,
  ])

  const thin = res.margin < 0.25

  return (
    <section id="landed" className="sect-landed">
      <div className="wrap">
        <SectionHeading eyebrow={ui.landed.eyebrow} title={ui.landed.title} intro={ui.landed.intro} />

        <div className="comm">
          <form className="comm-form" onSubmit={(e) => e.preventDefault()}>
            <div className="filters" role="tablist" aria-label={lang === 'zh' ? '成本来源' : 'Cost basis'}>
              {(
                [
                  ['spec', ui.landed.useSpec],
                  ['manual', ui.landed.useManual],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={basis === key}
                  className={`filter ${basis === key ? 'on' : ''}`}
                  onClick={() => setBasis(key)}
                >
                  {t(label)}
                </button>
              ))}
            </div>

            {basis === 'spec' ? (
              <>
                <div className="field">
                  <span className="field-label">{t(ui.custom.subject)}</span>
                  <div className="chips">
                    {subjectOptions.map((o) => (
                      <button
                        type="button"
                        key={o.key}
                        className={`chip ${spec.subject === o.key ? 'on' : ''}`}
                        onClick={() => setSpec({ ...spec, subject: o.key })}
                      >
                        {t(o.label)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <span className="field-label">{t(ui.custom.size)}</span>
                  <div className="chips chips-4">
                    {sizeOptions.map((o) => (
                      <button
                        type="button"
                        key={o.key}
                        className={`chip ${spec.size === o.key ? 'on' : ''}`}
                        onClick={() => setSpec({ ...spec, size: o.key })}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="field">
                <span className="field-label">{t(ui.landed.factoryPrice)}</span>
                <input
                  className="text"
                  type="number"
                  min={0}
                  value={manual.factoryUnit}
                  onChange={(e) => setManual({ ...manual, factoryUnit: Math.max(0, Number(e.target.value) || 0) })}
                />
              </div>
            )}

            <div className="row-2">
              <div className="field">
                <span className="field-label">{t(ui.landed.qty)}</span>
                <input
                  className="text"
                  type="number"
                  min={1}
                  max={2000}
                  value={active.qty}
                  onChange={(e) => {
                    const qty = Math.min(2000, Math.max(1, Number(e.target.value) || 1))
                    if (basis === 'spec') setSpec({ ...spec, qty }); else setManual({ ...manual, qty })
                  }}
                />
              </div>
              <div className="field">
                <span className="field-label">{t(ui.landed.market)}</span>
                <select
                  value={active.dest}
                  onChange={(e) => (basis === 'spec' ? setSpec({ ...spec, dest: e.target.value }) : setManual({ ...manual, dest: e.target.value }))}
                >
                  {countryList.map((c) => (
                    <option key={c.code} value={c.code}>
                      {lang === 'zh' ? `${c.zh} ${c.code}` : `${c.en} (${c.code})`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <span className="field-label">{t(ui.landed.lane)}</span>
              <div className="chips">
                {lanes.map((l) => (
                  <button
                    type="button"
                    key={l.key}
                    className={`chip ${active.lane === l.key ? 'on' : ''}`}
                    onClick={() => (basis === 'spec' ? setSpec({ ...spec, lane: l.key }) : setManual({ ...manual, lane: l.key }))}
                  >
                    {t(l.name)}
                    <small>
                      {l.dayRange[0]}–{l.dayRange[1]} {lang === 'zh' ? '天' : 'd'}
                    </small>
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">{t(ui.landed.channel)}</span>
              <div className="chips">
                {channels.map((c) => (
                  <button
                    type="button"
                    key={c.key}
                    className={`chip ${channel === c.key ? 'on' : ''}`}
                    onClick={() => setChannel(c.key)}
                    title={t(c.note)}
                  >
                    {t(c.label)}
                    <small>×{c.multiple}</small>
                  </button>
                ))}
              </div>
            </div>

            <Slider label={ui.landed.dutyRate} value={tariff.duty} readOnly note={ui.landed.dutyNote} />
            <Slider label={ui.landed.taxRate} value={tariff.vat} readOnly note={ui.landed.dutyNote} />
            <Slider label={ui.landed.damage} value={damage} onChange={setDamage} min={0} max={0.12} />
            <Slider label={ui.landed.paymentFee} value={paymentFee} onChange={setPaymentFee} min={0} max={0.08} />
            <Slider label={ui.landed.platformFee} value={platformFee} onChange={setPlatformFee} min={0} max={0.15} />

            <div className="field">
              <span className="field-label">
                {t(ui.landed.lastMile)} · {money(lastMile)}
              </span>
              <input
                type="range"
                min={0}
                max={400}
                step={5}
                value={lastMile}
                onChange={(e) => setLastMile(Number(e.target.value))}
              />
            </div>

            <div className="comm-actions">
              <button type="button" className="btn btn-ghost" onClick={onRfq}>
                {t(ui.custom.toRfq)} <span aria-hidden>→</span>
              </button>
              <button type="button" className="btn btn-ghost" onClick={onTrack}>
                {t(ui.nav.logistics)} <span aria-hidden>→</span>
              </button>
            </div>
          </form>

          <aside className="comm-summary">
            <div className="price">
              <p className="price-label">{t(ui.landed.landedUnit)}</p>
              <p className="price-value">
                {money(res.landedUnit)}
                <span className="price-unit">
                  {active.qty > 1 ? `${money(res.landedUnit * active.qty)} / ${lang === 'zh' ? '批' : 'batch'}` : ''}
                </span>
              </p>
              <p className="price-lead">
                {t(ui.landed.retail)}: <strong>{money(res.retail)}</strong> · {t(ui.landed.grossMargin)}:{' '}
                <strong>{pctOf(res.margin)}</strong>
              </p>

              <ul className="quote-lines">
                {res.lines.map((l) => (
                  <li key={l.key} className={l.share < 0.03 ? 'quiet' : ''}>
                    <span>{t(l.label)}</span>
                    <span>
                      {money(l.unit)} <small>{pctOf(l.share)}</small>
                    </span>
                  </li>
                ))}
              </ul>

              <div className="landed-stack">
                <p className="sub-title-sm">{t(ui.landed.recutTitle)}</p>
                <StackBar items={res.lines.map((l) => ({ label: l.label, share: l.share }))} sumLabel={ui.landed.resultTitle} />
              </div>

              <div className="landed-vs">
                <p className="sub-title-sm">{t(ui.landed.vsOld)}</p>
                <div className="vs-row">
                  <span>{lang === 'zh' ? '自己定制直采' : 'Commission direct'}</span>
                  <span className={`bar-track ${thin ? '' : 'bar-gold'}`}>
                    <span className="bar-fill" style={{ width: `${Math.round((res.margin / Math.max(res.margin, res.oldMargin, 0.01)) * 100)}%` }} />
                  </span>
                  <strong>{pctOf(res.margin)}</strong>
                </div>
                <div className="vs-row">
                  <span>{lang === 'zh' ? '从进口批发商拿货' : 'Buy from an importer'}</span>
                  <span className="bar-track bar-cinnabar">
                    <span className="bar-fill" style={{ width: `${Math.round((res.oldMargin / Math.max(res.margin, res.oldMargin, 0.01)) * 100)}%` }} />
                  </span>
                  <strong>{pctOf(res.oldMargin)}</strong>
                </div>
                <p className="note">
                  {lang === 'zh'
                    ? `单件到手 ${money(res.landedUnit)}，从进口商拿货则是 ${money(res.oldUnit)}；每件差额 ${money(Math.abs(res.marginGap))}。`
                    : `Landed yourself ${money(res.landedUnit)} versus ${money(res.oldUnit)} through an importer — ${money(Math.abs(res.marginGap))} apart per piece.`}
                </p>
                <p className="note">{t(ui.landed.vsOldNote)}</p>
              </div>

              <ul className="price-lines">
                <li>
                  <span>{t(ui.landed.breakEven)}</span>
                  <span>{Number.isFinite(res.breakEvenQty) ? res.breakEvenQty : '—'}</span>
                </li>
                <li>
                  <span>{t(ui.landed.markup)}</span>
                  <span>×{channels.find((c) => c.key === channel)?.multiple}</span>
                </li>
                <li className="quiet">
                  <span>{lang === 'zh' ? '回款周期' : 'Payment terms'}</span>
                  <span>
                    {res.channelDays} {lang === 'zh' ? '天' : 'd'}
                  </span>
                </li>
              </ul>

              <p className={`tag ${thin ? 'tag-warn' : 'tag-ok'}`}>
                {thin ? `⚠ ${t(ui.landed.lowMargin)}` : `✓ ${t(ui.landed.okMargin)}`}
              </p>
              {tariff.plantDocs && <p className="tag tag-warn mt-16">{t(ui.landed.plantRisk)}</p>}
              <p className="note mt-16">{t(ui.landed.disclaimer)}</p>
              <p className="note">{t(tariff.note)}</p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}

function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 0.3,
  readOnly,
  note,
}: {
  label: { zh: string; en: string }
  value: number
  onChange?: (n: number) => void
  min?: number
  max?: number
  readOnly?: boolean
  note?: { zh: string; en: string }
}) {
  const { t, lang } = useLang()
  return (
    <div className="field">
      <span className="field-label">
        {t(label)} · {pctOf(value)}
        {readOnly && <small className="mono-sm"> {lang === 'zh' ? '（按目的国取示意税率）' : '(illustrative rate for this market)'}</small>}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={0.005}
        value={value}
        disabled={readOnly}
        onChange={(e) => onChange?.(Number(e.target.value))}
      />
      {readOnly && note && <p className="note">{t(note)}</p>}
    </div>
  )
}
