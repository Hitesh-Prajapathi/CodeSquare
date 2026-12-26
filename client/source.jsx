import { useEffect, useState, useMemo } from 'react'
import { ChevronDown, ChevronRight, Folder, FolderOpen, FileCode2, FileText } from 'lucide-react'
import { Busy, CopyLink, External, SearchBox, useQuery } from './ui.jsx'
import { Prose } from './markdown.jsx'
import Prism from 'prismjs'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-jsx'
import 'prismjs/components/prism-tsx'
import 'prismjs/components/prism-json'
export function Branch(props) {
  const { items, prefix, selected, expand, pick, load } = props
  const [open, toggle] = useState({})
  const groups = new Map()
  for (const f of items) {
    const name = f.path.slice(prefix.length).split('/')[0]
    if (name) {
      const group = groups.get(name)
      if (group) group.push(f)
      else groups.set(name, [f])
    }
  }
  const folder = (n) => groups.get(n).some((f) => f.type === 'tree' || f.path !== prefix + n)
  return (
    <>
      {[...groups.keys()]
        .sort((a, b) => Number(folder(b)) - Number(folder(a)) || a.localeCompare(b))
        .map((name) => {
          const id = prefix + name,
            children = groups.get(name),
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
                ) : /\.(tsx?|jsx?)$/.test(name) ? (
                  <b className="file-kind">{name.split('.').pop()?.toUpperCase()}</b>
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
export function Source({ cache, root, path, link, sel, set, annotate, notes, onJump, editable }) {
  // Cache only in this immutable revision's workspace. Drop it on navigation or logout.
  const cached = cache.get(path)
  const req = useQuery(cached ? '' : root + '/file?path=' + encodeURIComponent(path))
  const query = { ...req, data: cached ?? req.data }
  useEffect(() => {
    if (req.data) {
      if (cache.size >= 12) cache.delete(cache.keys().next().value)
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
    const ext = path.split('.').pop(),
      lang = { ts: 'typescript', js: 'javascript', html: 'markup' }[ext] ?? ext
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
  // Map a DOM range through Prism's nested tokens to file-relative columns.
  function capture(e, clearOnCollapse = false) {
    if (e?.target?.closest?.('button')) return
    const selection = window.getSelection()
    if (!editable) return
    if (!selection?.rangeCount || selection.isCollapsed) {
      if (clearOnCollapse && sel) set(undefined)
      return
    }
    const r = selection.getRangeAt(0)
    const point = (node, offset) => {
      const el = (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest(
        '[data-code-line]',
      )
      if (!el) return
      const prefix = document.createRange()
      prefix.selectNodeContents(el)
      prefix.setEnd(node, offset)
      return { line: Number(el.getAttribute('data-code-line')), col: prefix.toString().length }
    }
    const a = point(r.startContainer, r.startOffset),
      b = point(r.endContainer, r.endOffset)
    if (!a || !b) return
    const range = {
      path,
      start: a.line,
      end: b.line,
      startColumn: a.col,
      endColumn: b.col,
      quote: r.toString().trim().slice(0, 200),
    }
    if (!range.quote) return
    const pos = r.getBoundingClientRect()
    selection.removeAllRanges()
    set(range)
    annotate(range, pos.left, pos.bottom)
  }
  useEffect(() => {
    if (!sel) return
    function onPointerDown(e) {
      const target = e.target
      if (!target) return
      if (
        target.closest('.code') ||
        target.closest('.composer') ||
        target.closest('.note') ||
        target.closest('[data-keep-selection]')
      )
        return
      set(undefined)
    }
    function onKeyDown(e) {
      if (e.key === 'Escape') set(undefined)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [sel])
  useEffect(() => {
    if (!sel || sel.startColumn == null || sel.endColumn == null || !raw || !('highlights' in CSS))
      return
    const r = new Range()
    function place(line, offset, start) {
      const el = document.querySelector('[data-code-line="' + line + '"]')
      if (!el) return false
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const len = node.textContent?.length ?? 0
        if (offset <= len) {
          if (start) r.setStart(node, offset)
          else r.setEnd(node, offset)
          return true
        }
        offset -= len
      }
      return false
    }
    if (place(sel.start, sel.startColumn, true) && place(sel.end, sel.endColumn, false))
      CSS.highlights.set('commented', new Highlight(r))
    return () => {
      CSS.highlights.delete('commented')
    }
  }, [sel, query.data, raw])
  const markers = new Map()
  notes.forEach((n, i) => {
    if (n.path === path && n.start) markers.set(n.start, [...(markers.get(n.start) ?? []), i])
  })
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
        <External href={link}>GitHub</External>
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
              <>
                <button
                  data-keep-selection
                  onClick={(e) => {
                    const box = e.currentTarget.getBoundingClientRect()
                    annotate(sel, box.left, box.bottom)
                  }}
                >
                  Note · {sel.start}–{sel.end}
                </button>
                <button className="text" onClick={() => set(undefined)}>
                  Clear
                </button>
              </>
            )}
          </div>
          <div
            className="code"
            onMouseUp={(e) => capture(e, true)}
            onKeyUp={(e) => {
              if (e.key === 'Shift') capture(e, false)
            }}
            onTouchEnd={() => setTimeout(() => capture(undefined, false), 50)}
          >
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
                <span className="gutter-badges">
                  {markers.get(i + 1)?.map((index) => (
                    <button
                      key={index}
                      aria-label={'Open comment ' + (index + 1)}
                      title={notes[index].text}
                      onClick={() => onJump(index)}
                    >
                      {index + 1}
                    </button>
                  ))}
                </span>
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
                  <span data-code-line={i + 1} dangerouslySetInnerHTML={{ __html: html }} />
                ) : (
                  <span data-code-line={i + 1}>{rows[i]}</span>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </>
  )
}
export function EvidenceView({ root, pick }) {
  const q = useQuery(root + '/evidence')
  if (!q.data) return <Busy {...q} />
  return (
    <>
      <small>{q.data.partial ? 'Partial scan. ' : ''}File evidence only. Code is never run.</small>
      {q.data.rows.map((r, i) => (
        <div key={i}>
          <b>{r.label}</b>
          {r.path && (
            <button className="text" onClick={() => pick(r.path)}>
              {r.path}
            </button>
          )}
        </div>
      ))}
    </>
  )
}
