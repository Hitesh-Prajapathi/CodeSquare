import { Compare } from './revisions.jsx'
import { Ring } from './visual.jsx'
import { useState, useEffect, useMemo } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Globe,
  FolderGit2,
  RotateCcw,
  ArrowRight,
  LockKeyhole,
  GitCommitHorizontal,
  MessageSquare,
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
  useUnsavedDraft,
  useQuery,
  Badge,
  CopyLink,
  Alert,
  SearchBox,
  display,
  External,
} from './ui.jsx'
import './styles/reader.css'
import { BranchPicker, HistoryView } from './gitGraph.jsx'
import { Assistant } from './assistant.jsx'
import { Composer } from './composer.jsx'
import { Branch, Source, EvidenceView } from './source.jsx'
import { titles } from '../shared/contracts.js'
export function Reader() {
  const { id, n } = useParams(),
    loc = useLocation()
  const history = useQuery('/submissions/' + id + '/revisions')
  const rev = history.data?.history.find((r) => r.no === Number(n))
  const root = rev ? '/revisions/' + rev._id : ''
  const detail = useQuery(root),
    grade = useQuery(root && root + '/review')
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
function Workspace({ data, from, item, initial, root }) {
  const go = useNavigate(),
    loc = useLocation()
  const [ref, branch] = useState()
  const viewRoot = ref ? root + '/explore/' + ref.page + '/' + ref.sha : root
  const a = data.assignment,
    p = item.repo && ref ? { ...item.repo, branch: ref.name, sha: ref.sha } : item.repo,
    current = data.current === item.no
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('review-path', {
        detail: {
          task: a.title,
          id: a.id,
          title: item.fields.title || item.fields.name || 'Review',
        },
      }),
    )
  }, [a, item])
  const [tab, show] = useState('Details'),
    [mobile, mob] = useState(p ? 'Code' : 'Review'),
    [left, toggleLeft] = useState(true),
    [right, toggleRight] = useState(true)
  const [path, open] = useState(''),
    [tabs, setTabs] = useState([]),
    [selection, select] = useState(),
    [search, find] = useState(''),
    [excluded, exclude] = useState(false)
  const [grade, edit] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [status, report] = useState('')
  const [note, write] = useState(''),
    [kind, classify] = useState('General')
  const [widths, resize] = useState({ left: 18, right: 26.67 })
  const [extra, extend] = useState([])
  const tree = useQuery(p ? viewRoot + '/tree' : '')
  const files = useMemo(
    () => [...(tree.data?.files ?? []), ...extra].sort((a, b) => a.path.localeCompare(b.path)),
    [tree.data, extra],
  )
  const skipped = files.filter((f) => f.reason)
  const [dirty, mark] = useState(false)
  const [composer, compose] = useState()
  function choose(dest) {
    if (dest?.sha === ref?.sha && dest?.name === ref?.name) return
    branch(dest)
    open('')
    setTabs([])
    extend([])
    find('')
    select(undefined)
    exclude(false)
    filesCache.clear()
    if (dest && ['Score', 'Details'].includes(tab)) show('Commits')
    if (!dest) show('Details')
  }
  const [filesCache] = useState(() => new Map())
  useUnsavedDraft(dirty || !!note.trim())
  function pick(f, sel) {
    open(f)
    select(sel)
    mob('Code')
    if (f) setTabs((t) => (t.includes(f) ? t : [...t, f]))
  }
  function jump(i) {
    const n = grade.notes[i]
    if (n.path && n.start && n.end) {
      if (ref) choose()
      find('')
      exclude(false)
      pick(n.path, { ...n })
    }
    show('Notes')
    toggleRight(true)
    requestAnimationFrame(() =>
      document.getElementById('note-' + i)?.scrollIntoView({ block: 'nearest' }),
    )
  }
  useEffect(() => {
    const first = tree.data?.files.find((f) => /^readme(\.md)?$/i.test(f.path))
    if (first && !path) pick(first.path)
  }, [tree.data])
  const canNote = current && grade.state !== 'Reviewed'
  const editable = !ref && canNote
  function change(changes) {
    edit({ ...grade, ...changes })
    mark(true)
    report('')
    fail('')
  }
  async function save(action = '', snapshot = grade) {
    setBusy(true)
    fail('')
    report('')
    try {
      const { notes, scores, version, feedback } = snapshot
      const g = await api(root + '/review' + action, action ? 'POST' : 'PUT', {
        notes,
        scores,
        expectedVersion: version,
        feedback,
      })
      edit(g)
      window.dispatchEvent(new Event('reviews-changed'))
      mark(false)
      report(
        action === '/complete'
          ? 'Review completed'
          : action === '/reopen'
            ? 'Review reopened'
            : 'Draft saved',
      )
    } catch (e) {
      fail(e.message)
    } finally {
      setBusy(false)
    }
  }
  const total = Object.values(grade.scores).reduce((x, y) => x + y, 0),
    assessed = a.rubric.filter((c) => grade.scores[c.id] != null).reduce((n, c) => n + c.max, 0)
  const repo = p && p.repoId !== -1 ? 'https://github.com/' + p.owner + '/' + p.repo : ''
  const gitPath = (f) =>
    repo && p ? repo + '/blob/' + p.sha + '/' + f.split('/').map(encodeURIComponent).join('/') : ''
  const back = from || '/assignments/' + a.id + '/submissions'
  const [navigating, move] = useState(false)
  const previous = data.history.find((r) => r.no === item.no - 1)
  const canLeave = () => !(dirty || note.trim()) || confirm('Discard unsaved review changes?')
  function version(n) {
    if (canLeave()) go('/review/' + item.submissionId + '/r/' + n, { state: loc.state })
  }
  async function advance() {
    if (!canLeave()) return
    move(true)
    try {
      const { next } = await api('/review-queue/next/' + item.submissionId)
      if (next)
        go('/review/' + next.id + '/r/' + next.currentNo, { state: { from: '/review-queue' } })
      else go('/review-queue')
    } catch (e) {
      fail(e.message)
    } finally {
      move(false)
    }
  }
  const badScore = a.rubric.some((c) => {
    const n = grade.scores[c.id]
    return n != null && (!Number.isInteger(n) || n < 0 || n > c.max)
  })
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => report(''), 2400)
    return () => clearTimeout(timer)
  }, [status])
  return (
    <main className="reviewpage">
      <div className="reviewtop row">
        <Link
          className="iconbtn button"
          to={back}
          state={{ home: loc.state?.home }}
          aria-label="Back to submissions"
          onClick={(e) => {
            if (!canLeave()) e.preventDefault()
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
            {item.fields.title || 'Untitled project'} · {item.fields.email || a.title}
          </small>
        </div>
        <Badge text={dirty && grade.state === 'Unreviewed' ? 'In review' : grade.state} />
        <div className="row push wrap">
          <select
            aria-label="Revision"
            value={item.no}
            onChange={(e) => version(Number(e.target.value))}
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
          {(editable || (ref && dirty && canNote)) && (
            <button disabled={busy || badScore} onClick={() => save()}>
              <Save />
              Save draft
            </button>
          )}
          {current && !ref && !editable && (
            <button disabled={busy} onClick={() => save('/reopen')}>
              <RotateCcw />
              Reopen
            </button>
          )}
          <button className="primary advance" disabled={busy || navigating} onClick={advance}>
            Next review <ArrowRight />
          </button>
        </div>
      </div>
      {ref && (
        <div className="branch-strip">
          Exploring {ref.name} · Read only
          <button onClick={() => choose()}>Return to submitted code</button>
        </div>
      )}
      {!current && <div className="notice">Historical submission · Read only</div>}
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
        style={{
          '--tree-width': widths.left + '%',
          '--review-width': widths.right + '%',
        }}
        className={'workspace ' + (!left ? 'noLeft ' : '') + (!right ? 'noRight ' : '')}
      >
        {['left', 'right'].map(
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
            Files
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
              <BranchPicker root={root} pin={item.repo} selected={ref} choose={choose} />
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
                        i = list.indexOf(e.target)
                      const next = {
                        ArrowDown: i + 1,
                        ArrowUp: i - 1,
                        Home: 0,
                        End: list.length - 1,
                      }[e.key]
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
                              viewRoot + '/tree?path=' + encodeURIComponent(dir),
                            )
                            extend((prev) => [...prev, ...files])
                          } catch (e) {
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
                            <span className="push">
                              {f.size > 524288 ? Math.ceil(f.size / 1024) + ' KB' : f.reason}
                            </span>
                            {repo && (
                              <External href={gitPath(f.path)}>
                                <span className="sr-only">View {f.path}</span>
                              </External>
                            )}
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
              key={viewRoot + path}
              path={path}
              root={viewRoot}
              link={gitPath(path)}
              sel={selection}
              set={select}
              notes={ref ? [] : grade.notes}
              onJump={jump}
              annotate={(range, x, y) => compose({ range, x, y })}
              editable={editable && !busy && grade.notes.length < 100}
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
              <span className="push">
                {selection
                  ? 'Lines ' + selection.start + '–' + selection.end
                  : path.split('/').pop()}
              </span>
            </div>
          )}
        </section>
        <aside className={'inspector ' + (mobile === 'Review' ? 'shown' : '')}>
          <div className="row subheading">
            Review
            <button
              className="push iconbtn"
              title="Collapse panel"
              onClick={() => toggleRight(false)}
            >
              <PanelRightClose />
            </button>
          </div>
          <div className="insTabs">
            {(ref
              ? ['Evidence', 'Commits', 'Notes']
              : ['Details', ...(p ? ['Evidence', 'Commits'] : []), 'Notes', 'Score']
            ).map((t) => (
              <button
                className={tab === t ? 'active' : ''}
                key={t}
                aria-pressed={tab === t}
                onClick={() => show(t)}
              >
                {t}
                {t === 'Notes' && !!grade.notes.length ? ' (' + grade.notes.length + ')' : ''}
              </button>
            ))}
          </div>
          <div key={tab} className={'inspect stack ' + tab.toLowerCase()}>
            {tab === 'Details' && (
              <>
                <div className="project-heading">
                  <div className="caption">Submitted project</div>
                  <h2>{item.fields.title || 'Submission'}</h2>
                  <div className="row wrap">
                    <External href={item.fields.site}>
                      <Globe />
                      Live site
                    </External>
                    <External href={repo && p ? repo + '/tree/' + p.sha : undefined}>
                      <FolderGit2 />
                      Repository
                    </External>
                    <External href={item.fields.demo}>Demo video</External>
                  </div>
                </div>
                <div className="stack facts">
                  <div>
                    Submitted <strong>{display(item.acceptedAt, a.zone)}</strong>
                  </div>
                  {p && (
                    <>
                      <div>
                        Branch <code>{p.branch}</code>
                      </div>
                      <div>
                        Commit <code>{p.sha.slice(0, 7)}</code>
                      </div>
                    </>
                  )}
                </div>
                {item.documents.length > 0 && (
                  <div className="stack compact">
                    <b>Supporting document{item.documents.length === 1 ? '' : 's'}</b>
                    {item.documents.map((d, i) =>
                      d.url ? (
                        <External key={i} href={d.url}>
                          {d.title}
                        </External>
                      ) : (
                        <a
                          key={i}
                          href={base + root + '/assets/' + d.assetId}
                          className="doc-download row"
                          title={d.filename}
                        >
                          <File />
                          {d.title}
                          <Download className="push" />
                        </a>
                      ),
                    )}
                  </div>
                )}
                {previous && (
                  <Compare previousId={previous._id} assignment={a} item={item} open={version} />
                )}
                {Object.entries(item.fields)
                  .filter(
                    ([key]) =>
                      !['title', 'name', 'email', 'repository', 'site', 'demo'].includes(key),
                  )
                  .map(([key, v]) => (
                    <div key={key}>
                      <small>{titles[key]}</small>
                      {key === 'profile' ? <External href={v}>{v}</External> : <p>{v}</p>}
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
            {tab === 'Evidence' && <EvidenceView key={viewRoot} root={viewRoot} pick={pick} />}
            {tab === 'Commits' && (
              <HistoryView
                key={viewRoot}
                root={viewRoot}
                base={root}
                repo={repo}
                pin={item.repo}
                selected={ref}
              />
            )}
            {tab === 'Notes' && (
              <>
                <div className="row">
                  <h2>
                    Line notes <span className="count">{grade.notes.length}</span>
                  </h2>
                  {canNote && (
                    <button
                      className="push"
                      disabled={busy || grade.notes.length >= 100}
                      onClick={() => compose({ x: innerWidth - 380, y: 240 })}
                    >
                      <Plus /> New note
                    </button>
                  )}
                </div>
                {ref && (
                  <small>
                    General notes on {ref.name}. Line comments are available on the submitted
                    version.
                  </small>
                )}
                {!ref && !grade.notes.length && (
                  <p>Select text or line numbers in a file to comment, or add a general note.</p>
                )}
                {grade.notes.map((n, i) => (
                  <div
                    className="note"
                    key={i}
                    id={'note-' + i}
                    onClick={(e) => {
                      if (!e.target.closest('button')) jump(i)
                    }}
                  >
                    <span className={'tag ' + n.kind.toLowerCase()}>
                      <MessageSquare />
                      {i + 1} · {n.kind}
                    </span>
                    {n.path && (
                      <button className="text" onClick={() => jump(i)}>
                        {n.path} · {n.start}–{n.end}
                      </button>
                    )}
                    {n.branch && <small>About {n.branch}</small>}
                    {n.quote && <blockquote>{n.quote}</blockquote>}
                    <p>{n.text}</p>
                    {canNote && (
                      <div className="row wrap">
                        <button
                          className="text"
                          disabled={busy}
                          onClick={() => {
                            write(n.text)
                            classify(n.kind)
                            compose({
                              x: innerWidth - 380,
                              y: 240,
                              editIndex: i,
                              range:
                                n.path && n.start && n.end
                                  ? {
                                      path: n.path,
                                      start: n.start,
                                      end: n.end,
                                      startColumn: n.startColumn,
                                      endColumn: n.endColumn,
                                      quote: n.quote,
                                    }
                                  : undefined,
                            })
                          }}
                        >
                          Edit
                        </button>
                        <button
                          className="text warn"
                          disabled={busy}
                          onClick={() => {
                            const updated = {
                              ...grade,
                              notes: grade.notes.filter((_, j) => i !== j),
                            }
                            change(updated)
                            if (!badScore) void save('', updated)
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
            {tab === 'Notes' && (
              <small className="row">
                <LockKeyhole />
                Notes are private to the reviewer.
              </small>
            )}
            {tab === 'Score' && (
              <>
                <div className="score-summary row">
                  <Ring size={47} value={total} max={100} />
                  <div>
                    <div className="caption">Total score</div>
                    <h2>
                      {total} <small>/ 100</small>
                    </h2>
                  </div>
                  {grade.state === 'Reviewed' ? (
                    <Badge text="Reviewed" />
                  ) : (
                    <small className="push">
                      {Object.keys(grade.scores).length} of {a.rubric.length} scored
                    </small>
                  )}
                </div>
                {badScore && (
                  <small className="warn">Use whole points within each criterion’s maximum.</small>
                )}
                {a.rubric.map((c) => (
                  <label className="row score" key={c.id}>
                    {c.label}
                    <input
                      type="number"
                      className="push"
                      min="0"
                      max={c.max}
                      disabled={!editable || busy}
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
                  Reviewer feedback
                  <textarea
                    rows={4}
                    maxLength={5000}
                    disabled={!editable || busy}
                    value={grade.feedback}
                    onChange={(e) => change({ feedback: e.target.value })}
                  />
                </label>
              </>
            )}
            {dirty && <small>Unsaved changes · Save draft to keep them.</small>}
          </div>
          {tab === 'Details' && (
            <div className="inspector-foot">
              <button className="primary" onClick={() => show(editable ? 'Notes' : 'Score')}>
                {editable
                  ? grade.state === 'In review'
                    ? 'Continue review'
                    : 'Start review'
                  : 'View score'}{' '}
                <ArrowRight />
              </button>
            </div>
          )}
          {tab === 'Score' && current && !ref && (
            <div className="inspector-foot">
              {editable ? (
                <button
                  className="primary finish"
                  disabled={busy || assessed !== 100 || badScore}
                  onClick={() => {
                    if (confirm('Complete review with ' + total + '/100?')) save('/complete')
                  }}
                >
                  Mark reviewed
                  <Check />
                </button>
              ) : (
                <button className="primary" onClick={advance}>
                  Next review <ArrowRight />
                </button>
              )}
            </div>
          )}
          {tab === 'Notes' && !ref && (
            <div className="inspector-foot">
              <button className="primary" onClick={() => show('Score')}>
                Continue to score <ArrowRight />
              </button>
            </div>
          )}
        </aside>
      </div>
      {item.repo && (
        <div hidden={!!ref}>
          <Assistant
            key={item.id}
            revision={item.id}
            sha={item.repo.sha}
            visit={(path) => {
              find('')
              exclude(false)
              pick(path)
            }}
          />
        </div>
      )}
      {composer && (
        <Composer
          {...composer}
          editing={composer.editIndex !== undefined}
          note={note}
          write={write}
          kind={kind}
          classify={classify}
          close={() => {
            compose(undefined)
            write('')
          }}
          post={() => {
            const updated =
              composer.editIndex !== undefined
                ? {
                    ...grade,
                    notes: grade.notes.map((existing, idx) =>
                      idx === composer.editIndex
                        ? { ...existing, kind, text: note.trim() }
                        : existing,
                    ),
                  }
                : {
                    ...grade,
                    notes: [
                      ...grade.notes,
                      {
                        kind,
                        text: note.trim(),
                        ...(ref ? { branch: ref.name } : {}),
                        ...composer.range,
                      },
                    ],
                  }
            change(updated)
            compose(undefined)
            write('')
            show('Notes')
            toggleRight(true)
            if (!badScore) void save('', updated)
          }}
        />
      )}
    </main>
  )
}
