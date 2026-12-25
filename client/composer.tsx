import { X, MessageSquare, ArrowUp } from 'lucide-react'
import type { Selection } from './source'
import type { Review } from '../shared/contracts'
import { useRef, useEffect } from 'react'
import './styles/comments.css'
type Kind = Review['notes'][number]['kind']
type Props = {
  x: number
  y: number
  range?: Selection
  kind: Kind
  classify: (k: Kind) => void
  note: string
  write: (text: string) => void
  close: () => void
  post: () => void
}
export function Composer({ x, y, range, note, kind, classify, write, post, close }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector('textarea')?.focus()
    return () => el.close()
  }, [])
  const canPost = !!note.trim()
  return (
    <dialog
      ref={ref}
      aria-label="Comment on code"
      className="composer"
      style={{
        left: Math.max(8, Math.min(x, innerWidth - 368)),
        top: Math.max(8, Math.min(y + 8, innerHeight - 335)),
      }}
      onCancel={close}
    >
      <div className="row">
        <MessageSquare />
        <b>{range ? 'Comment on lines ' + range.start + '–' + range.end : 'Private note'}</b>
        <button className="iconbtn push" aria-label="Cancel comment" onClick={close}>
          <X />
        </button>
      </div>
      {range && <small>{range.path}</small>}
      {range?.quote && <blockquote>{range.quote}</blockquote>}
      <textarea
        rows={3}
        value={note}
        aria-label="Review note"
        maxLength={1000}
        onChange={(e) => write(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canPost) post()
        }}
        placeholder="Write a private comment…"
      />
      <div className="row">
        <select
          aria-label="Note type"
          value={kind}
          onChange={(e) => classify(e.target.value as Kind)}
        >
          {['General', 'Concern', 'Strength'].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <button className="primary push" disabled={!canPost} onClick={post}>
          Comment <ArrowUp />
        </button>
      </div>
    </dialog>
  )
}
