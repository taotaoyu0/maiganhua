import { useLang } from '../i18n/lang'
import type { Bi } from '../i18n/lang'

/**
 * Every heading shows both languages at once — the counter-line is the inactive
 * language, so a reader who switches mid-page still sees the other wording.
 */
export default function SectionHeading({
  eyebrow,
  title,
  intro,
  align = 'left',
}: {
  eyebrow: Bi
  title: Bi
  intro?: Bi
  align?: 'left' | 'center'
}) {
  const { lang } = useLang()
  const main = lang === 'zh' ? title.zh : title.en
  const counter = lang === 'zh' ? title.en : title.zh

  return (
    <div className={`sect-head ${align === 'center' ? 'sect-head-c' : ''}`}>
      <p className="eyebrow">{lang === 'zh' ? eyebrow.zh : eyebrow.en}</p>
      <h2 className="h2">{main}</h2>
      {counter && <p className="h2-en">{counter}</p>}
      {intro && <p className="lede">{lang === 'zh' ? intro.zh : intro.en}</p>}
    </div>
  )
}
