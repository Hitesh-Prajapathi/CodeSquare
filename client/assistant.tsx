import { useEffect, useRef, useState } from 'react'
import { GripHorizontal, X, Send, FileCode2, ShieldCheck, RotateCcw } from 'lucide-react'
import { api, info } from './ui'
import { Spinner } from './visual'
import './styles/assistant.css'
type Point = { x: number; y: number }
type Response = {
  answer: string
  sources: string[]
  marks?: { id: string; label: string; points: number | null; reason: string; max: number }[]
  partial: boolean
}
type Turn = { question: string; response: Response }
export function Assistant({
  revision,
  sha,
  visit,
}: {
  revision: string
  sha: string
  visit: (path: string) => void
}) {
  const [open, toggle] = useState(false),
    [consent, allow] = useState(false),
    [busy, pending] = useState(false)
  const [point, place] = useState<Point>(),
    [error, fail] = useState(''),
    [turns, add] = useState<Turn[]>([]),
    [input, set] = useState('')
  const drag = useRef<Point | undefined>(undefined),
    moved = useRef(false),
    end = useRef<HTMLDivElement>(null)
  const [size, resize] = useState({ w: innerWidth, h: innerHeight })
  useEffect(() => {
    const update = () => resize({ w: innerWidth, h: innerHeight })
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' })
  }, [turns, busy, error, open])
  const width = Math.min(385, size.w - 20),
    height = Math.min(540, size.h - 24)
  const left = Math.max(
    10,
    Math.min(size.w - 60, point?.x ?? (size.w > 950 ? size.w * 0.733 - 72 : size.w - 66)),
  )
  const top = Math.max(10, Math.min(size.h - 62, point?.y ?? size.h - 108))
  const events = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      moved.current = false
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current = { x: e.clientX - left, y: e.clientY - top }
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
      const x = e.clientX - drag.current.x,
        y = e.clientY - drag.current.y
      if (Math.hypot(x - left, y - top) > 3) moved.current = true
      if (moved.current) place({ x, y })
    },
    onLostPointerCapture: () => {
      drag.current = undefined
    },
  }
  async function send(question: string, scoring = false) {
    if (!consent || busy || !question.trim()) return
    pending(true)
    fail('')
    try {
      const response = await api<Response>('/revisions/' + revision + '/assistant', 'POST', {
        consent,
        revision,
        question,
        scoring,
        prior: turns.slice(-3).map((t) => t.question),
      })
      add([...turns, { question, response }])
      set('')
    } catch (e: any) {
      fail(e.message)
    } finally {
      pending(false)
    }
  }
  const scoring =
    /\b(score|scores|grade|marks|rating)\b|\brate (this|the|my|their)\b|\bout of (100|ten|10)\b/i.test(
      input,
    ) && !/\b(no|without|don't|avoid|not|never)\b/i.test(input)
  function submitQuestion() {
    if (scoring && !confirm('Include this assignment’s rubric and request advisory scores?')) return
    void send(input, scoring)
  }
  if (!info.groq && !info.demo) return null
  return (
    <>
      {!open ? (
        <button
          className="float-logo"
          aria-label="Open review assistant"
          style={{ left, top }}
          {...events}
          onClick={(e) => {
            if (!e.detail || !moved.current) toggle(true)
          }}
        >
          <span />
        </button>
      ) : (
        <section
          className="agent-box"
          aria-label="Review assistant"
          style={{
            width,
            height: consent ? height : 'auto',
            left: Math.min(size.w - width - 10, Math.max(10, left + 50 - width)),
            top: Math.max(
              10,
              Math.min(size.h - (consent ? height : 340) - 12, top + 50 - (consent ? height : 340)),
            ),
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') toggle(false)
          }}
        >
          <div className="agent-head row">
            <span className="brand-mark" />
            <div>
              <b>Review assistant</b>
              <small>Groq · {sha.slice(0, 8)}</small>
            </div>
            <span {...events} className="drag-handle" title="Drag to move">
              <GripHorizontal />
            </span>
            {consent && (
              <button
                className="iconbtn"
                disabled={busy}
                title="Clear chat and revoke consent"
                onClick={() => {
                  allow(false)
                  add([])
                  set('')
                  fail('')
                }}
              >
                <RotateCcw />
              </button>
            )}
            <button className="iconbtn" aria-label="Close assistant" onClick={() => toggle(false)}>
              <X />
            </button>
          </div>
          {!consent ? (
            <div className="agent-consent stack">
              <ShieldCheck />
              <h3>Review this submission</h3>
              {info.groq ? (
                <>
                  <p>
                    Groq will receive your questions, the assignment summary, repository paths and
                    up to four code excerpts per question. Scoring requests also include the rubric.
                  </p>
                  <small>Suggestions stay in this chat. Only you can save marks.</small>
                  <button className="primary" onClick={() => allow(true)}>
                    Allow for this submission
                  </button>
                </>
              ) : (
                <p>
                  Add a server-side Groq key to enable project questions. You can still review and
                  score this submission manually.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="agent-messages stack" aria-live="polite">
                {!turns.length && (
                  <>
                    <h3>What would you like to check?</h3>
                    <p>
                      Ask about the submitted version. Verify each finding in the linked source
                      files.
                    </p>
                    {[
                      'Compare the implementation with the brief',
                      'How does the API validate input?',
                      'Suggest scores using the rubric',
                    ].map((v, i) => (
                      <button key={v} disabled={busy} onClick={() => void send(v, i === 2)}>
                        {v}
                      </button>
                    ))}
                  </>
                )}
                {turns.map(({ question, response: r }, i) => (
                  <div className="stack" key={i}>
                    <div className="bubble">{question}</div>
                    <p>{r.answer}</p>
                    {r.marks && (
                      <div className="marks">
                        {r.marks.map((v) => (
                          <div key={v.id}>
                            <strong>
                              {v.label} · {v.points ?? 'Unassessed'}
                              {v.points != null ? '/' + v.max : ''}
                            </strong>
                            <p>{v.reason}</p>
                          </div>
                        ))}
                        <strong>
                          {r.marks.every((v) => v.points != null)
                            ? 'Suggested total · ' +
                              r.marks.reduce((sum, v) => sum + (v.points ?? 0), 0) +
                              '/100'
                            : 'Insufficient evidence for a total'}
                        </strong>
                      </div>
                    )}
                    {r.partial && <small>Partial repository listing</small>}
                    {r.sources.map((s) => (
                      <button
                        className="text"
                        key={s}
                        onClick={() => {
                          visit(s)
                          toggle(false)
                        }}
                      >
                        <FileCode2 />
                        {s}
                      </button>
                    ))}
                  </div>
                ))}
                {busy && (
                  <div className="row">
                    <Spinner />
                    Checking the submitted code…
                  </div>
                )}
                {error && <p role="alert">{error}</p>}
                <div ref={end} />
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  submitQuestion()
                }}
              >
                <div className="row">
                  <textarea
                    aria-label="Project question"
                    maxLength={1400}
                    value={input}
                    disabled={busy}
                    onChange={(e) => set(e.target.value)}
                    rows={2}
                    placeholder="Ask about this project…"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault()
                        submitQuestion()
                      }
                    }}
                  />
                  <button
                    aria-label="Send question"
                    className="primary iconbtn"
                    disabled={!input.trim() || busy}
                  >
                    <Send />
                  </button>
                </div>
                <small>
                  {scoring ? 'Includes rubric · advisory scores' : 'Read only · verify suggestions'}
                </small>
              </form>
            </>
          )}
        </section>
      )}
    </>
  )
}
