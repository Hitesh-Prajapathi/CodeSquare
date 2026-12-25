import { Profile, ExportButton } from './profile'
import { useState, useEffect, useLayoutEffect } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  LayoutGrid,
  List,
  Link2,
  ChevronLeft,
  Plus,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CopyPlus,
  Clock,
  Trash2,
  MoreHorizontal,
  ExternalLink,
  ArrowLeft,
  ChevronRight,
  FolderGit2,
  FileText,
  ArrowDownWideNarrow,
} from 'lucide-react'
import { states, type Assignment, type Row } from '../shared/contracts'
import {
  useQuery,
  Busy,
  Badge,
  SearchBox,
  api,
  status,
  Share,
  display,
  DueInput,
  Dialog,
  Alert,
} from './ui'
import { Illustration, cover, Ring } from './visual'
import './styles/workspace.css'
type Position = { href: string; id: string; scroll: number }
// Each level keeps its own return point across assignment → queue → review.
const positions = new Map<string, Position>()
function remember(id: string) {
  positions.set(location.pathname, {
    href: location.pathname + location.search,
    id,
    scroll: window.scrollY,
  })
  if (positions.size > 12) positions.delete(positions.keys().next().value!)
}
function useReturn(ready: boolean) {
  useLayoutEffect(() => {
    const backTo = positions.get(location.pathname)
    if (!ready || !backTo || backTo.href !== location.pathname + location.search) return
    const { scroll, id } = backTo
    positions.delete(location.pathname)
    const frame = requestAnimationFrame(() => {
      document.getElementById(id)?.focus({ preventScroll: true })
      window.scrollTo(0, scroll)
    })
    return () => cancelAnimationFrame(frame)
  }, [ready])
}
function Skeleton({ cards = false }: { cards?: boolean }) {
  return (
    <div
      className={cards ? 'grid loading' : 'loading'}
      data-page-loading=""
      role="status"
      aria-label="Loading"
    >
      {Array.from({ length: 6 }, (_, i) => (
        <div className={cards ? 'panel stack' : 'row'} key={i}>
          <i />
          <i />
          <i />
        </div>
      ))}
    </div>
  )
}

