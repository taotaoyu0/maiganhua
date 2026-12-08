import { useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useLang } from '../i18n/lang'
import type { Bi } from '../i18n/lang'
import { ui } from '../data/content'
import { framingOptions, sizeOptions, subjectOptions, toneOptions } from '../data/artworks'
import { countryList, lanes } from '../data/logistics'
import { buyerTypes, intents, requirements, rfqFlow, studioByKey } from '../data/inquiry'
import type { LaneKey } from '../data/logistics'
import { landedCost } from '../engine/landed'
import { originLabel, originTone } from '../services'
import {
  buildRfq,
  clearRfqs,
  emptyRfq,
  loadRfqs,
  removeRfq,
  rfqSummary,
  saveRfq,
  routeStudios,
} from '../engine/inquiry'
import type { RfqInput, RfqRecord } from '../engine/inquiry'
import SectionHeading from './SectionHeading'
import { useQuoteOrigin } from './useQuoteOrigin'

const toneSwatch: Record<string, [string, string, string]> = {
  natural: ['#d9bb84', '#8c5f2c', '#fbf3e2'],
  warm: ['#c08f4e', '#4a2f1a', '#f0dfbd'],
  vivid: ['#cf7a4a', '#37506e', '#f8ead0'],
  mono: ['#b9b0a0', '#2e2018', '#f5f2ea'],
}

