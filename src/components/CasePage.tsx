import { useMemo } from 'react'
import { useLang } from '../i18n/lang'
import { ui } from '../data/content'
import { artworkById, artworks, categories, specFromArtwork } from '../data/artworks'
import { craftSteps } from '../data/content'
import { shipments } from '../data/logistics'
import { estimateSpec } from '../engine/pricing'
import SectionHeading from './SectionHeading'
import ShipmentCard from './ShipmentCard'
import StrawArt from './StrawArt'

export default function CasePage({
  id,
  onBack,
  onOpenCase,
  onRfq,
  onLanded,
  onTrack,
}: {
  id: string
  onBack: () => void
  onOpenCase: (id: string) => void
  onRfq: (spec: ReturnType<typeof specFromArtwork>) => void
  onLanded: (spec: ReturnType<typeof specFromArtwork>) => void
  onTrack: (no: string) => void
}) {
  const { t, lang } = useLang()
  const a = artworkById(id) ?? artworks[0]
  const spec = useMemo(() => specFromArtwork(a), [a])
  const est = useMemo(() => estimateSpec(spec), [spec])
  const shipment = shipments.find((s) => s.artworkId === a.id)
  const categoryLabel = categories.find((c) => c.key === a.category)?.label
  const similar = artworks.filter((x) => x.category === a.category && x.id !== a.id).slice(0, 3)
  const steps = craftSteps.filter((s) => a.steps.includes(s.n))

  return (
    <section id="case" className="sect-case">
      <div className="wrap">
        <button className="btn btn-ghost btn-sm back-btn" onClick={onBack}>
          <span aria-hidden>←</span> {t(ui.caze.back)}
        </button>

        <SectionHeading
          eyebrow={categoryLabel ?? ui.caze.briefLabel}
          title={a.title}
          intro={a.story}
        />

        <div className="case-grid">
          <div className="case-art">
            <div className="case-art-main">
              <StrawArt motif={a.motif} palette={a.palette} ratio={a.ratio} seed={7} />
              <span className="work-id">{a.id}</span>
              <span className="work-flag" title={a.country}>
                {a.flag}
              </span>
            </div>
            <p className="sub-title-sm">{t(ui.caze.variationTitle)}</p>
            <div className="case-variations">
              {[11, 23, 31].map((seed) => (
                <div className="case-var" key={seed}>
                  <StrawArt motif={a.motif} palette={a.palette} ratio={a.ratio} seed={seed} />
                </div>
              ))}
            </div>
            <p className="note mt-16">
              {lang === 'zh'
                ? '图像由程序按题材与配色生成，用于表达构图，不是实拍。'
                : 'Rendered procedurally from the subject and palette to show composition; not a photograph.'}
            </p>
          </div>

          <div className="case-body">
            <blockquote className="case-brief">
              <span className="case-brief-label">{t(ui.caze.briefLabel)}</span>
              {t(a.brief)}
            </blockquote>

            <dl className="case-facts">
              <div>
                <dt>{lang === 'zh' ? '客户' : 'Client'}</dt>
                <dd>{t(a.client)}</dd>
              </div>
              <div>
                <dt>{t(ui.showcase.detailSize)}</dt>
                <dd>{a.size}</dd>
              </div>
              <div>
                <dt>{t(ui.showcase.detailLead)}</dt>
                <dd>
                  {a.leadDays} {t(ui.showcase.days)}
                </dd>
              </div>
              <div>
                <dt>{t(ui.showcase.detailRoute)}</dt>
                <dd>{t(a.route)}</dd>
              </div>
              <div>
                <dt>{t(ui.showcase.detailMaker)}</dt>
                <dd>{t(a.studio)}</dd>
              </div>
              <div>
                <dt>{lang === 'zh' ? '起始价' : 'From'}</dt>
                <dd>${a.priceFrom.toLocaleString()}</dd>
              </div>
            </dl>

            <p className="sub-title">{t(ui.caze.specTitle)}</p>
            <ul className="case-specs">
              {a.constraints.map((c) => (
                <li key={c.label.zh}>
                  <span>{t(c.label)}</span>
                  <strong>{t(c.value)}</strong>
                </li>
              ))}
            </ul>

            <p className="sub-title">{t(ui.caze.processTitle)}</p>
            <ul className="case-steps">
              {steps.map((s) => (
                <li key={s.n}>
                  <span className="case-step-n">{s.n.padStart(2, '0')}</span>
                  <strong>{t(s.name)}</strong>
                  <p>{t(s.qc)}</p>
                </li>
              ))}
            </ul>
            <p className="note mt-16">{t(ui.caze.priceNote)}</p>
          </div>
        </div>

        <div className="case-lower">
          <div className="case-panel card">
            <p className="sub-title">{t(ui.caze.timelineTitle)}</p>
            <ol className="case-timeline">
              {a.timeline.map((m) => (
                <li key={m.at.zh}>
                  <span className="ct-at">{t(m.at)}</span>
                  <span className="ct-what">{t(m.what)}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="case-panel card">
            <p className="sub-title">{t(ui.caze.outcomeTitle)}</p>
            <div className="case-outcomes">
              {a.outcome.map((o) => (
                <div className="outcome" key={o.label.zh}>
                  <strong>{t(o.value)}</strong>
                  <span>{t(o.label)}</span>
                  <p>{t(o.note)}</p>
                </div>
              ))}
            </div>

            <p className="sub-title mt-24">{lang === 'zh' ? '目录口径复算' : 'Recounted from the catalogue'}</p>
            <ul className="quote-lines">
              <li>
                <span>{t(ui.custom.resultBase)}</span>
                <span>${est.unitArtwork.toLocaleString()}</span>
              </li>
              <li>
                <span>{t(ui.custom.resultFreight)}</span>
                <span>${Math.round(est.freight).toLocaleString()}</span>
              </li>
              <li>
                <span>{t(ui.custom.resultPack)}</span>
                <span>${est.crating.toLocaleString()}</span>
              </li>
              <li>
                <span>{t(ui.custom.resultTotal)}</span>
                <span>${est.total.toLocaleString()}</span>
              </li>
            </ul>
            <p className="note mt-16">
              {lang === 'zh'
                ? '目录复算不含定制基材、分段与现场安装，因此低于案例起始价属正常。'
                : 'The catalogue recount excludes bespoke substrate, segmentation and site fitting, so it lands below the case price.'}
            </p>
          </div>
        </div>

        {shipment && (
          <div className="case-ship">
            <p className="sub-title">{t(ui.caze.shipmentTitle)}</p>
            <ShipmentCard s={shipment} compact />
            <button className="btn btn-ghost btn-sm mt-16" onClick={() => onTrack(shipment.no)}>
              {t(ui.caze.trackIt)} <span aria-hidden>→</span>
            </button>
          </div>
        )}

        <div className="case-actions">
          <button className="btn btn-primary" onClick={() => onRfq(spec)}>
            {t(ui.caze.commissionSame)} <span aria-hidden>→</span>
          </button>
          <button className="btn btn-gold" onClick={() => onLanded(spec)}>
            {t(ui.caze.landedSame)} <span aria-hidden>→</span>
          </button>
        </div>

        {similar.length > 0 && (
          <div className="case-similar">
            <p className="sub-title">{t(ui.caze.similarTitle)}</p>
            <div className="grid g3 similar-grid">
              {similar.map((s, i) => (
                <button className="similar card" key={s.id} onClick={() => onOpenCase(s.id)}>
                  <StrawArt motif={s.motif} palette={s.palette} ratio={s.ratio} seed={i + 5} />
                  <span className="similar-id">{s.id}</span>
                  <strong>{t(s.title)}</strong>
                  <small>{t(s.client)}</small>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
