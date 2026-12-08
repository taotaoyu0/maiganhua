import { useEffect, useMemo, useState } from 'react'
import { useLang } from '../i18n/lang'
import { ui } from '../data/content'
import {
  countryList,
  demoTrackingNumbers,
  estimateFreight,
  findShipment,
  lanes,
  customsChecklist,
  normalizeNo,
} from '../data/logistics'
import type { LaneKey, Shipment } from '../data/logistics'
import { services } from '../services'
import { originLabel, originTone } from '../services'
import type { DataOrigin } from '../services'
import SectionHeading from './SectionHeading'
import ShipmentCard from './ShipmentCard'

/** Splits whatever the buyer pasted into tracking-number shaped tokens. */
function tokenize(raw: string): string[] {
  return raw
    .split(/[\s,;，、]+/)
    .map((x) => x.trim())
    .filter((x) => normalizeNo(x).length > 5)
}

export default function TrackPage({ initial, onAsk }: { initial: string; onAsk: () => void }) {
  const { t, lang } = useLang()
  const [query, setQuery] = useState(initial)
  const [submitted, setSubmitted] = useState(initial)
  const [calc, setCalc] = useState({ country: 'DE', weight: 12, lane: 'art_air' as LaneKey, artPack: true })
  // Live results overlay the local table only when a backend is configured.
  const [live, setLive] = useState<{ found: Shipment[]; missed: string[]; origin: DataOrigin } | null>(null)
  const liveMode = services.config.tracking.enabled

  // Supports pasting a batch of numbers at once, which is the real workflow.
  const local = useMemo(() => {
    const found: Shipment[] = []
    const missed: string[] = []
    for (const tk of tokenize(submitted)) {
      const s = findShipment(tk)
      if (s) found.push(s)
      else missed.push(tk)
    }
    return { found, missed }
  }, [submitted])

  useEffect(() => {
    if (!liveMode) return
    const tokens = tokenize(submitted)
    if (!tokens.length) {
      setLive(null)
      return
    }
    let cancelled = false
    void services.trackMany(tokens).then((outcomes) => {
      if (cancelled) return
      outcomes.forEach((o, i) => {
        if (o.origin === 'fallback') console.warn('[track] fell back to demo data for', tokens[i], '—', o.error)
      })
      const found = outcomes.map((o) => o.shipment).filter((s): s is Shipment => Boolean(s))
      const missed = outcomes.filter((o) => !o.shipment).map((_, i) => tokens[i])
      const origin: DataOrigin = outcomes.some((o) => o.origin === 'live')
        ? 'live'
        : outcomes.some((o) => o.origin === 'fallback')
          ? 'fallback'
          : 'demo'
      setLive({ found, missed, origin })
    })
    return () => {
      cancelled = true
    }
  }, [submitted, liveMode])

  const results = live ?? local
  const origin: DataOrigin = live?.origin ?? 'demo'

  const quote = useMemo(
    () =>
      estimateFreight({
        lane: calc.lane,
        country: calc.country,
        weightKg: calc.weight,
        artPack: calc.artPack,
      }),
    [calc],
  )

  const lane = lanes.find((l) => l.key === calc.lane) ?? lanes[1]

  return (
    <section id="track" className="sect-track panel-dark">
      <div className="wrap">
        <SectionHeading eyebrow={ui.logistics.eyebrow} title={ui.logistics.title} intro={ui.logistics.intro} />

        <div className="track-grid">
          <div className="track-main">
            <div className="panel">
              <div className="panel-head">
                <p className="sub-title">{t(ui.logistics.trackTitle)}</p>
                <span className={`pill ${originTone[origin]}`}>{t(originLabel[origin])}</span>
              </div>
              <p className="note">
                {t(origin === 'fallback' ? ui.services.degradedNote : liveMode ? ui.services.liveNote : ui.services.demoNote)}
              </p>
              <form
                className="track-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  setSubmitted(query)
                }}
              >
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t(ui.logistics.trackPlaceholder)}
                  aria-label={t(ui.logistics.trackTitle)}
                  className="track-input"
                />
                <button type="submit" className="btn btn-gold">
                  {t(ui.logistics.trackBtn)}
                </button>
              </form>

              <div className="demo-nums">
                <span className="note">{t(ui.logistics.trackEmpty)}</span>
                {demoTrackingNumbers.map((n) => (
                  <button
                    key={n}
                    className="demo-num"
                    onClick={() => {
                      setQuery(n)
                      setSubmitted(n)
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>

              {results.missed.length > 0 && (
                <p className="track-miss">
                  {t(ui.logistics.trackNotFound)}{' '}
                  <span className="mono-sm">{results.missed.join(' · ')}</span>
                </p>
              )}
            </div>

            {results.found.length > 0 ? (
              <div className="ship-list">
                {results.found.map((s) => (
                  <ShipmentCard key={s.no} s={s} />
                ))}
              </div>
            ) : (
              results.missed.length === 0 && (
                <div className="ship-list">
                  {demoTrackingNumbers.slice(0, 2).map((n) => {
                    const s = findShipment(n)
                    return s ? <ShipmentCard key={n} s={s} compact /> : null
                  })}
                </div>
              )
            )}
          </div>

          <aside className="track-side">
            <div className="panel">
              <p className="sub-title">{t(ui.logistics.calcTitle)}</p>
              <label className="field">
                <span>{t(ui.logistics.dest)}</span>
                <select value={calc.country} onChange={(e) => setCalc({ ...calc, country: e.target.value })}>
                  {countryList.map((c) => (
                    <option key={c.code} value={c.code}>
                      {lang === 'zh' ? `${c.zh} ${c.code}` : `${c.en} (${c.code})`}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>
                  {t(ui.logistics.weightInput)} — <strong className="mono-sm">{calc.weight} kg</strong>
                </span>
                <input
                  type="range"
                  min={1}
                  max={200}
                  step={0.5}
                  value={calc.weight}
                  onChange={(e) => setCalc({ ...calc, weight: Number(e.target.value) })}
                />
              </label>

              <label className="field">
                <span>{t(ui.logistics.level)}</span>
                <select
                  value={calc.lane}
                  onChange={(e) => setCalc({ ...calc, lane: e.target.value as LaneKey })}
                >
                  {lanes.map((l) => (
                    <option key={l.key} value={l.key}>
                      {t(l.name)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="check">
                <input
                  type="checkbox"
                  checked={calc.artPack}
                  onChange={(e) => setCalc({ ...calc, artPack: e.target.checked })}
                />
                <span>{t(ui.logistics.artPack)}</span>
              </label>

              <div className="quote">
                <div className="quote-total">
                  <span>{t(ui.logistics.estCost)}</span>
                  <strong>${quote.total.toLocaleString()}</strong>
                </div>
                <div className="quote-days">
                  <span>{t(ui.logistics.estDays)}</span>
                  <strong>
                    {quote.days[0]}–{quote.days[1]} {t(ui.logistics.daysRange)}
                  </strong>
                </div>
                <ul className="quote-lines">
                  <li>
                    <span>{lang === 'zh' ? '干线基础费' : 'Base line haul'}</span>
                    <span>${quote.base.toLocaleString()}</span>
                  </li>
                  {quote.artPack > 0 && (
                    <li>
                      <span>{lang === 'zh' ? '艺术品包装' : 'Art pack'}</span>
                      <span>${quote.artPack.toLocaleString()}</span>
                    </li>
                  )}
                  <li>
                    <span>{lang === 'zh' ? '燃油附加' : 'Fuel surcharge'}</span>
                    <span>${quote.fuel.toLocaleString()}</span>
                  </li>
                  <li>
                    <span>{lang === 'zh' ? '报关与单证' : 'Declaration & docs'}</span>
                    <span>${quote.customs.toLocaleString()}</span>
                  </li>
                  <li className="quiet">
                    <span>{lang === 'zh' ? '计费重量' : 'Chargeable weight'}</span>
                    <span>
                      {quote.chargeableKg} kg（{lang === 'zh' ? '实重' : 'actual'} {quote.actualKg} kg）
                    </span>
                  </li>
                  <li className="quiet">
                    <span>{lang === 'zh' ? '运价分区' : 'Zone'}</span>
                    <span>
                      {t(quote.zone.label)} ×{quote.zone.factor}
                    </span>
                  </li>
                </ul>
                <p className={`tag ${quote.humidityControlled ? 'tag-ok' : 'tag-warn'}`}>
                  {quote.humidityControlled
                    ? lang === 'zh'
                      ? '✓ 恒湿舱位，适合麦秆画'
                      : '✓ Climate hold, safe for straw'
                    : lang === 'zh'
                      ? '⚠ 非恒湿，需自加调湿内衬'
                      : '⚠ Ambient hold — add a moisture liner'}
                </p>
                <p className="note mt-16">{t(ui.logistics.lanesNote)}</p>
              </div>
            </div>

            <div className="panel">
              <p className="sub-title">{t(ui.logistics.lanesTitle)}</p>
              <table className="lane-table">
                <thead>
                  <tr>
                    <th>{lang === 'zh' ? '线路' : 'Lane'}</th>
                    <th>{lang === 'zh' ? '时效' : 'Transit'}</th>
                    <th>$/kg</th>
                    <th>{lang === 'zh' ? '恒湿' : 'RH'}</th>
                  </tr>
                </thead>
                <tbody>
                  {lanes.map((l) => (
                    <tr
                      key={l.key}
                      className={l.key === calc.lane ? 'on' : ''}
                      onClick={() => setCalc({ ...calc, lane: l.key })}
                    >
                      <td>
                        {lang === 'zh' ? l.name.zh : l.name.en}
                        <small>{t(l.note)}</small>
                      </td>
                      <td className="mono-sm">
                        {l.dayRange[0]}–{l.dayRange[1]}
                      </td>
                      <td className="mono-sm">{l.ratePerKg}</td>
                      <td>{l.humidityControlled ? '✓' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="note mt-16">
                {lang === 'zh'
                  ? `当前选择：${t(lane.name)}，单件最长边上限 ${lane.maxSideCm} cm。`
                  : `Selected: ${t(lane.name)}, longest side up to ${lane.maxSideCm} cm.`}
              </p>
            </div>

            <div className="panel">
              <p className="sub-title">{lang === 'zh' ? '随单清关文件' : 'Customs pack shipped with orders'}</p>
              <ul className="check-list">
                {customsChecklist.map((c) => (
                  <li key={c.item.zh}>
                    <span className="check-mark" aria-hidden>
                      ✓
                    </span>
                    <span>
                      <strong>{t(c.item)}</strong>
                      <small>{t(c.note)}</small>
                    </span>
                  </li>
                ))}
              </ul>
              <button className="btn btn-ghost btn-sm mt-16" onClick={onAsk}>
                {lang === 'zh' ? '问问我的具体情况' : 'Ask about my case'} <span aria-hidden>✦</span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