export function Deadline({
  a,
  close,
  after,
}: {
  a: Assignment
  close: () => void
  after: () => void
}) {
  const [value, set] = useState(a.deadlineAt),
    [err, fail] = useState('')
  return (
    <Dialog title="Edit deadline" close={close}>
      <div className="stack">
        <h3>{a.title}</h3>
        <small>Current deadline · {display(a.deadlineAt, a.zone)}</small>
        <DueInput value={value} zone={a.zone} change={set} />
        <small>{a.zone}</small>
        <div className="notice">
          <Clock />
          {a.count} candidate{a.count === 1 ? '' : 's'} can use their existing links until the new
          deadline.
        </div>
        <Alert>{err}</Alert>
        <button
          className="primary"
          disabled={!value || a.deadlineAt === value}
          onClick={async () => {
            if (!value) return
            const shorter = value < a.deadlineAt!
            if (
              shorter &&
              !confirm(
                'Shorten the deadline to ' +
                  display(value, a.zone) +
                  '? ' +
                  (Date.parse(value) <= Date.now() ? 'The form will close immediately.' : ''),
              )
            )
              return
            try {
              await api('/assignments/' + a.id + '/deadline', 'PATCH', {
                deadlineAt: value,
                expectedVersion: a.version,
                confirm: shorter,
              })
              close()
              after()
            } catch (e: any) {
              fail(e.message)
            }
          }}
        >
          Update deadline <ArrowRight />
        </button>
      </div>
    </Dialog>
  )
}
export function Home() {
  const query = useQuery<Assignment[]>('/assignments')
  const [sp, params] = useSearchParams()
  const [share, sharing] = useState<Assignment>()
  const q = sp.get('q') ?? '',
    filter = sp.get('filter') ?? 'All',
    sort = sp.get('sort') ?? 'Recent',
    list = sp.get('view') === 'list'
  function edit(k: string, v: string) {
    const next = new URLSearchParams(sp)
    if (v) next.set(k, v)
    else next.delete(k)
    params(next, { replace: true })
  }
  const [menu, toggle] = useState(''),
    [due, change] = useState<Assignment>(),
    [err, fail] = useState('')
  const go = useNavigate(),
    data = query.data
  useReturn(!!data)
  useEffect(() => {
    if (!menu) return
    const dismiss = () => toggle('')
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismiss()
        document.getElementById('menu-' + menu)?.focus()
      }
    }
    document.addEventListener('click', dismiss)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('click', dismiss)
      document.removeEventListener('keydown', esc)
    }
  }, [menu])
  if (!data)
    return (
      <main className="container">
        <h1>Assignments</h1>
        {query.error ? <Busy {...query} /> : <Skeleton cards />}
      </main>
    )
  const active = data.filter((a) => status(a) === 'Open').length
  const todo = data.reduce((n, a) => n + a.count - a.done, 0)
  const rows = data.filter(
    (a) =>
      (filter === 'All' || status(a) === filter) && a.title.toLowerCase().includes(q.toLowerCase()),
  )
  if (sort === 'Name') rows.sort((a, b) => a.title.localeCompare(b.title))
  if (sort === 'Deadline')
    rows.sort((a, b) => (a.deadlineAt ?? 'z').localeCompare(b.deadlineAt ?? 'z'))
  async function action(a: Assignment, reuse: boolean) {
    if (!reuse && !confirm('Discard this draft?')) return
    try {
      if (reuse) {
        const copy = await api('/assignments/' + a.id + '/reuse', 'POST')
        go('/assignments/' + copy.id + '/edit')
      } else {
        await api('/assignments/' + a.id, 'DELETE')
        query.reload()
      }
    } catch (e: any) {
      fail(e.message)
    }
  }
  return (
    <main className="container home" onClick={() => toggle('')}>
      <div className="heading row">
        <div>
          <h1>Assignments</h1>
          <p>
            {active} open assignment{active === 1 ? '' : 's'} <span>·</span> {todo} submission
            {todo === 1 ? '' : 's'} left to review
          </p>
        </div>
        <Link className="button primary push" aria-label="New assignment" to="/assignments/new">
          <Plus />
          <span className="desktop-word">New assignment</span>
        </Link>
      </div>
      <div className="filters row">
        <div className="tabs">
          {[
            'All',
            'Open',
            'Draft',
            'Closed',
            ...(data.some((a) => status(a) === 'Published') ? ['Published'] : []),
          ].map((s) => (
            <button
              className={s === filter ? 'active' : ''}
              key={s}
              aria-pressed={s === filter}
              onClick={() => edit('filter', s === 'All' ? '' : s)}
            >
              {s === 'Draft' ? 'Drafts' : s}
              <span>{data.filter((a) => s === 'All' || s === status(a)).length}</span>
            </button>
          ))}
        </div>
        <SearchBox hint="Search assignments" value={q} onChange={(v) => edit('q', v)} />
        <label className="selecticon">
          <ArrowDownWideNarrow />
          <select aria-label="Sort by" value={sort} onChange={(e) => edit('sort', e.target.value)}>
            <option>Recent</option>
            <option>Name</option>
            <option>Deadline</option>
          </select>
        </label>
        <div className="segment view" role="group" aria-label="View">
          <button aria-label="Grid view" aria-pressed={!list} onClick={() => edit('view', '')}>
            <LayoutGrid />
          </button>
          <button aria-label="List view" aria-pressed={list} onClick={() => edit('view', 'list')}>
            <List />
          </button>
        </div>
      </div>
      <Alert>{err}</Alert>
      <div className={list ? 'grid aslist' : 'grid'}>
        {rows.map((a) => {
          const state = status(a),
            path = '/assignments/' + a.id,
            live = !!a.slug
          const draftStep = a.draftStep ?? 0
          const steps = a.collects ? 4 : 2
          const stage = a.collects ? draftStep + 1 : draftStep === 3 ? 2 : 1
          const open = live ? (a.collects ? path + '/submissions' : '/a/' + a.slug) : path + '/edit'
          return (
            <article
              key={a.id}
              className={'card ' + cover(a.title) + (menu === a.id ? ' raised' : '')}
            >
              <div className="row banner">
                <Illustration />
                <Badge text={state} />
                <button
                  aria-label={'Actions for ' + a.title}
                  id={'menu-' + a.id}
                  aria-expanded={menu === a.id}
                  className="iconbtn"
                  onClick={(e) => {
                    e.stopPropagation()
                    toggle(menu === a.id ? '' : a.id)
                  }}
                >
                  <MoreHorizontal />
                </button>
                {menu === a.id && (
                  <div className="popup">
                    <button onClick={() => action(a, true)}>
                      <CopyPlus />
                      Reuse assignment
                    </button>
                    {live ? (
                      <>
                        <button aria-label={'Share ' + a.title} onClick={() => sharing(a)}>
                          <Link2 />
                          Share link
                        </button>
                        <Link to={'/a/' + a.slug} target="_blank">
                          <ExternalLink />
                          View public page
                        </Link>
                        {a.collects && (
                          <button onClick={() => change(a)}>
                            <Clock />
                            Change deadline
                          </button>
                        )}
                      </>
                    ) : (
                      <button onClick={() => action(a, false)}>
                        <Trash2 />
                        Discard draft
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="ident">
                <h2>
                  <Link
                    id={'card-' + a.id}
                    to={open}
                    state={{ home: location.pathname + location.search }}
                    onClick={() => remember('card-' + a.id)}
                  >
                    {a.title}
                  </Link>
                </h2>
                <small className="row">
                  {live ? <CalendarDays /> : <Clock />}
                  {live && a.collects
                    ? state === 'Closed'
                      ? 'Closed ' + display(a.deadlineAt, a.zone).split(' · ')[0]
                      : 'Due ' + display(a.deadlineAt, a.zone)
                    : live
                      ? 'Published brief'
                      : 'Edited ' + display(a.updatedAt, a.zone).split(' · ')[0]}
                </small>
              </div>
              <div className="cardfoot row">
                <Ring value={live ? a.done : stage} max={live ? a.count : steps} />
                <small>
                  {live
                    ? a.collects
                      ? a.done + ' of ' + a.count + ' reviewed'
                      : 'Brief only'
                    : 'Step ' + stage + ' of ' + steps}
                </small>
                <Link
                  className="ext push"
                  to={open}
                  state={{ home: location.pathname + location.search }}
                  onClick={() => remember('card-' + a.id)}
                >
                  {!live ? 'Resume draft' : a.collects ? 'Submissions' : 'View brief'}
                  <ArrowUpRight />
                </Link>
              </div>
            </article>
          )
        })}
      </div>
      {!rows.length && (
        <div className="panel empty">
          <FolderGit2 />
          <h2>{data.length ? 'No matches' : 'Create your first assignment'}</h2>
          {data.length ? (
            <button
              onClick={() => {
                params({}, { replace: true })
              }}
            >
              Clear filters
            </button>
          ) : (
            <Link className="button" to="/assignments/new">
              Create submission link
            </Link>
          )}
        </div>
      )}
      {share && <Share a={share} close={() => sharing(undefined)} />}
      {due && <Deadline a={due} close={() => change(undefined)} after={query.reload} />}
    </main>
  )
}
type QueueData = {
  rows: (Row & { assignment: string; zone: string })[]
  assignmentCount: number
  all: number
  total: number
  counts: Record<string, number>
}
export function Queue() {
  const { id } = useParams(),
    loc = useLocation()
  const [sp, set] = useSearchParams()
  const [candidate, openCandidate] = useState('')
  const [modal, show] = useState<'deadline' | 'share'>()
  const [q, search] = useState(sp.get('q') ?? '')
  const [mobile, resize] = useState(innerWidth < 720)
  useEffect(() => {
    const m = matchMedia('(max-width:719px)')
    function reset() {
      resize(m.matches)
    }
    m.addEventListener('change', reset)
    return () => m.removeEventListener('change', reset)
  }, [])
  const limit = mobile ? 5 : 6,
    page = Number(sp.get('page') || 1),
    st = sp.get('state') ?? ''
  function edit(k: string, v: string) {
    const next = new URLSearchParams(sp)
    if (v) next.set(k, v)
    else next.delete(k)
    if (k !== 'page') next.delete('page')
    set(next, { replace: true, state: loc.state })
  }
  const path = id ? '/assignments/' + id : ''
  const qa = useQuery<Assignment>(path),
    a = qa.data
  const params = new URLSearchParams(sp)
  params.set('limit', String(limit))
  const qr = useQuery<QueueData>((id ? path + '/submissions?' : '/review-queue?') + params),
    data = qr.data
  const [summary, keep] = useState<QueueData>()
  useEffect(() => {
    if (data) {
      keep(data)
      if (page > 1 && data.rows.length === 0) edit('page', '')
    }
  }, [data])
  useEffect(() => {
    if (q === (sp.get('q') ?? '')) return
    const t = setTimeout(() => edit('q', q), 220)
    return () => clearTimeout(t)
  }, [q, sp])
  useReturn(!!data && (!id || !!a))
  if (id && !a) return <Busy {...qa} />
  const counts = data ?? summary
  const done = counts?.counts.Reviewed ?? 0
  const resume = data?.rows.find((r) => r.reviewState === 'In review') ?? data?.rows[0]
  const navState = { from: loc.pathname + loc.search, home: loc.state?.home }
  return (
    <main className={'container queue' + (!id ? ' cross' : '')}>
      <Link className="back" to={loc.state?.home || '/assignments'}>
        <ArrowLeft />
        {a ? 'Assignments' : 'Workspace'}
      </Link>
      {a ? (
        <>
          <div className={'queuehead row ' + cover(a.title)}>
            <Illustration />
            <div className="identity">
              <div className="row wrap">
                <h1>{a.title}</h1>
                <Badge text={status(a)} />
              </div>
              <p className="row wrap">
                <CalendarDays />
                {status(a) === 'Closed' ? 'Closed' : 'Due'} {display(a.deadlineAt, a.zone)}{' '}
                <button className="text" onClick={() => show('deadline')}>
                  Edit deadline
                </button>
              </p>
            </div>
            <div className="row push">
              <ExportButton assignment={a.id} />
              <Link className="button" to={'/a/' + a.slug} target="_blank">
                <ExternalLink /> View form
              </Link>
              <button className="primary" onClick={() => show('share')}>
                <Link2 />
                Share link
              </button>
            </div>
          </div>
          <div className="row queue-title">
            <h2>Submissions</h2>
            <span className="count">{counts?.all ?? '…'}</span>
            {counts && (
              <small className="row push">
                <Ring value={done} max={counts.all} /> {done} of {counts.all} reviewed
              </small>
            )}
          </div>
        </>
      ) : (
        <div className="heading row">
          <div>
            <h1>Review queue</h1>
            {counts && (
              <p>
                {counts.all} open review{counts.all === 1 ? '' : 's'} across{' '}
                {counts.assignmentCount} assignment{counts.assignmentCount === 1 ? '' : 's'}.
              </p>
            )}
          </div>
          {resume && (
            <button className="button primary push" onClick={() => openCandidate(resume.id)}>
              {resume.reviewState === 'In review' ? 'Resume review' : 'Start review'}
              <ArrowRight />
            </button>
          )}
        </div>
      )}
      <div className="filters row">
        <div className="tabs">
          {['', ...(id ? states : states.slice(0, 2))].map((s) => (
            <button
              key={s}
              aria-pressed={st === s}
              className={st === s ? 'active' : ''}
              onClick={() => edit('state', s)}
            >
              {s || 'All'} <span>{counts ? (s ? (counts.counts[s] ?? 0) : counts.all) : '…'}</span>
            </button>
          ))}
        </div>
        <SearchBox
          hint="Name, project or email"
          value={q}
          onChange={(v) => search(v.slice(0, 120))}
        />
        <label className="selecticon">
          <ArrowDownWideNarrow />
          <select
            aria-label="Submission order"
            value={sp.get('order') ?? 'newest'}
            onChange={(e) => edit('order', e.target.value)}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </label>
      </div>
      <div className="table panel">
        <div className="tablerow thead">
          <span>Candidate</span>
          {!a && <span>Assignment</span>}
          <span>Project</span>
          {a && <span>Revision</span>}
          <span>Last saved</span>
          <span>Review status</span>
        </div>
        {!data ? (
          qr.error ? (
            <Busy {...qr} />
          ) : (
            <Skeleton />
          )
        ) : data.rows.length ? (
          <>
            {data.rows.map((r, i) => (
              <button
                className="tablerow"
                id={'entry-' + r.id}
                key={r.id}
                aria-haspopup="dialog"
                onClick={() => openCandidate(r.id)}
              >
                <span className="row">
                  <span className={'avatar tone' + (i % 6)}>
                    {(r.name || 'ID')
                      .split(' ')
                      .map((s) => s[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                  <span>
                    <strong>{r.name || r.id.slice(0, 8)}</strong>
                    <small>{r.email}</small>
                    <small className="mobrow">
                      {!a ? r.assignment + ' · ' : ''}
                      {r.title || 'Untitled project'} · v{r.currentNo}
                    </small>
                  </span>
                </span>
                {!a && <span>{r.assignment}</span>}
                <span className="row">
                  {r.hasRepo ? <FolderGit2 /> : <FileText />}
                  {r.title || 'Untitled project'}
                </span>
                {a && (
                  <span className="row">
                    v{r.currentNo}
                    {r.currentNo > 1 && r.reviewState !== 'Reviewed' && (
                      <span className="revision">Updated</span>
                    )}
                  </span>
                )}
                <span>
                  {display(r.updatedAt, r.zone)
                    .replace(/ (\d{4}) · /, ' · ')
                    .replace(/ (?:IST|GMT.*|UTC)$/, '')}
                </span>
                <Badge text={r.reviewState} />
                <ChevronRight />
              </button>
            ))}
            <div className="pager row">
              <small>
                Showing {(page - 1) * limit + 1}–{(page - 1) * limit + data.rows.length} of{' '}
                {data.total}
              </small>
              <button
                aria-label="Previous page"
                className="push"
                disabled={page <= 1}
                onClick={() => edit('page', String(page - 1))}
              >
                <ChevronLeft />
              </button>
              {page} / {Math.ceil(data.total / limit)}
              <button
                aria-label="Next page"
                disabled={page * limit >= data.total}
                onClick={() => edit('page', String(page + 1))}
              >
                <ChevronRight />
              </button>
            </div>
          </>
        ) : (
          <div className="empty">
            {counts?.all
              ? 'No matching submissions.'
              : a
                ? 'Share the assignment link to start collecting projects.'
                : 'All reviews are complete.'}
          </div>
        )}
      </div>
      {candidate && (
        <Profile
          id={candidate}
          close={() => openCandidate('')}
          next={() => remember('entry-' + candidate)}
          state={navState}
        />
      )}
      {a && modal === 'share' && <Share a={a} close={() => show(undefined)} />}
      {a && modal === 'deadline' && (
        <Deadline
          a={{ ...a, count: counts?.all ?? 0 }}
          close={() => show(undefined)}
          after={qa.reload}
        />
      )}
    </main>
  )
}
