import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ThemeSwitch } from './visual'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Check,
  Copy,
  Link2,
  Globe,
  Laptop,
  Clock,
  ExternalLink,
  ChevronDown,
  LogOut,
  SquareArrowOutUpRight,
  Search,
  LoaderCircle,
  ChevronRight,
} from 'lucide-react'
import { DateTime } from 'luxon'
import type { Assignment } from '../shared/contracts'
export const base = '/api/v1'
export let info: { demo: boolean; fixture: string | null; format: boolean }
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
  })
  if (response.status === 204) return undefined as T
  const result = await response.json().catch(() => null)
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
    <div className="busy">
      {error ? (
        <>
          <AlertCircle />
          {error}
          {reload && <button onClick={reload}>Retry</button>}
        </>
      ) : (
        <>
          <LoaderCircle className="spin" />
          Loading…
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
      <img width="36" height="36" alt="" src="/mark.svg" />
      CodeSquare
    </span>
  )
}
export function Top({ label, email }: { label?: ReactNode; email?: string }) {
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
        <div className="crumbs">
          {email ? (
            label ? (
              <>
                <Link to="/assignments">Assignments</Link>
                <ChevronRight />
                {label}
              </>
            ) : (
              'Hiring workspace'
            )
          ) : (
            'Candidate portal'
          )}
        </div>
        <div className="row push">
          {info.demo && <span className="tag demo">Local demo</span>}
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
                <span className="avatar">{info.demo ? 'CS' : email.slice(0, 2).toUpperCase()}</span>
                <ChevronDown />
              </summary>
              <div className="popup">
                <small>{email}</small>
                <button
                  onClick={async () => {
                    await api('/session', 'DELETE')
                    location.assign('/login')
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
      className={small ? 'iconbtn' : 'primary'}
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
  return (
    <input
      type="datetime-local"
      aria-label="Deadline"
      value={value ? DateTime.fromISO(value).setZone(zone).toFormat("yyyy-MM-dd'T'HH:mm") : ''}
      onChange={(e) => change(DateTime.fromISO(e.target.value, { zone }).toUTC().toISO())}
    />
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
      className={title === 'Share assignment' ? 'share' : ''}
      ref={dialog}
      onCancel={close}
      aria-label={title}
    >
      <div className="row">
        {title === 'Share assignment' && <Link2 className="linkmark" />}
        <h2>{title}</h2>
        <button className="push iconbtn" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  )
}

export function Share({ a, close }: { a: Assignment; close: () => void }) {
  const url = new URL('/a/' + a.slug, window.location.origin).href
  const local =
    ['localhost', '127.0.0.1', '[::1]', '0.0.0.0'].includes(location.hostname) || info.demo
  return (
    <Dialog title="Share assignment" close={close}>
      <div className="stack">
        <div className="row wrap">
          <strong>{a.title}</strong>
          <Badge text={status(a)} />
        </div>
        <label>
          {local
            ? 'Local preview link'
            : a.collects
              ? 'Public submission link'
              : 'Public brief link'}
          <input
            aria-label="Assignment link"
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
          />
        </label>
        {local ? (
          <div className="row notice">
            <Laptop />
            This link works only on this computer. Publish on your deployed site before sharing with
            candidates.
          </div>
        ) : (
          <p className="row">
            <Globe />
            Anyone with the link can open this page.
          </p>
        )}
        {a.collects && (
          <small className="row">
            <Clock />
            {status(a) === 'Closed' ? 'Closed' : 'Accepting submissions until'}{' '}
            {display(a.deadlineAt, a.zone)}
          </small>
        )}
        <div className="row wrap sharefoot">
          <a className="button" href={url} target="_blank" rel="noreferrer">
            <ExternalLink />
            Preview as candidate
          </a>
          <CopyLink url={url} text={local ? 'Copy local link' : 'Copy public link'} />
        </div>
      </div>
    </Dialog>
  )
}
