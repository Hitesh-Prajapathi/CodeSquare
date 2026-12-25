import { useState, useEffect, useMemo } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  LockKeyhole,
  GitCommitHorizontal,
  MessageSquare,
  GitBranch,
  Plus,
  X,
  Save,
  Check,
  PanelRightClose,
  PanelLeftClose,
  Download,
  File,
} from 'lucide-react'
import {
  api,
  base,
  Busy,
  useQuery,
  Badge,
  CopyLink,
  Alert,
  SearchBox,
  display,
  External,
} from './ui'
import './styles/reader.css'
import { Branch, Source, EvidenceView, HistoryView, type Selection } from './source'
import {
  titles,
  type Revision,
  type Assignment,
  type TreeFile,
  type Review,
} from '../shared/contracts'
type History = {
  current: number
  assignment: Assignment
  history: { _id: string; no: number; acceptedAt: string }[]
}

export function Reader() {
  const { id, n } = useParams(),
    loc = useLocation()
  const history = useQuery<History>('/submissions/' + id + '/revisions')
  const rev = history.data?.history.find((r) => r.no === Number(n))
  const root = rev ? '/revisions/' + rev._id : ''
  const detail = useQuery<Revision>(root),
    grade = useQuery<Review>(root && root + '/review')
  if (!history.data) return <Busy {...history} />
  if (!rev) return <Busy error="Revision unavailable" />
  if (!detail.data) return <Busy {...detail} />
  if (!grade.data) return <Busy {...grade} />
  return (
    <Workspace
      data={history.data}
      from={loc.state?.from}
      item={detail.data}
      initial={grade.data}
      root={root}
    />
  )
}
function Workspace({
  data,
  from,
  item,
  initial,
  root,
}: {
  data: History
  from?: string
  item: Revision
  initial: Review
  root: string
}) {
  const go = useNavigate(),
    loc = useLocation()
  const a = data.assignment,
    p = item.repo,
    current = data.current === item.no
  const [tab, show] = useState('Submission'),
    [mobile, mob] = useState(p ? 'Code' : 'Review'),
    [left, toggleLeft] = useState(true),
    [right, toggleRight] = useState(true)
  const [path, open] = useState(''),
    [tabs, setTabs] = useState<string[]>([]),
    [selection, select] = useState<Selection>(),
    [search, find] = useState(''),
    [excluded, exclude] = useState(false)
  const [grade, edit] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [status, report] = useState('')
  const [note, write] = useState(''),
    [kind, classify] = useState<'Strength' | 'Concern' | 'General'>('General')
  const [widths, resize] = useState({ left: 18, right: 28 })
  const [extra, extend] = useState<TreeFile[]>([])
  const tree = useQuery<{ files: TreeFile[]; truncated: boolean }>(p ? root + '/tree' : '')
  const files = useMemo(
    () => [...(tree.data?.files ?? []), ...extra].sort((a, b) => a.path.localeCompare(b.path)),
    [tree.data, extra],
  )
  const skipped = files.filter((f) => f.reason)
  const [dirty, mark] = useState(false)
  const [composing, compose] = useState(false)
  const [filesCache] = useState(() => new Map<string, { text?: string; reason?: string }>())
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function pick(f: string, sel?: Selection) {
    open(f)
    select(sel)
    mob('Code')
    if (f) setTabs((t) => (t.includes(f) ? t : [...t, f]))
  }
  function inspector(name: string) {
    if (name === 'Notes') compose(true)
    show(name)
    mob('Review')
    toggleRight(true)
  }
  useEffect(() => {
    const first = tree.data?.files.find((f) => /^readme(\.md)?$/i.test(f.path))
    if (first && !path) pick(first.path)
  }, [tree.data])
  const editable = current && grade.state !== 'Reviewed'
  function change(changes: Partial<Review>) {
    edit({ ...grade, ...changes })
    mark(true)
    report('')
    fail('')
  }
  async function save(action = '') {
    setBusy(true)
    fail('')
    report('')
    try {
      const { notes, scores, version, feedback } = grade
      const g = await api(root + '/review' + action, action ? 'POST' : 'PUT', {
        notes,
        scores,
        expectedVersion: version,
        feedback,
      })
      edit(g)
      mark(false)
      report(
        action === '/complete'
          ? 'Review completed'
          : action === '/reopen'
            ? 'Review reopened'
            : 'Draft saved',
      )
    } catch (e: any) {
      fail(e.message)
    } finally {
      setBusy(false)
    }
  }
  const total = Object.values(grade.scores).reduce((x, y) => x + y, 0),
    assessed = a.rubric.filter((c) => grade.scores[c.id] != null).reduce((n, c) => n + c.max, 0)
  const repo = p && p.repoId !== -1 ? 'https://github.com/' + p.owner + '/' + p.repo : ''
  const gitPath = (f: string) =>
    repo && p ? repo + '/blob/' + p.sha + '/' + f.split('/').map(encodeURIComponent).join('/') : ''
  const back = from || '/assignments/' + a.id + '/submissions'
  return (
    <main className="reviewpage">
      <div className="reviewtop row">
        <Link
          className="iconbtn button"
          to={back}
          state={{ home: loc.state?.home }}
          aria-label="Back to submissions"
          onClick={(e) => {
            if (dirty && !confirm('Discard unsaved review changes?')) e.preventDefault()
          }}
        >
          <ArrowLeft />
        </Link>
        <span className="avatar">
          {(item.fields.name || 'ID')
            .split(' ')
            .map((x) => x[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </span>
        <div className="review-person">
          <h2>{item.fields.name || item.submissionId.slice(0, 8)}</h2>
          <small>
            {item.fields.title || 'Untitled project'} · {a.title}
          </small>
        </div>
        <Badge text={grade.state} />
        <div className="row push wrap">
          <select
            aria-label="Revision"
            value={item.no}
            onChange={(e) => {
              if (!dirty || confirm('Discard unsaved review changes?')) {
                mark(false)
                go('/review/' + item.submissionId + '/r/' + e.target.value, { state: loc.state })
              }
            }}
          >
            {data.history.map((h) => (
              <option key={h.no} value={h.no}>
                Revision {h.no}
                {h.no === data.current ? ' · Current' : ''}
              </option>
            ))}
          </select>
          {p && (
            <>
              <span className="pin row" title={p.sha}>
                <GitCommitHorizontal />
                {p.sha.slice(0, 8)}
              </span>
              <CopyLink url={p.sha} text="Copy SHA" small />
            </>
          )}
          {editable && (
            <button className="primary" disabled={busy} onClick={() => save()}>
              <Save />
              Save draft
            </button>
          )}
        </div>
      </div>
      {!current && <div className="notice">Historical submission · Read only</div>}
      {p?.repoId === -1 && (
        <div className="fixture">
          Sample repository · The code and history in this demo are fictional.
        </div>
      )}
      <Alert>{error}</Alert>
      {status && (
        <div className="success" role="status">
          {status}
        </div>
      )}
      <nav className="mobtabs">
        {['Files', 'Code', 'Review'].map((t) => (
          <button key={t} className={mobile === t ? 'active' : ''} onClick={() => mob(t)}>
            {t}
          </button>
        ))}
      </nav>
      <div
        style={
          {
            '--tree-width': widths.left + '%',
            '--review-width': widths.right + '%',
          } as React.CSSProperties
        }
        className={'workspace ' + (!left ? 'noLeft ' : '') + (!right ? 'noRight ' : '')}
      >
        {(['left', 'right'] as const).map(
          (side) =>
            (side === 'left' ? left : right) && (
              <div
                className={'splitter ' + side}
                key={side}
                tabIndex={0}
                role="separator"
                aria-orientation="vertical"
                aria-label={side === 'left' ? 'Explorer width' : 'Review width'}
                aria-valuenow={widths[side]}
                aria-valuemin={side === 'left' ? 16 : 24}
                aria-valuemax={side === 'left' ? 30 : 35}
                onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                  const x = Math.round((e.clientX / window.innerWidth) * 100)
                  resize({
                    ...widths,
                    [side]:
                      side === 'left'
                        ? Math.min(30, Math.max(16, x))
                        : Math.min(35, Math.max(24, 100 - x)),
                  })
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
                  const delta = (e.key === 'ArrowRight' ? 1 : -1) * (side === 'left' ? 1 : -1)
                  resize({
                    ...widths,
                    [side]: Math.max(
                      side === 'left' ? 16 : 24,
                      Math.min(side === 'left' ? 30 : 35, widths[side] + delta),
                    ),
                  })
                }}
              />
            ),
        )}
        <aside className={'explorer ' + (mobile === 'Files' ? 'shown' : '')}>
          <div className="row subheading">
            Explorer
            <button
              className="iconbtn push"
              title="Collapse files"
              onClick={() => toggleLeft(false)}
            >
              <PanelLeftClose />
            </button>
          </div>
          {p ? (
            <>
              <SearchBox value={search} onChange={find} hint="Find a file" />
              <div className="row branch">
                <GitBranch />
                {p.branch}
                <span className="pin push">{p.sha.slice(0, 8)}</span>
              </div>
              {!tree.data ? (
                <Busy {...tree} />
              ) : (
                <>
                  {tree.data.truncated && (
                    <small>Partial tree · expand folders to load more.</small>
                  )}
                  <div
                    className="tree"
                    onKeyDown={(e) => {
                      const list = Array.from(e.currentTarget.querySelectorAll('button')),
                        i = list.indexOf(e.target as HTMLButtonElement)
                      const next = (
                        {
                          ArrowDown: i + 1,
                          ArrowUp: i - 1,
                          Home: 0,
                          End: list.length - 1,
                        } as Record<string, number>
                      )[e.key]
                      if (next !== undefined) {
                        e.preventDefault()
                        list[next]?.focus()
                      }
                    }}
                  >
                    {excluded ? (
                      skipped.map((f) => (
                        <div key={f.path} className="skipped">
                          <b>{f.path}</b>
                          <small>
                            {f.reason} · {Math.ceil(f.size / 1024)} KiB
                          </small>
                          <External href={gitPath(f.path)}>Open on GitHub</External>
                        </div>
                      ))
                    ) : (
                      <Branch
                        items={files.filter((f) =>
                          f.path.toLowerCase().includes(search.toLowerCase()),
                        )}
                        prefix=""
                        selected={path}
                        pick={pick}
                        expand={!!search}
                        load={async (dir) => {
                          if (files.some((f) => f.path.startsWith(dir + '/'))) return
                          try {
                            const { files } = await api(
                              root + '/tree?path=' + encodeURIComponent(dir),
                            )
                            extend((prev) => [...prev, ...files])
                          } catch (e: any) {
                            fail(e.message)
                          }
                        }}
                      />
                    )}
                  </div>
                  {!!skipped.length && (
                    <div className="exclusions">
                      <button className="skip" onClick={() => exclude(!excluded)}>
                        {excluded
                          ? 'Show all files'
                          : 'Excluded from preview (' + skipped.length + ')'}
                      </button>
                      {!excluded &&
                        skipped.slice(0, 2).map((f) => (
                          <small className="row" key={f.path}>
                            <span title={f.path}>{f.path.split('/').pop()}</span>
                            <span className="push">{f.reason}</span>
                          </small>
                        ))}
                      {repo && <External href={repo + '/tree/' + p.sha}>View on GitHub</External>}
                    </div>
                  )}
                </>
              )}
            </>
          ) : (
            <p>No repository supplied.</p>
          )}
        </aside>
        <section className={'source ' + (mobile === 'Code' ? 'shown' : '')}>
          <div className="filetabs row">
            {!left && <button onClick={() => toggleLeft(true)}>Files</button>}
            {tabs.map((f) => (
              <div key={f} className={'row ' + (path === f ? 'active' : '')}>
                <button onClick={() => pick(f)} title={f}>
                  {f.split('/').pop()}
                </button>
                <button
                  title="Close file"
                  onClick={() => {
                    const next = tabs.filter((v) => v !== f)
                    setTabs(next)
                    if (f === path) pick(next.at(-1) ?? '')
                  }}
                >
                  <X />
                </button>
              </div>
            ))}
            {!right && (
              <button className="push" onClick={() => toggleRight(true)}>
                Review
              </button>
            )}
          </div>
          {path ? (
            <Source
              cache={filesCache}
              key={path}
              path={path}
              root={root}
              link={gitPath(path)}
              sel={selection}
              set={select}
              annotate={() => inspector('Notes')}
              editable={editable}
            />
          ) : (
            <div className="empty">
              <File />
              <h2>{item.fields.title || 'Submission details'}</h2>
              <p>{item.fields.summary}</p>
              <p>
                {p
                  ? 'Select a file from the explorer.'
                  : 'Review the submitted links and documents.'}
              </p>
            </div>
          )}
          {p && (
            <div className="codefooter row">
              <LockKeyhole />
              Read only <GitCommitHorizontal />
              {p.sha.slice(0, 8)}
              <span className="push">{path.split('/').pop()}</span>
            </div>
          )}
        </section>
        <aside className={'inspector ' + (mobile === 'Review' ? 'shown' : '')}>
          <div className="row subheading">
            Review panel
            <button
              className="push iconbtn"
              title="Collapse panel"
              onClick={() => toggleRight(false)}
            >
              <PanelRightClose />
            </button>
          </div>
          <div className="insTabs">
            {['Submission', ...(p ? ['Evidence', 'Commits'] : []), 'Notes', 'Score'].map((t) => (
              <button
                className={tab === t ? 'active' : ''}
                key={t}
                aria-pressed={tab === t}
                onClick={() => show(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div key={tab} className={'inspect stack ' + tab.toLowerCase()}>
            {tab === 'Submission' && (
              <>
                <div>
                  <small>Saved {display(item.acceptedAt)}</small>
                  <h3>{item.fields.title}</h3>
                </div>
                {Object.entries(item.fields).map(([k, v]) => (
                  <div key={k}>
                    <small>{titles[k as keyof typeof titles]}</small>
                    {['repository', 'demo', 'site', 'profile'].includes(k) &&
                    !(k === 'repository' && !repo) ? (
                      <External href={k === 'repository' ? repo + '/tree/' + p?.sha : v}>
                        {new URL(v).hostname}
                      </External>
                    ) : (
                      <p>{v}</p>
                    )}
                  </div>
                ))}
                {item.documents.map((d, i) => (
                  <div key={i}>
                    <b>{d.title}</b>
                    {d.url ? (
                      <External href={d.url}>{new URL(d.url).hostname}</External>
                    ) : (
                      <a href={base + root + '/assets/' + d.assetId} className="ext">
                        <Download />
                        {d.filename} · {Math.ceil(d.size! / 1024)} KiB
                      </a>
                    )}
                  </div>
                ))}
                {a.questions.map((q) => (
                  <div key={q.id}>
                    <b>{q.label}</b>
                    <p>{item.answers[q.id] || 'No response'}</p>
                  </div>
                ))}
              </>
            )}
            {tab === 'Evidence' && <EvidenceView root={root} pick={pick} />}
            {tab === 'Commits' && <HistoryView root={root} repo={repo} />}
            {tab === 'Notes' && (
              <>
                <div className="row">
                  <h2>
                    Notes <span className="count">{grade.notes.length}</span>
                  </h2>
                  {editable && (
                    <button className="push" onClick={() => compose(!composing)}>
                      <Plus />
                      {composing ? 'Hide editor' : 'New note'}
                    </button>
                  )}
                </div>
                {!grade.notes.length && !composing && (
                  <p>Select source lines to attach a note, or add a general observation.</p>
                )}
                {editable && composing && (
                  <>
                    <select
                      aria-label="Note type"
                      value={kind}
                      onChange={(e) => classify(e.target.value as typeof kind)}
                    >
                      {['General', 'Concern', 'Strength'].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                    {selection && (
                      <button onClick={() => select(undefined)}>
                        {selection.path} · {selection.start}–{selection.end} <X />
                      </button>
                    )}
                    <textarea
                      rows={4}
                      aria-label="Review note"
                      maxLength={1000}
                      value={note}
                      placeholder="Write a private observation…"
                      onChange={(e) => write(e.target.value)}
                    />
                    <button
                      disabled={!note.trim()}
                      onClick={() => {
                        change({
                          notes: [...grade.notes, { kind, text: note.trim(), ...selection }],
                        })
                        compose(false)
                        write('')
                        select(undefined)
                      }}
                    >
                      <Plus />
                      Add note to draft
                    </button>
                  </>
                )}
                {grade.notes.map((n, i) => (
                  <div className="note" key={i}>
                    <span className={'tag ' + n.kind.toLowerCase()}>
                      <MessageSquare />
                      {n.kind}
                    </span>
                    {n.path && (
                      <button className="text" onClick={() => pick(n.path!, n as Selection)}>
                        {n.path} · {n.start}–{n.end}
                      </button>
                    )}
                    <p>{n.text}</p>
                    {editable && (
                      <button
                        className="text"
                        onClick={() => change({ notes: grade.notes.filter((_, j) => i !== j) })}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </>
            )}
            {tab === 'Score' && (
              <>
                <div className="score-summary">
                  <div className="row wrap">
                    <b>Manual score</b>
                    <h2 className="push">
                      {total} / {assessed} assessed
                    </h2>
                  </div>
                  <div className="track">
                    <span style={{ width: Math.min(100, Math.max(0, total)) + '%' }} />
                  </div>
                  {assessed !== 100 && <small>{100 - assessed} points pending</small>}
                </div>
                {a.rubric.map((c) => (
                  <label className="row score" key={c.id}>
                    {c.label}
                    <input
                      type="number"
                      className="push"
                      min="0"
                      max={c.max}
                      disabled={!editable}
                      value={grade.scores[c.id] ?? ''}
                      onChange={(e) => {
                        const scores = { ...grade.scores }
                        if (e.target.value === '') delete scores[c.id]
                        else scores[c.id] = Number(e.target.value)
                        change({ scores })
                      }}
                    />{' '}
                    <span>/ {c.max}</span>
                  </label>
                ))}
                <label>
                  Feedback
                  <textarea
                    rows={4}
                    maxLength={5000}
                    disabled={!editable}
                    value={grade.feedback}
                    onChange={(e) => change({ feedback: e.target.value })}
                  />
                </label>
                {current &&
                  (editable ? (
                    <button
                      className="primary finish"
                      disabled={busy || assessed !== 100}
                      onClick={() => {
                        if (confirm('Complete review with ' + total + '/100?')) save('/complete')
                      }}
                    >
                      <Check />
                      Mark reviewed
                    </button>
                  ) : (
                    <button onClick={() => save('/reopen')}>Reopen review</button>
                  ))}
              </>
            )}
            {dirty && <small>Unsaved changes · Save draft to keep them.</small>}
          </div>
          {tab === 'Notes' && (
            <div className="inspector-foot">
              <button className="primary" onClick={() => show('Score')}>
                Continue to score <ArrowRight />
              </button>
            </div>
          )}
        </aside>
      </div>
    </main>
  )
}
