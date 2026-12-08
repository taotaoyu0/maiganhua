import { useMemo, useState } from 'react'
import { useLang } from '../i18n/lang'
import { ui } from '../data/content'
import { artworks, categories } from '../data/artworks'
import type { Category } from '../data/artworks'
import SectionHeading from './SectionHeading'
import StrawArt from './StrawArt'

export default function ShowcaseSection({
  onCommission,
  onOpenCase,
}: {
  onCommission: () => void
  onOpenCase: (id: string) => void
}) {
  const { t, lang } = useLang()
  const [filter, setFilter] = useState<Category | 'all'>('all')
  const [openId, setOpenId] = useState<string | null>(null)

  const shown = useMemo(
    () => (filter === 'all' ? artworks : artworks.filter((a) => a.category === filter)),
    [filter],
  )

  return (
    <section id="showcase" className="sect-showcase">
      <div className="wrap">
        <SectionHeading eyebrow={ui.showcase.eyebrow} title={ui.showcase.title} intro={ui.showcase.intro} />

        <div className="filters" role="tablist" aria-label={lang === 'zh' ? '作品筛选' : 'Filter work'}>
          {categories.map((c) => (
            <button
              key={c.key}
              role="tab"
              aria-selected={filter === c.key}
              className={`filter ${filter === c.key ? 'on' : ''}`}
              onClick={() => setFilter(c.key)}
            >
              {t(c.label)}
              <span className="filter-n">
                {c.key === 'all' ? artworks.length : artworks.filter((a) => a.category === c.key).length}
              </span>
            </button>
          ))}
        </div>

        <div className="grid g3 work-grid">
          {shown.map((a, i) => {
            const open = openId === a.id
            return (
              <article
                className={`work card ${open ? 'open' : ''}`}
                key={a.id}
                style={{ ['--i' as string]: i }}
                onClick={() => setOpenId(open ? null : a.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setOpenId(open ? null : a.id)
                  }
                }}
                tabIndex={0}
                aria-expanded={open}
              >
                <div className="work-art">
                  <StrawArt motif={a.motif} palette={a.palette} ratio={a.ratio} seed={i + 3} />
                  <span className="work-id">{a.id}</span>
                  <span className="work-flag" title={a.country}>
                    {a.flag}
                  </span>
                </div>

                <div className="work-body">
                  <h3 className="work-title">{lang === 'zh' ? a.title.zh : a.title.en}</h3>
                  <p className="work-client">{lang === 'zh' ? a.client.zh : a.client.en}</p>

                  <dl className="work-specs">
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
                      <dt>{lang === 'zh' ? '起始价' : 'From'}</dt>
                      <dd>${a.priceFrom.toLocaleString()}</dd>
                    </div>
                    <div>
                      <dt>{t(ui.showcase.detailRoute)}</dt>
                      <dd>{t(a.route)}</dd>
                    </div>
                    <div>
                      <dt>{t(ui.showcase.detailMaker)}</dt>
                      <dd>{t(a.studio)}</dd>
                    </div>
                  </dl>

                  {/* The delivery note is the part buyers actually ask about. */}
                  <div className="work-story">
                    <p className="work-story-label">{lang === 'zh' ? '交付要点' : 'Delivery note'}</p>
                    <p>{t(a.story)}</p>
                  </div>

                  <div className="work-foot">
                    <span className="work-spec-count">
                      {a.constraints.length + a.timeline.length + a.outcome.length} {t(ui.showcase.specLines)}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        onOpenCase(a.id)
                      }}
                    >
                      {t(ui.showcase.openCase)} <span aria-hidden>→</span>
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <div className="showcase-foot">
          <p className="note">
            {lang === 'zh'
              ? '以上为平台可交付的定制类型示例，用于原型演示；作品图像由程序按题材自动生成，非实拍。'
              : 'These are deliverable commission types for the prototype. Images are procedurally generated from the subject, not photographs.'}
          </p>
          <button className="btn btn-gold" onClick={onCommission}>
            {t(ui.hero.ctaPrimary)} <span aria-hidden>→</span>
          </button>
        </div>
      </div>
    </section>
  )
}
