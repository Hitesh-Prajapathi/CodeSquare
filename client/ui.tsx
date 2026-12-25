import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ThemeSwitch, Illustration, Spinner, cover } from './visual'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Check,
  Copy,
  Link2,
  Layers,
  Inbox,
  ArrowUpRight,
  ArrowLeft,
  CalendarDays,
  Menu,
  X,
  ChevronDown,
  LogOut,
  SquareArrowOutUpRight,
  Search,
  ChevronRight,
} from 'lucide-react'
import { DateTime } from 'luxon'
import type { Assignment } from '../shared/contracts'
export const base = '/api/v1'
export let info: {
  demo: boolean
  groq: boolean
  origin: string
  format: boolean
  fixture?: string | null
}
export async function init() {
  info = await api('/info')
}
export class Failure extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message)
  }
}
export async function api<T = any>(
  path: string,
  method = 'GET',
  data?: any,
  headers: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<T> {
  const form = data instanceof FormData
  const response = await fetch(base + path, {
    method,
    signal,
    headers: {
      'X-CodeSquare': '1',
      ...(form || !data ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: form ? data : JSON.stringify(data),
  }).catch((err) => {
    if (err.name === 'AbortError') throw err
    throw new Failure(503, 'Connection lost. Check your network and retry.')
  })
  if (response.status === 204) return undefined as T
  const result = await response.json().catch(() => null)
  if (!result && response.ok) throw new Failure(502, 'Could not load this page. Please retry.')
  if (!response.ok)
    throw new Failure(
      response.status,
      result?.error?.message ?? 'Request failed. Try again.',
      result?.error?.fields,
    )
  return result
}
export function useQuery<T>(path: string, refresh = 0) {
  const [entry, set] = useState<{ key: string; data?: T; error?: string }>({ key: '' })
  const [nonce, retry] = useState(0)
  const key = path + ':' + refresh + ':' + nonce
  useEffect(() => {
    if (!path) return
    let valid = true
    const controller = new AbortController()
    api<T>(path, 'GET', undefined, {}, controller.signal)
      .then((data) => valid && set({ data, key }))
      .catch((e) => valid && set({ key, error: e.message }))
    return () => {
      valid = false
      controller.abort()
    }
  }, [key])
  return { ...(entry.key === key ? entry : {}), reload: () => retry((v) => v + 1) }
}
export function Busy({ error, reload }: { error?: string; reload?: () => void }) {
  return (
    <div
      role="status"
      aria-label={error ? undefined : 'Loading'}
      data-page-loading={!error ? '' : undefined}
      className="busy"
    >
      {error ? (
        <>
          <AlertCircle />
          {error}
          {reload && <button onClick={reload}>Retry</button>}
        </>
      ) : (
        <>
          <Spinner />
        </>
      )}
    </div>
  )
}
export function Alert({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (children) ref.current?.focus()
  }, [children])
  return children ? (
    <div className="alert" tabIndex={-1} ref={ref} role="alert">
      <AlertCircle />
      {children}
    </div>
  ) : null
}
export function Logo() {
  return (
    <span className="logo" aria-label="CodeSquare">
      <span aria-hidden="true" className="brand-mark" />
      CodeSquare
    </span>
  )
}
// Header links are outside the editor, so an editor's own Back button cannot guard them.
export function useUnsavedDraft(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = true
    }
    function guard(e: MouseEvent) {
      if (!(e.target instanceof Element)) return
      const action = e.target.closest('header a[href], header [data-sign-out]')
      if (
        !action ||
        (action instanceof HTMLAnchorElement && (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey))
      )
        return
      if (!confirm('Leave without saving your changes?')) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    window.addEventListener('beforeunload', warn)
    window.addEventListener('click', guard, true)
    return () => {
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('click', guard, true)
    }
  }, [dirty])
}
export function Top({ label, email }: { label?: ReactNode; email?: string }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [refresh, reload] = useState(0)
  const { data } = useQuery<{ all: number }>(email ? '/review-queue?limit=1' : '', refresh)
  const [trail, setTrail] = useState<{ task: string; title: string; id: string }>()
  useEffect(() => {
    const listener = () => reload((x) => x + 1)
    const crumb = (e: Event) => setTrail((e as CustomEvent).detail)
    window.addEventListener('reviews-changed', listener)
    window.addEventListener('review-path', crumb)
    window.addEventListener('focus', listener)
    return () => {
      window.removeEventListener('reviews-changed', listener)
      window.removeEventListener('review-path', crumb)
      window.removeEventListener('focus', listener)
    }
  }, [])
  const menu = (
    <>
      <Link
        aria-current={pathname.startsWith('/assignments') ? 'page' : undefined}
        to="/assignments"
      >
        <Layers />
        Assignments
      </Link>
      <Link aria-current={pathname === '/review-queue' ? 'page' : undefined} to="/review-queue">
        <Inbox />
        Review queue {data && <span className="count">{data.all}</span>}
      </Link>
    </>
  )
  return (
    <header className={label === 'Review workspace' ? 'review-header' : ''}>
      <div className="topinner">
        {email ? (
          <Link to="/assignments">
            <Logo />
          </Link>
        ) : (
          <Logo />
        )}
        {email &&
          (label === 'Review workspace' ? (
            <div className="crumbs">
              <Link to="/assignments">Assignments</Link>
              {trail && (
                <>
                  <ChevronRight />
                  <Link to={'/assignments/' + trail.id + '/submissions'}>{trail.task}</Link>
                  <ChevronRight />
                  <strong>{trail.title}</strong>
                </>
              )}
            </div>
          ) : (
            <nav className="mainnav">{menu}</nav>
          ))}
        <div className="row push">
          <ThemeSwitch />
          {email && (
            <details
              className="profile"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') e.currentTarget.open = false
              }}
            >
              <summary className="row" aria-label="Account">
                <span className="avatar">{email.slice(0, 2).toUpperCase()}</span>
                <Menu className="mobile-menu" />
                <ChevronDown />
              </summary>
              <div className="popup">
                <small>{email}</small>
                <div
                  className="mobile-menu"
                  onClick={(e) => {
                    e.currentTarget.closest('details')!.open = false
                  }}
                >
                  {menu}
                </div>
                <button
                  data-sign-out
                  onClick={async () => {
                    await api('/session', 'DELETE')
                    navigate('/login', { replace: true })
                  }}
                >
                  <LogOut />
                  Sign out
                </button>
              </div>
            </details>
          )}
        </div>
      </div>
    </header>
  )
}
export function Badge({ text }: { text: string }) {
  return <span className={'tag ' + text.replaceAll(' ', '').toLowerCase()}>{text}</span>
}
export function status(a: Assignment) {
  return !a.slug
    ? 'Draft'
    : !a.collects
      ? 'Published'
      : Date.parse(a.deadlineAt!) > Date.now()
        ? 'Open'
        : 'Closed'
}
export function display(iso?: string | null, zone = 'Asia/Kolkata') {
  return iso
    ? DateTime.fromISO(iso).setZone(zone).setLocale('en-IN').toFormat('d LLL yyyy · h:mm a ZZZZ')
    : 'No deadline'
}
export function CopyLink({
  url,
  small = false,
  text = 'Copy link',
}: {
  url: string
  small?: boolean
  text?: string
}) {
  const [done, set] = useState(false)
  return (
    <button
      type="button"
      title={text}
      aria-label={text}
      className={small ? 'iconbtn' : done ? 'primary copied' : 'primary'}
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url)
          set(true)
          setTimeout(() => set(false), 1700)
        } catch {
          window.prompt('Copy this link', url)
        }
      }}
    >
      {done ? <Check /> : <Copy />}
      {!small && (done ? 'Copied' : text)}
    </button>
  )
}
export function SearchBox({
  value,
  onChange,
  hint,
}: {
  value: string
  onChange: (s: string) => void
  hint: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    function focus(e: KeyboardEvent) {
      if (
        e.key !== '/' ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector('dialog[open]') ||
        document.activeElement?.matches('input,textarea,select,[contenteditable]')
      )
        return
      if (ref.current?.offsetWidth && document.querySelector('.search input') === ref.current) {
        e.preventDefault()
        ref.current.focus()
      }
    }
    document.addEventListener('keydown', focus)
    return () => document.removeEventListener('keydown', focus)
  }, [])
  return (
    <div className="search">
      <Search />
      <input
        ref={ref}
        type="search"
        aria-label={hint}
        placeholder={hint}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {!value && hint !== 'Find in file' && <kbd>/</kbd>}
    </div>
  )
}
export function External({ href, children }: { href?: string; children: ReactNode }) {
  return href ? (
    <a className="ext" target="_blank" rel="noopener noreferrer" href={href}>
      {children} <SquareArrowOutUpRight />
    </a>
  ) : null
}
export function DueInput({
  value,
  zone,
  change,
}: {
  value: string | null
  zone: string
  change: (iso: string | null) => void
}) {
  const date = value ? DateTime.fromISO(value).setZone(zone) : null
  const [time, setTime] = useState('10:00')
  function update(day: string, clock: string) {
    setTime(clock)
    change(
      day && clock
        ? DateTime.fromISO(day + 'T' + clock, { zone })
            .toUTC()
            .toISO()
        : null,
    )
  }
  return (
    <div className="split">
      <label>
        Deadline
        <input
          type="date"
          aria-label="Deadline"
          value={date?.toISODate() ?? ''}
          onChange={(e) => update(e.target.value, date?.toFormat('HH:mm') ?? time)}
        />
      </label>
      <label>
        Time
        <input
          type="time"
          aria-label="Time"
          value={date?.toFormat('HH:mm') ?? time}
          onChange={(e) => update(date?.toISODate() ?? '', e.target.value)}
        />
      </label>
    </div>
  )
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      className={
        title === 'Share assignment'
          ? 'share'
          : title === 'Candidate preview'
            ? 'preview-dialog'
            : ''
      }
      ref={dialog}
      onCancel={close}
      aria-label={title}
    >
      <div className="row">
        {title === 'Submission details' && (
          <button className="iconbtn" aria-label="Go back" onClick={close}>
            <ArrowLeft />
          </button>
        )}
        <h2>{title}</h2>
        <button className="push iconbtn" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}

