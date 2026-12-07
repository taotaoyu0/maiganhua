import { useLang } from '../i18n/lang'
import type { Shipment } from '../data/logistics'
import { carrierOf, statusLabel, statusTone, stageIndex, stageOrder } from '../data/logistics'
import { ui } from '../data/content'

/** Sparkline for the in-box humidity log — the number that decides whether straw survived. */
function HumidityLog({ data }: { data: { day: string; rh: number }[] }) {
  const w = 260
  const h = 54
  const lo = 40
  const hi = 70
  const xs = (i: number) => (i / Math.max(1, data.length - 1)) * (w - 10) + 5
  const ys = (rh: number) => h - 6 - ((rh - lo) / (hi - lo)) * (h - 14)
  const pts = data.map((d, i) => `${xs(i).toFixed(1)},${ys(d.rh).toFixed(1)}`).join(' ')
  const breach = data.some((d) => d.rh > 62 || d.rh < 42)

  return (
    <div className="humid">
      <svg viewBox={`0 0 ${w} ${h}`} className="humid-svg" role="img" aria-label="humidity log">
        {/* Safe band 45–55% RH */}
        <rect x="0" y={ys(55)} width={w} height={ys(45) - ys(55)} fill="rgba(95,122,82,0.16)" />
        <line x1="0" y1={ys(62)} x2={w} y2={ys(62)} stroke="rgba(166,58,46,0.45)" strokeDasharray="3 3" />
        <polyline points={pts} fill="none" stroke="#b9873f" strokeWidth="1.8" strokeLinejoin="round" />
        {data.map((d, i) => (
          <circle key={d.day} cx={xs(i)} cy={ys(d.rh)} r="2.6" fill={d.rh > 62 || d.rh < 42 ? '#a63a2e' : '#744f2a'} />
        ))}
      </svg>
      <div className="humid-foot">
        <span className="note">
          {data[0].day} → {data[data.length - 1].day} · {data.map((d) => d.rh).join(' / ')} %RH
        </span>
        <span className={`tag ${breach ? 'tag-warn' : 'tag-ok'}`}>
          {breach ? '⚠ >62% RH logged' : '✓ 45–55% band held'}
        </span>
      </div>
    </div>
  )
}

export default function ShipmentCard({ s, compact = false }: { s: Shipment; compact?: boolean }) {
  const { t, lang } = useLang()
  const carrier = carrierOf(s)
  const idx = stageIndex(s.stage)
  const pct = Math.round(((idx + 1) / stageOrder.length) * 100)

  return (
    <article className={`ship ${compact ? 'ship-compact' : ''}`}>
      <header className="ship-head">
        <div>
          <p className="ship-no">{s.no}</p>
          <p className="ship-sub">
            {carrier?.name ?? s.carrierCode} · {t(s.service)}
          </p>
        </div>
        <span className={`pill pill-${statusTone[s.status]}`}>{t(statusLabel[s.status])}</span>
      </header>

      <div className="ship-route">
        <span className="ship-place">{s.origin}</span>
        <div className="ship-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="ship-bar-fill" style={{ width: `${pct}%` }} />
          <ol className="ship-stages">
            {stageOrder.map((st, i) => (
              <li key={st} className={i <= idx ? 'done' : ''} title={t(ui.logistics.stages[st])}>
                <span className="ship-dot" />
                {!compact && <span className="ship-stage-label">{t(ui.logistics.stages[st])}</span>}
              </li>
            ))}
          </ol>
        </div>
        <span className="ship-place ship-place-r">
          {s.destCity} {s.destCountry}
        </span>
      </div>

      <dl className="ship-meta">
        <div>
          <dt>{t(ui.logistics.stage)}</dt>
          <dd>{t(ui.logistics.stages[s.stage])}</dd>
        </div>
        <div>
          <dt>{t(ui.logistics.eta)}</dt>
          <dd>{s.eta}</dd>
        </div>
        <div>
          <dt>{t(ui.logistics.weight)}</dt>
          <dd>{s.chargeableKg} kg</dd>
        </div>
        <div>
          <dt>{t(ui.logistics.declared)}</dt>
          <dd>${s.declaredUsd.toLocaleString()}</dd>
        </div>
        <div>
          <dt>{lang === 'zh' ? '贸易条款' : 'Incoterm'}</dt>
          <dd>{s.incoterm}</dd>
        </div>
        <div>
          <dt>{lang === 'zh' ? '商品编号' : 'HS code'}</dt>
          <dd className="mono-sm">{s.hsCode}</dd>
        </div>
      </dl>

      <p className="ship-contents">
        <span className="ship-contents-label">{lang === 'zh' ? '内装' : 'Contents'}</span> {t(s.contents)}
        <span className="tag tag-quiet">#{s.artworkId}</span>
      </p>

      {s.alert && (
        <p className="ship-alert">
          <span aria-hidden>⚠</span> {t(s.alert)}
        </p>
      )}

      {!compact && s.humidity && (
        <div className="ship-humid">
          <p className="sub-title-sm">{t(ui.logistics.humidity)}</p>
          <HumidityLog data={s.humidity} />
        </div>
      )}

      <div className="ship-nodes">
        <p className="sub-title-sm">{t(ui.logistics.nodes)}</p>
        <ol>
          {[...s.nodes].reverse().map((n, i) => (
            <li key={`${n.time}-${i}`} className={i === 0 ? 'latest' : ''}>
              <span className="node-time">{n.time}</span>
              <span className="node-dot" aria-hidden />
              <span className="node-body">
                <span className="node-status">{t(n.status)}</span>
                <span className="node-place">
                  {n.place} · {t(ui.logistics.stages[n.stage])}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </article>
  )
}
