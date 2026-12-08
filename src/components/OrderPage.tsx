import { useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../i18n/lang'
import { ui } from '../data/content'
import { studioByKey } from '../data/inquiry'
import { sizeOptions } from '../data/artworks'
import { laneByKey } from '../data/logistics'
import { createOrder, orderStates, project, stateLabel, simulateLabel, simulateNote, demoRfqSeed } from '../engine/order'
import { buildRfq, loadRfqs } from '../engine/inquiry'
import type { RfqRecord } from '../engine/inquiry'
import SectionHeading from './SectionHeading'
import ShipmentCard from './ShipmentCard'

const money = (n: number): string => `$${Math.round(n).toLocaleString()}`
const STUDIO = (key: string, lang: 'zh' | 'en'): string => studioByKey(key)?.name[lang] ?? key
/** Fills a `{token}` placeholder in an already-translated template. */
const fmt = (s: string, vars: Record<string, number | string>): string =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (vars[k] === undefined ? m : String(vars[k])))

/** How many days the ruler spans, rounded up so bars never touch the edge. */
const TICK = 7

/** Built once at module load: pure, so the server render and the browser agree. */
const demoOrder = (buildRfq(demoRfqSeed) as { ok: true; record: RfqRecord }).record

export default function OrderPage({
  seed,
  onRfq,
  onTrack,
  onAsk,
}: {
  seed?: RfqRecord
  onRfq: () => void
  onTrack: (no: string) => void
  onAsk: () => void
}) {
  const { t, lang } = useLang()

  const [picked, setPicked] = useState<RfqRecord | undefined>(seed)
  // Derived, not staged in an effect: the view must render on the server too.
  const record = picked ?? demoOrder
  const base = useMemo(() => createOrder(record, new Date(record.createdAt)), [record])
  const [day, setDay] = useState(0)
  const [playing, setPlaying] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const saved = useMemo(() => loadRfqs(), [])

  useEffect(() => {
    setDay(0)
    setPlaying(false)
  }, [record])

  useEffect(() => {
    if (!playing || !base) return
    timer.current = window.setInterval(() => {
      setDay((d) => {
        if (d >= base.horizon + 2) {
          setPlaying(false)
          return d
        }
        return d + 1
      })
    }, 420)
    return () => window.clearInterval(timer.current)
  }, [playing, base])

  const v = project(base, day)
  const total = base.milestones.reduce((s, m) => s + m.amount, 0)
  const paid = v.payments.filter((p) => p.paid).reduce((s, p) => s + p.amount, 0)
  const scale = (d: number): string => `${Math.min(100, Math.max(0, (d / base.horizon) * 100))}%`
  const ticks = Math.ceil(base.horizon / TICK)
  const sizeLabel = sizeOptions.find((s) => s.key === base.sizeKey)?.label ?? base.sizeKey
  const lane = laneByKey(base.laneKey)

  return (
    <section id="order" className="sect-order">
      <div className="wrap">
        <SectionHeading eyebrow={ui.order.eyebrow} title={ui.order.title} intro={ui.order.intro} />

        <div className="ord-picker">
          <span className="field-label">{t(ui.order.choose)}</span>
          <div className="chips">
            <button type="button" className={`chip chip-sm ${!picked ? 'on' : ''}`} onClick={() => setPicked(undefined)}>
              {t(ui.order.demoOrder)}
            </button>
            {saved.slice(0, 6).map((r) => (
              <button type="button" key={r.id} className={`chip chip-sm ${picked?.id === r.id ? 'on' : ''}`} onClick={() => setPicked(r)}>
                {r.id}
                <small>
                  {r.input.dest} · {r.input.qty}
                </small>
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onRfq}>
            {t(ui.order.fileNew)} <span aria-hidden>→</span>
          </button>
        </div>

        <div className="ord-head card">
          <div>
            <p className="price-label">{t(ui.order.orderNo)}</p>
            <p className="ord-id mono-sm">{base.id}</p>
            <p className="ord-way mono-sm">
              {base.waybill} · {base.buyer} · {base.qty} × {sizeLabel} · {base.dest}
            </p>
          </div>
          <div className="ord-head-state">
            <span className={`pill ${v.state === 'delivered' ? 'pill-ok' : 'pill-gold'}`}>{t(stateLabel[v.state])}</span>
            <span className="pill pill-neutral">{t(simulateLabel)}</span>
            <p className="ord-clock">
              D+{v.day}
              <small>
                {t(ui.order.of)} D+{base.horizon} · {t(ui.order.eta)} {v.eta}
              </small>
            </p>
          </div>
        </div>

        <div className="ord-controls">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setDay((d) => Math.min(base.horizon + 2, d + 1))}>
            {t(ui.order.stepDay)}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDay((d) => Math.min(base.horizon + 2, d + 7))}>
            {t(ui.order.stepWeek)}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDay(base.horizon + 2)}>
            {t(ui.order.stepEnd)}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPlaying((p) => !p)}>
            {playing ? `⏸ ${t(ui.order.pause)}` : `▶ ${t(ui.order.play)}`}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setDay(0)
              setPlaying(false)
            }}
          >
            {t(ui.order.reset)}
          </button>
          <span className="ord-progress">
            <span className="ord-progress-bar" aria-hidden>
              <span style={{ width: `${Math.round(v.progress * 100)}%` }} />
            </span>
            <span className="mono-sm">{Math.round(v.progress * 100)}%</span>
          </span>
        </div>

        <ol className="ord-rail" role="list">
          {orderStates.map((s, i) => {
            const done = i < v.stateIndex
            const active = i === v.stateIndex
            return (
              <li key={s} className={`ord-rail-item ${done ? 'done' : ''} ${active ? 'active' : ''}`} role="listitem">
                <span className="ord-rail-dot" aria-hidden />
                <span className="ord-rail-label">{t(stateLabel[s])}</span>
              </li>
            )
          })}
        </ol>

        <div className="ord-grid">
          <div className="ord-main card">
            <p className="sub-title">{t(ui.order.ganttTitle)}</p>
            <p className="note">{t(ui.order.ganttIntro)}</p>

            <div className="ord-gantt">
              <div className="ord-gantt-ruler">
                {Array.from({ length: ticks + 1 }, (_, i) => (
                  <span key={i} className="ord-tick" style={{ left: scale(i * TICK) }}>
                    <em>{i * TICK}</em>
                  </span>
                ))}
                <span className="ord-now" style={{ left: scale(v.day) }} aria-hidden>
                  <em>D+{v.day}</em>
                </span>
              </div>

              {v.steps.map((s) => (
                <div className={`ord-row ${s.status}`} key={s.n} title={t(s.qc)}>
                  <span className="ord-row-name">
                    <b>{s.n.padStart(2, '0')}</b>
                    {t(s.name)}
                  </span>
                  <span className="ord-row-track">
                    <span
                      className={`ord-bar ${s.status}`}
                      style={{
                        left: scale(s.from),
                        width: scale(Math.max(s.from + 0.4, s.to) - s.from),
                        ['--fill' as string]: `${Math.round(s.pct * 100)}%`,
                      }}
                    >
                      {s.parallel && s.crew > 1 && <i className="ord-crew" aria-hidden title={fmt(t(ui.order.crewNote), { n: s.crew })} />}
                      {s.rework && <i className="ord-rework" aria-hidden />}
                    </span>
                  </span>
                  <span className="ord-row-side">
                    <span className={`ord-dot ${s.status}`} aria-hidden />
                    <small>{STUDIO(s.studioKey, lang)}</small>
                    <em className="mono-sm">{s.hours.toFixed(1)}h</em>
                  </span>
                </div>
              ))}
            </div>

            <div className="ord-legend">
              <span>
                <i className="ord-dot pending" /> {t(ui.order.stPending)}
              </span>
              <span>
                <i className="ord-dot active" /> {t(ui.order.stActive)}
              </span>
              <span>
                <i className="ord-dot done" /> {t(ui.order.stDone)}
              </span>
              <span>
                <i className="ord-mark-rework" /> {t(ui.order.stRework)}
              </span>
              <span className="note">{t(ui.order.parallelLegend)}</span>
            </div>

            {v.reworkDays > 0 && (
              <p className="ord-flag">
                ⚠ {fmt(t(ui.order.reworkHit), { n: v.steps.filter((s) => s.rework).length, d: v.reworkDays })}
              </p>
            )}
          </div>

          <aside className="ord-side">
            <div className="card ord-card">
              <p className="sub-title-sm">{t(ui.order.bidsTitle)}</p>
              <p className="note">{t(ui.order.bidsNote)}</p>
              <table className="ord-bids">
                <thead>
                  <tr>
                    <th>{t(ui.order.studioCol)}</th>
                    <th>{t(ui.order.bidPrice)}</th>
                    <th>{t(ui.order.bidLead)}</th>
                    <th>{t(ui.order.bidCapacity)}</th>
                  </tr>
                </thead>
                <tbody>
                  {base.bids.map((b) => (
                    <tr key={b.studioKey} className={b.won ? 'won' : ''}>
                      <td>{STUDIO(b.studioKey, lang)}</td>
                      <td className="mono-sm">{money(b.price)}</td>
                      <td className="mono-sm">
                        {b.leadDays} {t(ui.showcase.days)}
                      </td>
                      <td className="mono-sm">{Math.round(b.capacityFit * 100)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="note mt-16">{t(ui.order.winnerNote)}</p>
            </div>

            <div className="card ord-card">
              <p className="sub-title-sm">{t(ui.order.payTitle)}</p>
              <ul className="ord-pay">
                {v.payments.map((p) => (
                  <li key={p.key} className={p.paid ? 'paid' : ''}>
                    <span className="ord-pay-mark" aria-hidden>
                      {p.paid ? '✓' : '·'}
                    </span>
                    <span className="ord-pay-label">
                      {t(p.label)}
                      <small>
                        D+{p.atDay} · {fmt(t(ui.order.shareNote), { p: Math.round(p.share * 100) })}
                      </small>
                    </span>
                    <strong className="mono-sm">{money(p.amount)}</strong>
                  </li>
                ))}
              </ul>
              <p className="ord-pay-sum">
                {t(ui.order.paidSoFar)} {money(paid)} / {money(total)}
              </p>
            </div>

            <div className="card ord-card">
              <p className="sub-title-sm">{t(ui.order.loadTitle)}</p>
              <ul className="ord-load">
                {v.studioLoad.map((l) => (
                  <li key={l.key}>
                    <span>{STUDIO(l.key, lang)}</span>
                    <span className="bar-track bar-gold">
                      <span className="bar-fill" style={{ width: `${Math.round((l.days / Math.max(1, v.studioLoad[0].days)) * 100)}%` }} />
                    </span>
                    <em className="mono-sm">
                      {l.days} {t(ui.showcase.days)}
                    </em>
                  </li>
                ))}
              </ul>
              <p className="note mt-16">{fmt(t(ui.order.laneNote), { lane: lane.name[lang], d: base.transitDays })}</p>
            </div>
          </aside>
        </div>

        {v.shipment && (
          <div className="ord-ship">
            <p className="sub-title">{t(ui.order.shipTitle)}</p>
            <ShipmentCard s={v.shipment} />
            <button type="button" className="btn btn-ghost btn-sm mt-16" onClick={() => onTrack(base.waybill)}>
              {t(ui.order.openTrack)} <span aria-hidden>→</span>
            </button>
          </div>
        )}

        <div className="ord-log">
          <p className="sub-title">{t(ui.order.logTitle)}</p>
          <ol>
            {[...v.events].reverse().map((e, i) => (
              <li key={`${e.at}-${i}`} className={e.past ? 'past' : 'future'}>
                <span className="ord-log-at mono-sm">D+{e.at}</span>
                <span className="ord-log-what">{t(e.what)}</span>
              </li>
            ))}
          </ol>
        </div>

        {v.state === 'delivered' && (
          <div className="ord-done card">
            <p className="sub-title">{t(ui.order.archived)}</p>
            <p>{fmt(t(ui.order.archivedNote), { id: base.id, waybill: base.waybill })}</p>
            <div className="ord-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={onRfq}>
                {t(ui.order.repeat)} <span aria-hidden>→</span>
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onAsk}>
                {t(ui.assistant.open)} <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        )}

        <p className="note mt-24">{t(simulateNote)}</p>
      </div>
    </section>
  )
}
