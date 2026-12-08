import { useLang } from '../i18n/lang'
import type { Bi } from '../i18n/lang'

export interface BarItem {
  label: Bi
  display: Bi
  /** Magnitude on a 0..1 scale. Rows are normalised against the largest one. */
  share: number
  tone?: 'gold' | 'moss' | 'ink' | 'cinnabar'
}

/**
 * One thin labelled bar. Shared by the background, value and landed-cost
 * sections so a percentage always looks and behaves the same way.
 */
export default function Bars({ items, caption, max }: { items: BarItem[]; caption?: Bi; max?: number }) {
  const { t } = useLang()
  const peak = max ?? Math.max(...items.map((i) => i.share), 0.0001)

  return (
    <div className="bars" role="list">
      {items.map((item) => (
        <div className="bar-row" role="listitem" key={item.label.zh}>
          <span className="bar-label">{t(item.label)}</span>
          <span className={`bar-track ${item.tone ? `bar-${item.tone}` : ''}`}>
            <span
              className="bar-fill"
              style={{ width: `${Math.max(2, Math.round((item.share / peak) * 100))}%` }}
              aria-hidden
            />
          </span>
          <span className="bar-value">{t(item.display)}</span>
        </div>
      ))}
      {caption && <p className="note mt-16">{t(caption)}</p>}
    </div>
  )
}

export interface StackItem {
  label: Bi
  share: number
  /** Index into the CSS palette classes, so the stack and its legend match by position. */
  tone?: number
}

/** A single bar split into proportional segments — for shares that sum to one. */
export function StackBar({ items, sumLabel }: { items: StackItem[]; sumLabel?: Bi }) {
  const { t } = useLang()
  const total = items.reduce((s, i) => s + i.share, 0) || 1

  return (
    <div className="stack">
      <div className="stack-bar" role="img" aria-label={sumLabel ? t(sumLabel) : undefined}>
        {items.map((item, i) => (
          <span
            key={item.label.zh}
            className={`stack-seg tone-${item.tone ?? i % 8}`}
            style={{ width: `${Math.round((item.share / total) * 1000) / 10}%` }}
            title={`${t(item.label)} · ${Math.round((item.share / total) * 100)}%`}
          >
            {item.share / total > 0.09 && <em>{Math.round((item.share / total) * 100)}%</em>}
          </span>
        ))}
      </div>
    </div>
  )
}