export default function RfqPage({
  prefill,
  onLanded,
  onOrder,
  onAsk,
}: {
  prefill?: Partial<RfqInput>
  onLanded: (spec: RfqInput) => void
  onOrder: (record: RfqRecord) => void
  onAsk: () => void
}) {
  const { t, lang } = useLang()
  const [form, setForm] = useState<RfqInput>({ ...emptyRfq, ...prefill })
  const [record, setRecord] = useState<RfqRecord | null>(null)
  const [errors, setErrors] = useState<Bi[]>([])
  const [saved, setSaved] = useState<RfqRecord[]>(() => loadRfqs())
  const [copied, setCopied] = useState<string>('')
  const sheetRef = useRef<HTMLPreElement>(null)

  const set = <K extends keyof RfqInput>(key: K, value: RfqInput[K]) => setForm((f) => ({ ...f, [key]: value }))
  const toggleMust = (key: string) =>
    setForm((f) => ({ ...f, musts: f.musts.includes(key) ? f.musts.filter((m) => m !== key) : [...f.musts, key] }))

  const spec = useMemo(
    () => ({
      subject: form.subject,
      size: form.size,
      tone: form.tone,
      framing: form.framing,
      qty: Math.max(1, Math.round(form.qty) || 1),
      dest: form.dest,
      service: form.service as LaneKey,
      rush: form.rush,
      insurance: form.insurance,
    }),
    [form],
  )
  const { quote, origin, liveMode } = useQuoteOrigin(spec)
  const adds = requirements.reduce(
    (acc, r) => (form.musts.includes(r.key) ? { usd: acc.usd + r.addUsd, days: acc.days + r.addDays } : acc),
    { usd: 0, days: 0 },
  )
  const landed = useMemo(
    () =>
      landedCost({
        factoryUnit: quote.unitArtwork + adds.usd,
        qty: spec.qty,
        dest: spec.dest,
        lane: spec.service,
        freightUnit: quote.freight / spec.qty,
        packUnit: quote.crating / spec.qty,
        insureUnit: quote.insurance / spec.qty,
        weightKg: quote.chargeableKg,
      }),
    [quote, spec, adds.usd, adds.days],
  )
  const routed = useMemo(() => routeStudios(form.subject, spec.qty, form.size), [form.subject, form.size, spec.qty])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const out = buildRfq(form)
    if (!out.ok) {
      setErrors(out.errors)
      setRecord(null)
      return
    }
    setErrors([])
    setRecord(out.record)
    setSaved(saveRfq(out.record))
    setCopied('')
    if (prefill) window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function copy() {
    if (!record) return
    const text = rfqSummary(record, lang)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(t(ui.rfq.copied))
    } catch {
      // Clipboard permission is commonly denied; selecting the text still gets the job done.
      sheetRef.current?.querySelector('textarea')?.select?.()
      setCopied(t(ui.rfq.copyFailed))
    }
  }

  return (
    <section id="rfq" className="sect-rfq">
      <div className="wrap">
        <SectionHeading eyebrow={ui.rfq.eyebrow} title={ui.rfq.title} intro={ui.rfq.intro} />

        <div className="rfq">
          <form className="comm-form rfq-form" onSubmit={submit}>
            <p className="sub-title-sm">{t(ui.rfq.buyerTitle)}</p>
            <div className="chips">
              {buyerTypes.map((b) => (
                <button
                  type="button"
                  key={b.key}
                  className={`chip ${form.buyerType === b.key ? 'on' : ''}`}
                  onClick={() => set('buyerType', b.key)}
                  title={t(b.note)}
                >
                  {t(b.label)}
                </button>
              ))}
            </div>

            <div className="row-2">
              <Field label={t(ui.rfq.name)}>
                <input
                  className="text"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder={t(ui.rfq.namePlaceholder)}
                  autoComplete="name"
                />
              </Field>
              <Field label={t(ui.rfq.email)}>
                <input
                  className="text"
                  type="email"
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                  placeholder={t(ui.rfq.emailPlaceholder)}
                  autoComplete="email"
                />
              </Field>
            </div>

            <p className="sub-title-sm">{t(ui.rfq.intentTitle)}</p>
            <div className="chips">
              {intents.map((it) => (
                <button
                  type="button"
                  key={it.key}
                  className={`chip ${form.intent === it.key ? 'on' : ''}`}
                  onClick={() => set('intent', it.key)}
                  title={t(it.note)}
                >
                  {t(it.label)}
                </button>
              ))}
            </div>

            <p className="sub-title-sm mt-16">{t(ui.rfq.specTitle)}</p>
            <Field label={t(ui.custom.subject)}>
              <div className="chips">
                {subjectOptions.map((o) => (
                  <button
                    type="button"
                    key={o.key}
                    className={`chip ${form.subject === o.key ? 'on' : ''}`}
                    onClick={() => set('subject', o.key)}
                  >
                    {t(o.label)}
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
                    className={`chip ${form.size === o.key ? 'on' : ''}`}
                    onClick={() => set('size', o.key)}
                  >
                    {o.label}
                    <small>{o.area} m²</small>
                  </button>
                ))}
              </div>
            </Field>

            <div className="row-2">
              <Field label={t(ui.custom.tone)}>
                <div className="chips">
                  {toneOptions.map((o) => (
                    <button
                      type="button"
                      key={o.key}
                      className={`chip tone-chip ${form.tone === o.key ? 'on' : ''}`}
                      onClick={() => set('tone', o.key)}
                    >
                      <span className="tone-sw" style={{ background: `linear-gradient(120deg, ${toneSwatch[o.key].join(',')})` }} />
                      <span>{t(o.label)}</span>
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={t(ui.custom.framing)}>
                <select value={form.framing} onChange={(e) => set('framing', e.target.value)}>
                  {framingOptions.map((o) => (
                    <option key={o.key} value={o.key}>
                      {t(o.label)}
                      {o.price ? ` (+$${o.price})` : ''}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="row-2">
              <Field label={t(ui.rfq.qtyTotal)}>
                <div className="stepper">
                  <button type="button" onClick={() => set('qty', Math.max(1, spec.qty - 1))} aria-label="−">
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={form.qty}
                    onChange={(e) => set('qty', Math.min(2000, Math.max(1, Number(e.target.value) || 1)))}
                  />
                  <button type="button" onClick={() => set('qty', Math.min(2000, spec.qty + 10))} aria-label="+10">
                    +10
                  </button>
                </div>
              </Field>
              <Field label={t(ui.rfq.market)}>
                <select value={form.dest} onChange={(e) => set('dest', e.target.value)}>
                  {countryList.map((c) => (
                    <option key={c.code} value={c.code}>
                      {lang === 'zh' ? `${c.zh} ${c.code}` : `${c.en} (${c.code})`}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="row-2">
              <Field label={t(ui.rfq.budget)}>
                <input
                  className="text"
                  type="number"
                  min={0}
                  value={form.budget || ''}
                  placeholder={lang === 'zh' ? '可留空' : 'optional'}
                  onChange={(e) => set('budget', Math.max(0, Number(e.target.value) || 0))}
                />
              </Field>
              <Field label={t(ui.rfq.byDate)}>
                <input className="text" type="date" value={form.byDate} onChange={(e) => set('byDate', e.target.value)} />
              </Field>
            </div>

            <Field label={t(ui.custom.service)}>
              <div className="chips">
                {lanes.map((l) => (
                  <button
                    type="button"
                    key={l.key}
                    className={`chip ${form.service === l.key ? 'on' : ''}`}
                    onClick={() => set('service', l.key)}
                  >
                    {t(l.name)}
                    <small>
                      {l.dayRange[0]}–{l.dayRange[1]} {lang === 'zh' ? '天' : 'd'}
                    </small>
                  </button>
                ))}
              </div>
            </Field>

            <p className="sub-title-sm mt-16">{t(ui.rfq.mustTitle)}</p>
            <div className="musts">
              {requirements.map((r) => (
                <label className={`must ${form.musts.includes(r.key) ? 'on' : ''}`} key={r.key}>
                  <input type="checkbox" checked={form.musts.includes(r.key)} onChange={() => toggleMust(r.key)} />
                  <span>
                    <strong>{t(r.label)}</strong>
                    <small>{t(r.note)}</small>
                  </span>
                  <em>
                    {r.addUsd ? `+$${r.addUsd}` : ''}
                    {r.addDays ? ` +${r.addDays}${lang === 'zh' ? '天' : 'd'}` : ''}
                  </em>
                </label>
              ))}
            </div>

            <Field label={t(ui.rfq.reference)}>
              <textarea
                className="text"
                rows={2}
                value={form.reference}
                onChange={(e) => set('reference', e.target.value)}
                placeholder={t(ui.rfq.referencePlaceholder)}
              />
            </Field>
            <Field label={t(ui.rfq.notes)}>
              <textarea
                className="text"
                rows={2}
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
                placeholder={t(ui.rfq.notesPlaceholder)}
              />
            </Field>

            <div className="switches">
              <label className="switch">
                <input type="checkbox" checked={form.rush} onChange={(e) => set('rush', e.target.checked)} />
                <span>{t(ui.custom.rush)}</span>
              </label>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={form.insurance}
                  onChange={(e) => set('insurance', e.target.checked)}
                />
                <span>{t(ui.custom.insurance)}</span>
              </label>
            </div>

            {errors.length > 0 && (
              <ul className="rfq-errors" role="alert">
                {errors.map((e) => (
                  <li key={e.zh}>{t(e)}</li>
                ))}
              </ul>
            )}

            <div className="comm-actions">
              <button type="submit" className="btn btn-primary">
                {t(ui.rfq.submit)} <span aria-hidden>→</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setForm({ ...emptyRfq, ...prefill })
                  setRecord(null)
                  setErrors([])
                }}
              >
                {t(ui.rfq.reset)}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onLanded(form)}>
                {t(ui.custom.toLanded)}
              </button>
            </div>
          </form>

          <aside className="comm-summary rfq-side">
            <div className="price">
              <div className="panel-head">
                <p className="price-label">{t(ui.rfq.refQuote)}</p>
                <span className={`pill ${originTone[origin]}`}>{t(originLabel[origin])}</span>
              </div>
              <p className="note">
                {t(origin === 'fallback' ? ui.services.degradedNote : liveMode ? ui.services.liveNote : ui.services.demoNote)}
              </p>
              <p className="price-value">
                ${(quote.unitArtwork + adds.usd).toLocaleString()}
                <span className="price-unit">
                  {spec.qty > 1 ? `$${Math.round((quote.total + adds.usd * spec.qty) / spec.qty).toLocaleString()} / ${lang === 'zh' ? '件' : 'pc'}` : ''}
                </span>
              </p>
              <p className="price-lead">
                {t(ui.rfq.refLead)}:{' '}
                <strong>
                  {quote.leadDays[0] + adds.days}–{quote.leadDays[1] + adds.days} {t(ui.custom.days)}
                </strong>
              </p>

              <ul className="price-lines">
                <li>
                  <span>
                    {t(ui.custom.resultBase)} × {spec.qty}
                  </span>
                  <span>${quote.artworkTotal.toLocaleString()}</span>
                </li>
                <li>
                  <span>{t(ui.custom.resultFreight)}</span>
                  <span>${Math.round(quote.freight).toLocaleString()}</span>
                </li>
                <li>
                  <span>{t(ui.custom.resultPack)}</span>
                  <span>${quote.crating.toLocaleString()}</span>
                </li>
                {adds.usd > 0 && (
                  <li>
                    <span>{t(ui.rfq.mustTitle)}</span>
                    <span>+${adds.usd * spec.qty}</span>
                  </li>
                )}
                <li className="quiet">
                  <span>{t(ui.landed.landedUnit)}</span>
                  <span>${Math.round(landed.landedUnit).toLocaleString()}</span>
                </li>
              </ul>
              <button type="button" className="btn btn-ghost btn-sm mt-16" onClick={() => onLanded(form)}>
                {t(ui.landed.eyebrow)} <span aria-hidden>→</span>
              </button>

              <div className="spec-sheet">
                <p className="sub-title-sm">{t(ui.rfq.routedTo)}</p>
                <ul className="route-list">
                  {routed.map((s) => (
                    <li key={s.key}>
                      <strong>{t(s.name)}</strong>
                      <small>{t(s.region)}</small>
                      <p>{t(s.packNote)}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="note mt-16">{t(ui.custom.disclaimer)}</p>
            </div>

            <div className="rfq-flow">
              <p className="sub-title-sm">{t(ui.rfq.slaTitle)}</p>
              <ol>
                {rfqFlow.map((f) => (
                  <li key={f.at.zh}>
                    <span>{t(f.at)}</span>
                    <p>{t(f.what)}</p>
                  </li>
                ))}
              </ol>
              <p className="note">{t(ui.rfq.checklistTitle)}：{t(ui.rfq.checklist)}</p>
            </div>
          </aside>
        </div>

        {record && (
          <div className="rfq-sheet">
            <div className="rfq-sheet-head">
              <div>
                <p className="price-label">{t(ui.rfq.idLabel)}</p>
                <p className="rfq-id mono-sm">{record.id}</p>
              </div>
              <button type="button" className="btn btn-gold btn-sm" onClick={copy}>
                {t(ui.rfq.copy)}
              </button>
            </div>
            {copied && <p className="note">{copied}</p>}
            <pre className="rfq-pre mono-sm" ref={sheetRef}>
              <textarea readOnly value={rfqSummary(record, lang)} rows={Math.max(8, rfqSummary(record, lang).split('\n').length)} />
            </pre>
            <p className="note">
              {lang === 'zh'
                ? `建议派单：${record.studioKeys.map((k) => studioByKey(k)?.name[lang] ?? k).join(' / ')} · 询盘只保存在本机浏览器。`
                : `Routed to ${record.studioKeys.map((k) => studioByKey(k)?.name[lang] ?? k).join(' / ')} · the enquiry is kept in this browser only.`}
            </p>
            <div className="comm-cross">
              <button type="button" className="btn btn-gold btn-sm" onClick={() => record && onOrder(record)}>
                {t(ui.rfq.runFlow)} <span aria-hidden>→</span>
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onAsk}>
                {t(ui.assistant.open)} <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        )}

        <div className="rfq-saved">
          <div className="rfq-saved-head">
            <p className="sub-title-sm">{t(ui.rfq.savedTitle)}</p>
            {saved.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  clearRfqs()
                  setSaved([])
                }}
              >
                {t(ui.rfq.savedClear)}
              </button>
            )}
          </div>
          {saved.length === 0 ? (
            <p className="note">{t(ui.rfq.noneSaved)}</p>
          ) : (
            <ul className="saved-list">
              {saved.map((r) => (
                <li key={r.id}>
                  <button type="button" className="saved-id mono-sm" onClick={() => setRecord(r)}>
                    {r.id}
                  </button>
                  <span className="saved-meta">
                    {r.input.dest} · {r.input.qty} {lang === 'zh' ? '件' : 'pcs'} · ${r.unit}
                  </span>
                  <button
                    type="button"
                    className="saved-del"
                    onClick={() => setSaved(removeRfq(r.id))}
                    aria-label={`${t(ui.rfq.removeSaved)} ${r.id}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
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
