import { useState } from 'react'
import { GitBranch, ChevronDown, Maximize2, LockKeyhole, Check } from 'lucide-react'
import { Busy, Dialog, External, SearchBox, useQuery, display } from './ui'
import type { Commit, BranchRef, Pin } from '../shared/contracts'
import './styles/graph.css'
type BrowserProps = {
  root: string
  pin: Pin
  selected?: BranchRef
  choose: (v?: BranchRef) => void
}
export function BranchPicker({ root, pin, selected, choose }: BrowserProps) {
  const [opened, set] = useState(false),
    [name, filter] = useState(''),
    [page, move] = useState(1)
  const q = useQuery<BranchRef[]>(opened ? root + '/branches?page=' + page : '')
  function click(ref?: BranchRef) {
    choose(ref)
    set(false)
    filter('')
  }
  return (
    <>
      <button className="branch-select row" aria-label="Switch branch" onClick={() => set(true)}>
        <GitBranch />
        <b>{selected?.name ?? pin.branch}</b>
        <span className="pin push">{(selected?.sha ?? pin.sha).slice(0, 7)}</span>
        <ChevronDown />
      </button>
      {opened && (
        <Dialog title="Switch branch" close={() => set(false)}>
          <div className="branch-menu">
            <button onClick={() => click()}>
              <LockKeyhole />
              <span>
                Submitted · {pin.branch}
                <small>{pin.sha.slice(0, 8)}</small>
              </span>
              {!selected && <Check className="push" />}
            </button>
            <p>Explore live branches in read-only mode. The submitted version stays pinned.</p>
            <SearchBox hint="Filter this page" value={name} onChange={filter} />
            {!q.data ? (
              <Busy {...q} />
            ) : (
              <>
                {q.data
                  .filter((b) => b.name.toLowerCase().includes(name.toLowerCase()))
                  .map((b) => (
                    <button
                      key={b.name}
                      onClick={() =>
                        click(b.sha === pin.sha && b.name === pin.branch ? undefined : b)
                      }
                    >
                      <GitBranch />
                      <span>
                        {b.name}
                        <small>{b.sha.slice(0, 8)}</small>
                      </span>
                      {selected?.name === b.name && <Check className="push" />}
                    </button>
                  ))}
                {!q.data.some((b) => b.name.toLowerCase().includes(name.toLowerCase())) && (
                  <small>No matching branches</small>
                )}
                {(page > 1 || q.data.length === 100) && (
                  <div className="row">
                    <button disabled={page === 1} onClick={() => move(page - 1)}>
                      Previous
                    </button>
                    {page}
                    <button disabled={q.data.length < 100} onClick={() => move(page + 1)}>
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </Dialog>
      )}
    </>
  )
}

const colors = ['#218bd6', '#f35522', '#20ab82', '#ab77db', '#c2753a', '#bc5382']
// Each pending SHA owns one lane. A merge introduces another lane until a common ancestor.
export function layout(commits: Commit[]) {
  let lanes: string[] = []
  return commits.map((c) => {
    const before = lanes.slice()
    if (!lanes.includes(c.sha)) lanes.push(c.sha)
    const lane = lanes.indexOf(c.sha)
    lanes.splice(lane, 1)
    c.parents.forEach((p, i) => {
      if (!lanes.includes(p)) lanes.splice(lane + i, 0, p)
    })
    const edges = before.flatMap((sha, i) =>
      sha === c.sha ? [] : [{ from: i, to: lanes.indexOf(sha), top: 0, color: colors[i % 6] }],
    )
    c.parents.forEach((p, i) =>
      edges.push({
        from: lane,
        to: lanes.indexOf(p),
        top: 40,
        color: colors[(i ? lanes.indexOf(p) : lane) % 6],
      }),
    )
    return {
      c,
      lane,
      edges,
      up: before.includes(c.sha),
      width: Math.max(lane + 1, lanes.length, before.length),
    }
  })
}
function Graph({ commits, refs, repo }: { commits: Commit[]; refs: BranchRef[]; repo: string }) {
  const rows = layout(commits),
    x = (n: number) => 11 + n * 15
  const width = x(Math.max(...rows.map((r) => r.width), 1))
  return (
    <div className="graph-list" style={{ '--graph': width + 'px' } as React.CSSProperties}>
      <div className="git-legend">
        <span>Branch</span>
        <span>Graph</span>
        <span>Commit message</span>
        <span>Author</span>
        <span>SHA</span>
      </div>
      {rows.map(({ c, lane, edges, up }) => {
        const fill = colors[lane % 6]
        return (
          <div className="git-row" key={c.sha}>
            <div className="git-side">
              {refs
                .filter((r) => r.sha === c.sha)
                .map((b) => (
                  <span key={b.name} title={b.name}>
                    <GitBranch />
                    {b.name}
                  </span>
                ))}
            </div>
            <svg
              aria-hidden="true"
              width={width}
              height="80"
              style={{ width, height: 80, flexShrink: 0 }}
              fill="none"
              strokeWidth="2.6"
            >
              {edges.map(({ from, to, color, top }, i) => (
                <path
                  key={i}
                  stroke={color}
                  d={
                    'M' +
                    x(from) +
                    ' ' +
                    top +
                    ' V40 C' +
                    x(from) +
                    ' 66 ' +
                    x(to) +
                    ' 54 ' +
                    x(to) +
                    ' 81'
                  }
                />
              ))}
              {up && <path stroke={fill} d={'M' + x(lane) + ' 0 V40'} />}
              <circle
                r={c.parents.length > 1 ? 7 : 5}
                cx={x(lane)}
                cy="40"
                fill="var(--surface)"
                stroke={fill}
              />
              {c.parents.length > 1 && <circle r="3" cx={x(lane)} cy="40" fill={fill} />}
            </svg>
            <div className="git-message">
              <div className="git-refs">
                {refs
                  .filter((r) => r.sha === c.sha)
                  .map((b) => (
                    <span key={b.name} title={b.name}>
                      <GitBranch />
                      {b.name}
                    </span>
                  ))}
              </div>
              <strong title={c.message}>{c.message}</strong>
              <div className="row">
                <small title={display(c.date)}>
                  {c.author} · {new Date(c.date).toLocaleDateString()}
                </small>
                {repo ? (
                  <External href={repo + '/commit/' + c.sha}>{c.sha.slice(0, 7)}</External>
                ) : (
                  <code>{c.sha.slice(0, 7)}</code>
                )}
              </div>
            </div>
            <div className="git-author">
              <b>{c.author}</b>
              <small>{new Date(c.date).toLocaleDateString()}</small>
            </div>
            <div className="git-sha">
              {repo ? (
                <External href={repo + '/commit/' + c.sha}>{c.sha.slice(0, 7)}</External>
              ) : (
                <code>{c.sha.slice(0, 7)}</code>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
export function HistoryView({
  root,
  base,
  repo,
  pin,
  selected,
}: {
  root: string
  base: string
  repo: string
  pin: Pin
  selected?: BranchRef
}) {
  const [page, move] = useState(1),
    [old, keep] = useState<Commit[]>([]),
    [expanded, set] = useState(false)
  const q = useQuery<Commit[]>(root + '/commits?page=' + page)
  const branches = useQuery<BranchRef[]>(base + '/branches?page=' + (selected?.page ?? 1))
  const commits = [...old, ...(q.data ?? [])]
  const refs = [{ name: 'Submitted', sha: pin.sha, page: 0 }, ...(branches.data ?? [])]
  const body = (
    <>
      <p className="row">
        <GitBranch />
        {selected?.name ?? pin.branch} · {(selected?.sha ?? pin.sha).slice(0, 7)}
      </p>
      <Graph commits={commits} refs={refs} repo={repo} />
      {!q.data ? (
        <Busy {...q} />
      ) : (
        q.data.length === 20 && (
          <button
            onClick={() => {
              keep(commits)
              move(page + 1)
            }}
          >
            Load older commits
          </button>
        )
      )}
      {branches.error && <small>Branch labels unavailable</small>}
    </>
  )
  return (
    <>
      <button onClick={() => set(true)}>
        <Maximize2 />
        Expand graph
      </button>
      {body}
      {expanded && (
        <Dialog title="Commit graph" close={() => set(false)}>
          {body}
        </Dialog>
      )}
    </>
  )
}
