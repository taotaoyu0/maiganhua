import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLang } from '../i18n/lang'
import { ui } from '../data/content'
import { respond, starterChips, detectLang, extractTracking } from '../engine/assistant'
import type { Reply, Turn } from '../engine/assistant'
import ShipmentCard from './ShipmentCard'

let seq = 0
const nextId = () => `t${++seq}`

export default function AiAssistant({
  open,
  setOpen,
  onTrackNumber,
}: {
  open: boolean
  setOpen: (v: boolean) => void
  onTrackNumber: (no: string) => void
}) {
  const { t, lang } = useLang()
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useLayoutEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [turns, busy, open])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  // A pending reply must not land after unmount.
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const send = (raw: string) => {
    const text = raw.trim()
    if (!text || busy) return
    setTurns((prev) => [...prev, { id: nextId(), role: 'user', text, at: Date.now() }])
    setDraft('')
    setBusy(true)

    const reply = respond(text, lang)
    // Delay scales with answer length so a long answer reads as considered rather than instant.
    const wait = 380 + Math.min(900, reply.paragraphs.join('').length * 2.2)
    timer.current = window.setTimeout(() => {
      setTurns((prev) => [...prev, { id: nextId(), role: 'assistant', reply, at: Date.now() }])
      setBusy(false)
      inputRef.current?.focus()
    }, wait)
  }

  const confidenceLabel = (r: Reply) => {
    if (r.confidence >= 0.9) return lang === 'zh' ? '高置信答复' : 'High confidence'
    if (r.confidence >= 0.6) return lang === 'zh' ? '参考答复' : 'Indicative'
    return lang === 'zh' ? '资料不足，建议人工确认' : 'Low confidence — verify with a human'
  }

  const liveNumber = draft ? extractTracking(draft) : null

  return (
    <>
      <button
        className={`ask-fab ${open ? 'hidden' : ''}`}
        onClick={() => setOpen(true)}
        aria-label={t(ui.assistant.open)}
      >
        <span className="ask-fab-mark" aria-hidden>
          麦
        </span>
        <span className="ask-fab-text">{t(ui.assistant.open)}</span>
      </button>

      <aside className={`ask ${open ? 'open' : ''}`} aria-hidden={!open} aria-label={t(ui.assistant.title)}>
        <header className="ask-head">
          <span className="seal seal-sm" aria-hidden>
            麦
          </span>
          <div className="ask-title">
            <strong>{t(ui.assistant.title)}</strong>
            <small>{t(ui.assistant.subtitle)}</small>
          </div>
          <button
            className="ask-icon-btn"
            onClick={() => setTurns([])}
            title={t(ui.assistant.clear)}
            aria-label={t(ui.assistant.clear)}
            disabled={!turns.length}
          >
            ⟲
          </button>
          <button className="ask-icon-btn" onClick={() => setOpen(false)} title="Close" aria-label="Close">
            ✕
          </button>
        </header>

        <div className="ask-scroll" ref={scrollRef}>
          {/* Greeting is derived, never stored, so switching language re-localises the whole panel. */}
          <div className="msg msg-bot">
            <span className="msg-avatar" aria-hidden>
              麦
            </span>
            <div className="msg-body">
              <p className="msg-p">{t(ui.assistant.greeting)}</p>
            </div>
          </div>

          {turns.length === 0 && (
            <div className="ask-start">
              <p className="sub-title-sm">{t(ui.assistant.suggested)}</p>
              <div className="ask-chips">
                {starterChips.map((c) => (
                  <button key={c.zh} className="ask-chip" onClick={() => send(t(c))}>
                    {t(c)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {turns.map((turn) =>
            turn.role === 'user' ? (
              <div className="msg msg-user" key={turn.id}>
                <p>{turn.text}</p>
              </div>
            ) : (
              <div className="msg msg-bot" key={turn.id}>
                <span className="msg-avatar" aria-hidden>
                  麦
                </span>
                <div className="msg-body">
                  <ReplyView
                    r={turn.reply!}
                    lang={lang}
                    confidenceLabel={confidenceLabel}
                    onTrackNumber={onTrackNumber}
                    onChip={send}
                  />
                </div>
              </div>
            ),
          )}

          {busy && (
            <div className="msg msg-bot">
              <span className="msg-avatar" aria-hidden>
                麦
              </span>
              <div className="msg-body">
                <p className="typing">
                  <span />
                  <span />
                  <span />
                  <em>{t(ui.assistant.thinking)}</em>
                </p>
              </div>
            </div>
          )}
        </div>

        <footer className="ask-foot">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(draft)
            }}
          >
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t(ui.assistant.placeholder)}
              aria-label={t(ui.assistant.placeholder)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={!draft.trim() || busy}>
              {t(ui.assistant.send)}
            </button>
          </form>
          <div className="ask-foot-meta">
            <span className="note">{t(ui.assistant.demoNote)}</span>
            {liveNumber && <span className="tag tag-ok">{liveNumber}</span>}
            {!liveNumber && draft && detectLang(draft) !== lang && (
              <span className="tag">
                {detectLang(draft) === 'zh' ? '中文提问 · 中文回复' : 'English detected — replying in English'}
              </span>
            )}
          </div>
        </footer>
      </aside>
    </>
  )
}

function ReplyView({
  r,
  lang,
  confidenceLabel,
  onTrackNumber,
  onChip,
}: {
  r: Reply
  lang: 'zh' | 'en'
  confidenceLabel: (r: Reply) => string
  onTrackNumber: (no: string) => void
  onChip: (text: string) => void
}) {
  const { t } = useLang()
  if (!r) return null

  return (
    <>
      {r.paragraphs.map((p, i) => (
        <p className="msg-p" key={i}>
          {p}
        </p>
      ))}

      {r.lines && (
        <ul className="msg-lines">
          {r.lines.map((l) => (
            <li key={l.zh}>{t(l)}</li>
          ))}
        </ul>
      )}

      {r.bullets && (
        <ul className="msg-bullets">
          {r.bullets.map((b) => (
            <li key={b.label.zh}>
              <strong>{t(b.label)}</strong>
              <span>{t(b.note)}</span>
            </li>
          ))}
        </ul>
      )}

      {r.table && (
        <table className="msg-table">
          <tbody>
            {r.table.map((row) => (
              <tr key={row.label}>
                <td>{row.label}</td>
                <td className="mono-sm">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {r.shipment && (
        <div className="msg-ship">
          <ShipmentCard s={r.shipment} compact />
          <button className="btn btn-ghost btn-sm" onClick={() => onTrackNumber(r.shipment!.no)}>
            {lang === 'zh' ? '在物流页查看完整轨迹' : 'Open full trace'} <span aria-hidden>→</span>
          </button>
        </div>
      )}

      {r.chips && (
        <div className="ask-chips">
          {r.chips.map((c) => (
            <button key={c.zh} className="ask-chip" onClick={() => onChip(t(c))}>
              {t(c)}
            </button>
          ))}
        </div>
      )}

      <p className={`msg-conf conf-${r.confidence >= 0.9 ? 'hi' : r.confidence >= 0.6 ? 'mid' : 'lo'}`}>
        <span aria-hidden>◆</span> {confidenceLabel(r)}
        <span className="msg-intent">{r.intent}</span>
      </p>
    </>
  )
}