// Production links always use the configured frontend domain, including private receipts.
// Loopback is permitted only for local development and the self-contained demo.
export function linkFor(path: string) {
  const origin = info.origin || location.origin
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  if (
    !loopback &&
    (!info.origin || !info.origin.startsWith('https://') || info.origin !== location.origin)
  )
    return ''
  return new URL(path, origin).href
}

export function Share({ a, close }: { a: Assignment; close: () => void }) {
  const url = linkFor('/a/' + a.slug)
  return (
    <Dialog title="Share assignment" close={close}>
      <div className="stack">
        <div className={'row sharedtitle ' + cover(a.title)}>
          <Illustration />
          <div>
            <div className="row wrap">
              <h3>{a.title}</h3>
              <Badge text={status(a)} />
            </div>
            {a.collects && (
              <small className="row">
                <CalendarDays />
                {status(a) === 'Closed' ? 'Closed' : 'Closes'} {display(a.deadlineAt, a.zone)}
              </small>
            )}
          </div>
        </div>
        {url ? (
          <>
            <label>
              {a.collects ? 'Candidate link' : 'Assignment brief link'}
              <span className="with-icon linkbox">
                <Link2 />
                <input
                  aria-label="Assignment link"
                  readOnly
                  value={url}
                  onFocus={(e) => e.currentTarget.select()}
                />
              </span>
            </label>
            <div className="row sharefoot">
              <a className="button" href={url} target="_blank" rel="noreferrer">
                <ArrowUpRight />
                {a.collects ? 'Open form' : 'Open brief'}
              </a>
              <CopyLink url={url} />
            </div>
          </>
        ) : (
          <Alert>Open CodeSquare on the assignment’s public domain to share this link.</Alert>
        )}
      </div>
    </Dialog>
  )
}
