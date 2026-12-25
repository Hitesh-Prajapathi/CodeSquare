import { useEffect, useState, useMemo } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  FileCode2,
  FileText,
  GitCommitHorizontal,
} from 'lucide-react'
import { Busy, CopyLink, External, SearchBox, display, useQuery } from './ui'
import type { TreeFile, Commit, Evidence } from '../shared/contracts'
export type Selection = { path: string; start: number; end: number }
import { Prose } from './markdown'
import Prism from 'prismjs'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-jsx'
import 'prismjs/components/prism-tsx'
import 'prismjs/components/prism-json'
type BranchProps = {
  items: TreeFile[]
  prefix: string
  selected: string
  pick: (s: string) => void
  expand: boolean
  load: (dir: string) => void
}
export function Branch(props: BranchProps) {
  const { items, prefix, selected, expand, pick, load } = props
  const [open, toggle] = useState<Record<string, boolean>>({})
  const groups = new Map<string, TreeFile[]>()
  for (const f of items) {
    const name = f.path.slice(prefix.length).split('/')[0]
    if (name) {
      const group = groups.get(name)
      if (group) group.push(f)
      else groups.set(name, [f])
    }
  }
  const folder = (n: string) =>
    groups.get(n)!.some((f) => f.type === 'tree' || f.path !== prefix + n)
  return (
    <>
      {[...groups.keys()]
        .sort((a, b) => Number(folder(b)) - Number(folder(a)) || a.localeCompare(b))
        .map((name) => {
          const id = prefix + name,
            children = groups.get(name)!,
            dir = folder(name),
            visible = expand || (open[name] ?? selected.startsWith(id + '/'))
          return (
            <div key={id}>
              <button
                className={id === selected ? 'selected' : ''}
                aria-expanded={dir ? visible : undefined}
                title={id}
                onClick={() => {
                  if (!dir) return pick(id)
                  if (!visible) load(id)
                  toggle({ ...open, [name]: !visible })
                }}
              >
                {dir ? (
                  visible ? (
                    <>
                      <ChevronDown />
                      <FolderOpen />
                    </>
                  ) : (
                    <>
                      <ChevronRight />
                      <Folder />
                    </>
                  )
                ) : name.endsWith('.md') ? (
                  <FileText />
                ) : (
                  <FileCode2 />
                )}
                <span>{name}</span>
                {!dir && children[0].reason && <small>Skipped</small>}
              </button>
              {dir && visible && (
                <div className="nested">
                  <Branch {...props} items={children} prefix={id + '/'} />
                </div>
              )}
            </div>
          )
        })}
    </>
  )
}
export function Source({
  cache,
  root,
  path,
  link,
  sel,
  set,
  annotate,
  editable,
}: {
  cache: Map<string, { text?: string; reason?: string }>
  root: string
  path: string
  link: string
  sel?: Selection
  set: (s: Selection) => void
  annotate: () => void
  editable: boolean
}) {
  // Cache only in this immutable revision's workspace. Drop it on navigation or logout.
  const cached = cache.get(path)
  const req = useQuery<{ text?: string; reason?: string }>(
    cached ? '' : root + '/file?path=' + encodeURIComponent(path),
  )
  const query = { ...req, data: cached ?? req.data }
  useEffect(() => {
    if (req.data) {
      if (cache.size >= 12) cache.delete(cache.keys().next().value!)
      cache.set(path, req.data)
    }
  }, [cache, path, req.data])
  const [raw, change] = useState(!!sel),
    [search, find] = useState('')
  const md = /\.md$/i.test(path)
  useEffect(() => {
    if (sel) {
      change(true)
      setTimeout(
        () => document.getElementById('L' + sel.start)?.scrollIntoView({ block: 'center' }),
        50,
      )
    }
  }, [sel, query.data])
  const text = query.data?.text ?? ''
  const lines = useMemo(() => {
    const ext = path.split('.').pop()!,
      lang =
        ({ ts: 'typescript', js: 'javascript', html: 'markup' } as Record<string, string>)[ext] ??
        ext
    const grammar =
      Object.hasOwn(Prism.languages, lang) && typeof Prism.languages[lang] === 'object'
        ? Prism.languages[lang]
        : null
    return text
      .split('\n')
      .map((l) =>
        l.length < 2000 && text.length < 120000 && grammar
          ? Prism.highlight(l, grammar, lang)
          : null,
      )
  }, [text])
  const rows = text.split('\n')
  return (
    <>
      <div className="crumbbar row">
        <span>{path}</span>
        {md && (
          <button className="text" onClick={() => change(!raw)}>
            {raw ? 'Preview' : 'Source'}
          </button>
        )}
        <External href={link}>Open on GitHub</External>
      </div>
      {!query.data ? (
        <Busy {...query} />
      ) : query.data.reason ? (
        <div className="empty">
          <h3>{query.data.reason}</h3>
          <External href={link}>Open on GitHub</External>
        </div>
      ) : md && !raw ? (
        <div className="reading">
          <Prose text={text} />
        </div>
      ) : (
        <>
          <div className="row tools">
            <SearchBox hint="Find in file" value={search} onChange={find} />
            <CopyLink url={text} text="Copy code" small />
            {editable && sel && (
              <button onClick={annotate}>
                Note · {sel.start}–{sel.end}
              </button>
            )}
          </div>
          <div className="code">
            {lines.map((html, i) => (
              <div
                key={i}
                id={'L' + (i + 1)}
                className={
                  sel && i + 1 >= sel.start && i + 1 <= sel.end
                    ? 'marked'
                    : search && rows[i].toLowerCase().includes(search.toLowerCase())
                      ? 'hit'
                      : ''
                }
              >
                <button
                  title="Select line · Shift to extend"
                  onClick={(e) => {
                    const anchor = e.shiftKey && sel ? sel.start : i + 1
                    set({ path, start: Math.min(anchor, i + 1), end: Math.max(anchor, i + 1) })
                  }}
                >
                  {i + 1}
                </button>
                {html !== null ? (
                  <span dangerouslySetInnerHTML={{ __html: html }} />
                ) : (
                  <span>{rows[i]}</span>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </>
  )
}
export function EvidenceView({ root, pick }: { root: string; pick: (s: string) => void }) {
  const q = useQuery<{ partial: boolean; rows: Evidence[] }>(root + '/evidence')
  if (!q.data) return <Busy {...q} />
  return (
    <>
      <small>{q.data.partial ? 'Partial scan. ' : ''}File evidence only. Code is never run.</small>
      {q.data.rows.map((r, i) => (
        <div key={i}>
          <b>{r.label}</b>
          {r.path && (
            <button className="text" onClick={() => pick(r.path!)}>
              {r.path}
            </button>
          )}
        </div>
      ))}
    </>
  )
}
export function HistoryView({ root, repo }: { root: string; repo: string }) {
  const [page, move] = useState(1)
  const q = useQuery<Commit[]>(root + '/commits?page=' + page)
  if (!q.data) return <Busy {...q} />
  return (
    <>
      {q.data.map((c) => (
        <div key={c.sha}>
          <b className="row">
            <GitCommitHorizontal />
            {c.message}
          </b>
          <small>
            {c.author} · {display(c.date)}
          </small>
          <External href={repo && repo + '/commit/' + c.sha}>{c.sha.slice(0, 8)}</External>
        </div>
      ))}
      <div className="row">
        <button disabled={page <= 1} onClick={() => move(page - 1)}>
          Previous
        </button>
        <button disabled={q.data.length < 20} onClick={() => move(page + 1)}>
          Next
        </button>
      </div>
    </>
  )
}
