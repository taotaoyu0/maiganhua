import { useLang } from '../i18n/lang'
import { ui } from '../data/content'
import StrawArt from './StrawArt'

export default function Hero({ go, onAsk }: { go: (t: string) => void; onAsk: () => void }) {
  const { t, lang } = useLang()

  return (
    <section className="hero" id="top">
      <div className="hero-bg" aria-hidden>
        <StrawArt motif="landscape" palette={['#cba46a', '#744f2a', '#f8f0de']} ratio={2.1} seed={31} />
      </div>
      <div className="hero-bg hero-bg-2" aria-hidden>
        <StrawArt motif="peony" palette={['#dcc094', '#a63a2e', '#fdf9f0']} ratio={1.4} seed={5} />
      </div>

      <div className="wrap hero-inner">
        <div className="hero-copy">
          <p className="hero-kicker">
            <span className="dot" aria-hidden /> {t(ui.hero.kicker)}
          </p>
          <h1 className="hero-title">
            {lang === 'zh' ? (
              <>
                一根麦秆，
                <br />
                漂洋过海
              </>
            ) : (
              <>
                A stalk of wheat,
                <br />
                <em>crossing oceans</em>
              </>
            )}
          </h1>
          <p className="hero-sub">{t(ui.hero.sub)}</p>
          <div className="hero-cta">
            <button className="btn btn-primary" onClick={() => go('commission')}>
              {t(ui.hero.ctaPrimary)} <span aria-hidden>→</span>
            </button>
            <button className="btn btn-ghost" onClick={() => go('track')}>
              {t(ui.hero.ctaSecondary)}
            </button>
            <button className="btn btn-ghost" onClick={onAsk}>
              <span aria-hidden>✦</span> {t(ui.assistant.open)}
            </button>
          </div>

          <dl className="hero-facts">
            <div>
              <dt>{lang === 'zh' ? '接入工坊带' : 'Studio belts'}</dt>
              <dd>4</dd>
            </div>
            <div>
              <dt>{lang === 'zh' ? '可选线路' : 'Lanes'}</dt>
              <dd>5</dd>
            </div>
            <div>
              <dt>{lang === 'zh' ? '手工工序' : 'Hand steps'}</dt>
              <dd>12</dd>
            </div>
            <div>
              <dt>{lang === 'zh' ? '确认稿时限' : 'Proof SLA'}</dt>
              <dd>48h</dd>
            </div>
          </dl>
        </div>

        <figure className="hero-art">
          <div className="hero-frame">
            <StrawArt motif="crane" palette={['#d3ae74', '#5f7a52', '#fdf7ea']} ratio={0.82} seed={12} />
          </div>
          <figcaption>
            <span className="seal seal-sm" aria-hidden>
              鹤归
            </span>
            <span>
              {lang === 'zh' ? '《鹤归》180×240mm · 多哈会议礼宾' : 'Cranes Returning, 180×240 mm · Doha protocol gifts'}
            </span>
          </figcaption>
        </figure>
      </div>

      <button className="hero-scroll" onClick={() => go('background')}>
        {t(ui.hero.scroll)} <span aria-hidden>↓</span>
      </button>
    </section>
  )
}
