import { useState, useEffect, useLayoutEffect } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  LayoutGrid,
  List,
  Link2,
  ChevronLeft,
  Plus,
  ArrowRight,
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
import { Illustration, cover } from './visual'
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
    <div className={cards ? 'grid loading' : 'loading'} role="status" aria-label="Loading">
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
    <Dialog title="Change deadline" close={close}>
      <div className="stack">
        <p>
          {a.title} · {a.count} submissions
        </p>
        <small>Current deadline · {display(a.deadlineAt, a.zone)}</small>
        <label>
          New deadline · {a.zone}
          <DueInput value={value} zone={a.zone} change={set} />
        </label>
        <small>Extending a closed assignment restores access through the original links.</small>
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
          Save deadline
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
        <Link className="button primary push" to="/assignments/new">
          <Plus /> New<span className="desktop-word"> assignment</span>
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
              {s}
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
                    ? (state === 'Closed' ? 'Closed ' : 'Due ') + display(a.deadlineAt, a.zone)
                    : live
                      ? 'Published brief'
                      : 'Saved ' + display(a.updatedAt, a.zone)}
                </small>
              </div>
              {live && a.collects ? (
                <div className="progress">
                  <div className="row">
                    <span>
                      <b>{a.count}</b> {a.count === 1 ? 'submission' : 'submissions'}
                    </span>
                    <span className="push">{a.done} reviewed</span>
                  </div>
                  <div className="track">
                    <div style={{ width: (a.count ? (100 * a.done) / a.count : 0) + '%' }} />
                  </div>
                </div>
              ) : (
                <div className="progress">
                  {live ? (
                    'Brief only · No submissions'
                  ) : (
                    <>
                      <div className="row">
                        <span>
                          {
                            ['Assignment brief', 'Submission form', 'Review settings', 'Preview'][
                              draftStep
                            ]
                          }
                        </span>
                        <span className="push">
                          Step {stage} of {steps}
                        </span>
                      </div>
                      <div className="step-meter">
                        {Array.from({ length: steps }, (_, i) => (
                          <i key={i} className={i < stage ? 'done' : ''} />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
              <div className="actions row">
                <Link
                  className="ext"
                  to={open}
                  state={{ home: location.pathname + location.search }}
                  onClick={() => remember('card-' + a.id)}
                >
                  {!live ? 'Continue setup' : a.collects ? 'View submissions' : 'View brief'}
                  <ArrowRight />
                </Link>
                {live && (
                  <button
                    className="iconbtn push"
                    title="Share link"
                    aria-label={'Share ' + a.title}
                    onClick={() => sharing(a)}
                  >
                    <Link2 />
                  </button>
                )}
                <button
                  className={'iconbtn ' + (live ? 'duplicate' : 'push')}
                  title="Reuse assignment"
                  aria-label={'Reuse ' + a.title}
                  onClick={() => action(a, true)}
                >
                  <CopyPlus />
                </button>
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
type QueueData = { rows: Row[]; all: number; total: number; counts: Record<string, number> }
export function Queue() {
  const { id } = useParams(),
    loc = useLocation()
  const [sp, set] = useSearchParams()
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
  const path = '/assignments/' + id
  const qa = useQuery<Assignment>(path),
    a = qa.data
  const params = new URLSearchParams(sp)
  params.set('limit', String(limit))
  const qr = useQuery<QueueData>(path + '/submissions?' + params),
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
  useReturn(!!data && !!a)
  if (!a) return <Busy {...qa} />
  const counts = data ?? summary
  const done = counts?.counts.Reviewed ?? 0
  return (
    <main className="container queue">
      <Link className="back" to={loc.state?.home || '/assignments'}>
        <ArrowLeft />
        Assignments
      </Link>
      <div className={'queuehead panel row ' + cover(a.title)}>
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
            {done} of {counts.all} reviewed{' '}
            <span className="track">
              <span style={{ width: (100 * done) / (counts.all || 1) + '%' }} />
            </span>
          </small>
        )}
      </div>
      <div className="table">
        <div className="filters row">
          <div className="tabs">
            {['', ...states].map((s) => (
              <button
                key={s}
                aria-pressed={st === s}
                className={st === s ? 'active' : ''}
                onClick={() => edit('state', s)}
              >
                {s || 'All'}{' '}
                <span>{counts ? (s ? (counts.counts[s] ?? 0) : counts.all) : '…'}</span>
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
        <div className="tablerow thead">
          <span>Candidate</span>
          <span>Project</span>
          <span>Revision</span>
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
              <Link
                className="tablerow"
                id={'entry-' + r.id}
                key={r.id}
                to={'/review/' + r.id + '/r/' + r.currentNo}
                onClick={() => remember('entry-' + r.id)}
                state={{ from: loc.pathname + loc.search, home: loc.state?.home }}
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
                      {r.title || 'Untitled project'} · v{r.currentNo}
                    </small>
                  </span>
                </span>
                <span className="row">
                  {r.hasRepo ? <FolderGit2 /> : <FileText />}
                  {r.title || 'Untitled project'}
                </span>
                <span className="pin">v{r.currentNo}</span>
                <span>{display(r.updatedAt, a.zone)}</span>
                <Badge text={r.reviewState} />
                <ChevronRight />
              </Link>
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
              : 'Share the assignment link to start collecting projects.'}
          </div>
        )}
      </div>
      {modal === 'share' && <Share a={a} close={() => show(undefined)} />}
      {modal === 'deadline' && (
        <Deadline
          a={{ ...a, count: counts?.all ?? 0 }}
          close={() => show(undefined)}
          after={qa.reload}
        />
      )}
    </main>
  )
}
