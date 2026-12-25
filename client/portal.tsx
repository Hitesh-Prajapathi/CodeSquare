import { useState, useEffect, useRef, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import {
  Plus,
  LockKeyhole,
  KeyRound,
  Download,
  ShieldCheck,
  RefreshCw,
  Trash2,
  CheckCircle2,
  FileText,
  Clock,
  ArrowRight,
  GitBranch,
  Upload,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { Alert, Busy, Top, CopyLink, api, info, External, display, base, Failure } from './ui'
import { cover, Illustration } from './visual'
import './styles/portal.css'
import { Prose } from './markdown'
import {
  keys,
  titles,
  validateValues,
  type FileItem,
  type PublicConfig,
  type Revision,
  type Pin,
  type Submission,
} from '../shared/contracts'
type Details = { config: PublicConfig; entry?: Revision }
type Attachment = FileItem & { file?: File }
const random = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
export function Portal() {
  const { slug, id } = useParams()
  const [key] = useState(() => (id ? location.hash.slice(1) : random()))
  const [data, set] = useState<Details>(),
    [message, error] = useState(''),
    [nonce, retry] = useState(0)
  useEffect(() => {
    if (id) history.replaceState(null, '', location.pathname)
    let valid = true,
      timer: number
    async function read(initial = false) {
      try {
        if (id && !key) throw new Failure(404, 'Reopen your complete private edit link.')
        const d: Details = id
          ? await api('/entries/' + id, 'GET', undefined, { 'X-Edit-Key': key })
          : { config: await api('/public/' + slug) }
        if (!valid) return
        error('')
        set((prev) => (initial || !prev ? d : { ...prev, config: d.config }))
        if (d.config.collects) {
          const left = Date.parse(d.config.deadlineAt!) - Date.parse(d.config.serverNow)
          window.clearTimeout(timer)
          timer = window.setTimeout(() => read(), Math.max(50, Math.min(left, 30000)))
        }
      } catch (e: any) {
        if (valid) {
          // Background revalidation must not destroy an unfinished form on a transient failure.
          if (!initial && (!e.status || e.status >= 500 || e.status === 429)) {
            clearTimeout(timer)
            timer = window.setTimeout(() => read(), 15000)
            return
          }
          set(undefined)
          error(e.message)
        }
      }
    }
    read(true)
    const focus = () => read()
    window.addEventListener('focus', focus)
    return () => {
      valid = false
      clearTimeout(timer)
      window.removeEventListener('focus', focus)
    }
  }, [nonce])
  return (
    <>
      <Top />
      <main className="public">
        {message ? (
          <section className="panel empty">
            <Clock />
            <h2>{message}</h2>
            <button
              onClick={() => {
                error('')
                retry((n) => n + 1)
              }}
            >
              Refresh
            </button>
          </section>
        ) : data ? (
          <CandidateForm
            {...data}
            editKey={key}
            expired={(msg) => {
              set(undefined)
              error(msg)
            }}
          />
        ) : (
          <Busy />
        )}
      </main>
    </>
  )
}
export function CandidateForm({
  config: a,
  entry,
  editKey = '',
  preview = false,
  expired,
}: Details & { preview?: boolean; editKey?: string; expired?: (e: string) => void }) {
  const [fields, setFields] = useState<Submission['fields']>(entry?.fields ?? {}),
    [answers, answer] = useState<Record<string, string>>(entry?.answers ?? {}),
    [docs, setDocs] = useState<Attachment[]>(entry?.documents ?? [])
  const [pin, store] = useState<Pin>(),
    [refresh, update] = useState(false),
    [pending, busy] = useState(false),
    [checking, wait] = useState(false),
    [repoError, report] = useState('')
  const [msg, error] = useState(''),
    [errors, invalid] = useState<Record<string, string>>({}),
    [receipt, saved] = useState<Revision>()
  const sequence = useRef(0),
    requestId = useRef(crypto.randomUUID())
  const [remaining, clock] = useState(0)
  useEffect(() => {
    if (!a.deadlineAt) return
    const end = Date.now() + Date.parse(a.deadlineAt) - Date.parse(a.serverNow)
    const tick = () => clock(Math.max(0, Math.ceil((end - Date.now()) / 60000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [a.serverNow, a.deadlineAt])
  const same = !!entry?.repo && fields.repository?.trim() === entry.fields.repository
  async function verify() {
    if (!fields.repository || preview) return
    const current = ++sequence.current
    report('')
    wait(true)
    error('')
    store(undefined)
    try {
      const v = await api('/public/' + a.slug + '/repository', 'POST', {
        url: fields.repository.trim(),
      })
      if (current === sequence.current) {
        store(v)
        return v as Pin
      }
    } catch (e: any) {
      if (current === sequence.current) report(e.message)
    } finally {
      if (current === sequence.current) wait(false)
    }
  }
  async function download(d: Attachment) {
    const r = await fetch(base + '/entries/' + entry?.submissionId + '/assets/' + d.assetId, {
      headers: { 'X-Edit-Key': editKey },
    })
    if (!r.ok) {
      error('Download unavailable.')
      return
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(await r.blob())
    link.download = d.filename!
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (pending || preview || checking) return
    const body = new FormData()
    const documents = docs.map(({ title, url, file, assetId }, i) => {
      if (file) {
        body.append('file' + i, file)
        return { title, part: 'file' + i }
      }
      return { title, ...(assetId ? { assetId } : { url }) }
    })
    const clean = (v: Record<string, string>) =>
      Object.fromEntries(
        Object.entries(v)
          .map(([k, s]) => [k, s.trim()])
          .filter((x) => x[1]),
      )
    const values = {
      fields: clean(fields as Record<string, string>),
      answers: clean(answers),
      documents,
    }
    const errs = validateValues(a, values)
    invalid(errs)
    if (Object.keys(errs).length) {
      error('Check the highlighted fields.')
      return
    }
    if (
      entry?.repo &&
      !values.fields.repository &&
      !confirm('Remove the submitted repository from this revision?')
    )
      return
    const policy = !values.fields.repository
      ? 'remove'
      : same
        ? refresh
          ? 'refresh'
          : 'keep'
        : 'resolve'
    let checked = pin
    if ((policy === 'resolve' || policy === 'refresh') && !checked) {
      busy(true)
      checked = await verify()
      if (!checked) {
        busy(false)
        return
      }
    }
    body.append(
      'manifest',
      JSON.stringify({
        ...values,
        expectedNo: entry?.no,
        pinPolicy: policy,
        expectedSha: policy === 'refresh' || policy === 'resolve' ? checked?.sha : undefined,
      }),
    )
    busy(true)
    error('')
    try {
      const response = await api(
        entry ? '/entries/' + entry.submissionId : '/public/' + a.slug + '/submissions',
        entry ? 'PUT' : 'POST',
        body,
        { 'X-Edit-Key': editKey, 'Idempotency-Key': requestId.current },
      )
      saved(response)
      window.scrollTo(0, 0)
    } catch (e: any) {
      if (e.status === 409 && e.message.includes('branch moved')) {
        store(undefined)
        report(e.message)
      }
      if (e.status === 410) expired?.(e.message)
      error(e.message)
      invalid(e.fields ?? {})
    } finally {
      busy(false)
    }
  }
  function editDoc(i: number, item: Attachment) {
    setDocs(docs.map((d, j) => (i === j ? item : d)))
  }
  function reorder(i: number, to: number) {
    const list = [...docs]
    ;[list[i], list[to]] = [list[to], list[i]]
    setDocs(list)
  }
  if (receipt) {
    const url = location.origin + '/edit/' + receipt.submissionId + '#' + editKey
    return (
      <section className="panel stack receipt">
        <CheckCircle2 />
        <h1>{entry ? 'Changes saved' : 'Project submitted'}</h1>
        <p>
          {a.title} · Revision {receipt.no}
        </p>
        <div className="notice stack">
          <b>Receipt {receipt.submissionId.slice(0, 8)}</b>
          <small>{display(receipt.acceptedAt, a.zone)}</small>
          {receipt.repo && <code>Commit {receipt.repo.sha.slice(0, 9)}</code>}
        </div>
        <h2 className="row">
          <KeyRound /> Save your private edit link
        </h2>
        <p>
          Anyone with this link can access your submission until {display(a.deadlineAt, a.zone)}.
          Save it now. There is no email recovery.
        </p>
        <input
          type="password"
          readOnly
          autoComplete="off"
          aria-label="Private edit link"
          value={url}
        />
        <div className="row wrap">
          <CopyLink url={url} text="Copy private link" />
          <a
            download="CodeSquare-receipt.txt"
            className="button"
            href={
              'data:text/plain;charset=utf-8,' +
              encodeURIComponent(
                [a.title, receipt.submissionId, receipt.acceptedAt, receipt.repo?.sha, url].join(
                  '\n',
                ),
              )
            }
          >
            <Download />
            Download receipt
          </a>
          <button
            className="text"
            onClick={() => {
              if (entry) {
                location.hash = editKey
                location.reload()
              } else location.assign(url)
            }}
          >
            Edit submission
          </button>
        </div>
        <small>Pushing code to GitHub alone does not update your submitted version.</small>
      </section>
    )
  }
  return (
    <div className={'submission-layout ' + (!a.collects ? 'solo' : '')}>
      <aside className="stack sidebrief">
        <section className={'panel brief ' + cover(a.title)}>
          <div className="banner">
            <Illustration />
            <span className="tag open">
              {preview ? 'Preview' : entry ? 'Private' : a.collects ? 'Open' : 'Brief'}
            </span>
          </div>
          <div className="briefbody stack">
            <span className="caption">
              {entry ? 'Your submission' : a.mode === 'form' ? 'Assignment' : 'Assignment brief'}
            </span>
            <h1>{entry?.fields.title || a.title || 'Your assignment'}</h1>
            {entry && (
              <>
                {entry.fields.title && entry.fields.title !== a.title && <p>{a.title}</p>}
                <div className="saved-data stack compact">
                  <div className="row">
                    Current revision <code className="pin push">v{entry.no}</code>
                  </div>
                  <div className="row">
                    Saved <span className="push">{display(entry.acceptedAt, a.zone)}</span>
                  </div>
                  {entry.repo && (
                    <div className="row">
                      Commit <code className="pin push">{entry.repo.sha.slice(0, 8)}</code>
                    </div>
                  )}
                </div>
              </>
            )}
            {a.collects && (
              <div>
                <small className="row">
                  <Clock />
                  {entry ? 'Edit until ' : 'Due '}
                  {display(a.deadlineAt, a.zone)}
                </small>
                {!preview && (
                  <small>
                    {remaining >= 1440 ? Math.floor(remaining / 1440) + 'd ' : ''}
                    {Math.floor(remaining / 60) % 24}h {remaining % 60}m remaining
                  </small>
                )}
              </div>
            )}
            {a.mode === 'structured' && <Prose text={a.brief} />}
            {a.mode === 'document' &&
              (a.briefFile ? (
                preview ? (
                  <p>{a.briefFile}</p>
                ) : (
                  <a className="button" href={base + '/public/' + a.slug + '/brief'}>
                    <FileText />
                    {a.briefFile}
                  </a>
                )
              ) : (
                <External href={a.briefUrl}>Open assignment</External>
              ))}
            {a.mode !== 'form' && (
              <div className="row noprint">
                {a.collects && (
                  <a className="ext" href="#submit">
                    Go to submission <ArrowRight />
                  </a>
                )}
                <button className="push" onClick={() => window.print()}>
                  Print / Save PDF
                </button>
              </div>
            )}
          </div>
        </section>
        {a.collects && (
          <small className="hint row">
            <LockKeyhole />
            {entry
              ? 'Keep your edit link private. Anyone with the complete link can change this entry before the deadline.'
              : 'You’ll get a private link to edit your submission until the deadline.'}
          </small>
        )}
      </aside>
      {a.collects && (
        <form
          id="submit"
          className="panel stack noprint"
          onSubmit={submit}
          onChange={() => {
            requestId.current = crypto.randomUUID()
          }}
        >
          <div>
            <h2>{entry ? 'Edit submission' : 'Submit your project'}</h2>
            <p>
              {entry
                ? 'Saving changes creates a new revision. Your previous work stays on record.'
                : 'Fields marked * are required. Use public links without passwords or tokens.'}
            </p>
          </div>
          {info.demo && <small className="notice">Local demo · Use fictional details only.</small>}
          <fieldset className="field-grid" disabled={pending}>
            {keys.map((k) => {
              const policy = a.fields[k]
              if (!policy || policy === 'off') return null
              const label = (
                <span>
                  {titles[k]}{' '}
                  {policy === 'required' ? (
                    <b className="required">*</b>
                  ) : (
                    <span className="optional">(optional)</span>
                  )}
                </span>
              )
              if (k === 'documents')
                return (
                  <div className={'stack compact field field-' + k} key={k}>
                    <b>{label}</b>
                    <small>Up to five labelled PDFs or links. 5 MiB each, 10 MiB combined.</small>
                    {docs.map((d, i) => (
                      <div className="doc stack compact" key={i}>
                        <div className="row">
                          <input
                            required
                            aria-label="Document title"
                            placeholder="Title, e.g. Architecture"
                            value={d.title}
                            onChange={(e) => editDoc(i, { ...d, title: e.target.value })}
                          />
                          <button
                            type="button"
                            title="Move up"
                            disabled={i === 0}
                            onClick={() => reorder(i, i - 1)}
                          >
                            <ArrowUp />
                          </button>
                          <button
                            type="button"
                            title="Move down"
                            disabled={i === docs.length - 1}
                            onClick={() => reorder(i, i + 1)}
                          >
                            <ArrowDown />
                          </button>
                          <button
                            type="button"
                            title="Remove"
                            onClick={() => setDocs(docs.filter((_, j) => i !== j))}
                          >
                            <Trash2 />
                          </button>
                        </div>
                        <div className="row wrap">
                          <select
                            aria-label="Document type"
                            value={d.url !== undefined ? 'link' : 'pdf'}
                            onChange={(e) => {
                              if (
                                (d.file || d.assetId || d.url) &&
                                !confirm('Replace the current document?')
                              )
                                return
                              editDoc(
                                i,
                                e.target.value === 'link'
                                  ? { title: d.title, url: '' }
                                  : { title: d.title },
                              )
                            }}
                          >
                            <option value="pdf">PDF file</option>
                            <option value="link">HTTPS link</option>
                          </select>
                          {d.url !== undefined ? (
                            <input
                              required
                              aria-label="Document URL"
                              type="url"
                              value={d.url}
                              onChange={(e) => editDoc(i, { ...d, url: e.target.value })}
                            />
                          ) : d.file || d.assetId ? (
                            <>
                              <button
                                type="button"
                                disabled={!d.assetId}
                                onClick={() => download(d)}
                              >
                                {d.file?.name ?? d.filename} ·{' '}
                                {Math.ceil((d.file?.size ?? d.size ?? 0) / 1024)} KiB
                              </button>
                              <button type="button" onClick={() => editDoc(i, { title: d.title })}>
                                Replace
                              </button>
                            </>
                          ) : (
                            <input
                              type="file"
                              aria-label="Upload PDF"
                              required
                              accept=".pdf"
                              onChange={(e) =>
                                editDoc(i, { title: d.title, file: e.target.files?.[0] })
                              }
                            />
                          )}
                        </div>
                      </div>
                    ))}
                    {docs.length < 5 && (
                      <button type="button" onClick={() => setDocs([...docs, { title: '' }])}>
                        <Plus />
                        Add document
                      </button>
                    )}
                    {errors[k] && <small className="warn">{errors[k]}</small>}
                  </div>
                )
              const props = {
                'aria-invalid': !!errors[k],
                'aria-required': policy === 'required',
                value: fields[k] ?? '',
                onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                  setFields({ ...fields, [k]: e.target.value })
                  if (k === 'repository') {
                    report('')
                    sequence.current++
                    store(undefined)
                    update(false)
                    wait(false)
                  }
                },
              }
              return (
                <div className={'stack compact field field-' + k} key={k}>
                  <label>
                    {label}
                    {['summary', 'tools'].includes(k) ? (
                      <textarea {...props} />
                    ) : (
                      <input
                        type={k === 'email' ? 'email' : 'text'}
                        placeholder={
                          k === 'repository'
                            ? 'https://github.com/owner/repository'
                            : k === 'stack'
                              ? 'React, Express, MongoDB'
                              : k === 'site' || k === 'demo'
                                ? 'https://'
                                : k === 'title'
                                  ? 'Project name'
                                  : k === 'name'
                                    ? 'Your name'
                                    : k === 'email'
                                      ? 'you@example.com'
                                      : ''
                        }
                        {...props}
                      />
                    )}
                  </label>
                  {errors[k] && <small className="warn">{errors[k]}</small>}
                  {k === 'repository' && (
                    <>
                      {repoError && (
                        <div role="alert" className="repo-error">
                          {repoError}
                        </div>
                      )}
                      <div className="row wrap repo-controls">
                        <button
                          type="button"
                          disabled={preview || checking || !fields.repository}
                          onClick={verify}
                        >
                          {repoError ? <RefreshCw /> : <GitBranch />}
                          {checking
                            ? 'Checking…'
                            : repoError
                              ? 'Retry check'
                              : pin
                                ? 'Check again'
                                : 'Check repository'}
                        </button>
                        {pin && (
                          <b className="good row" role="status">
                            <CheckCircle2 />
                            {pin.repoId < 0 ? 'Sample' : 'Public'} · {pin.sha.slice(0, 8)}
                          </b>
                        )}
                        {info.fixture && (
                          <button
                            type="button"
                            className="text"
                            onClick={() => {
                              setFields({ ...fields, repository: info.fixture! })
                              store(undefined)
                              report('')
                              sequence.current++
                              wait(false)
                              update(false)
                            }}
                          >
                            Use sample repository
                          </button>
                        )}
                      </div>
                      {same && (
                        <div className="stack compact">
                          <h3>Which code should the reviewer see?</h3>
                          <label className="choice row">
                            <input
                              type="radio"
                              name="commit"
                              checked={!refresh}
                              onChange={() => update(false)}
                            />
                            <span>
                              Keep submitted commit <code>{entry!.repo!.sha.slice(0, 8)}</code>
                              <small>
                                Use this for changes to links, documents or personal details.
                              </small>
                            </span>
                          </label>
                          <label className="choice row">
                            <input
                              type="radio"
                              name="commit"
                              checked={refresh}
                              onChange={() => {
                                update(true)
                                void verify()
                              }}
                            />
                            <span>
                              Update to the latest commit
                              <small>
                                {refresh && pin
                                  ? pin.sha === entry!.repo!.sha
                                    ? 'Already up to date.'
                                    : 'New commit ' + pin.sha.slice(0, 8)
                                  : 'Check the default branch again and submit its current commit.'}
                              </small>
                            </span>
                          </label>
                        </div>
                      )}
                      <div className="row">
                        <button className="zip-option" disabled type="button">
                          <Upload />
                          Upload ZIP
                        </button>
                        <small>Unavailable in this release. Use a public GitHub link.</small>
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </fieldset>
          {a.questions.map((q) => (
            <label key={q.id}>
              {q.label}
              {q.required ? ' *' : ''}
              <textarea
                disabled={pending}
                value={answers[q.id] ?? ''}
                onChange={(e) => answer({ ...answers, [q.id]: e.target.value })}
              />
              {errors[q.id] && <span className="warn">{errors[q.id]}</span>}
            </label>
          ))}
          <Alert>{msg}</Alert>
          <div className="row wrap">
            <small className="row">
              <ShieldCheck />
              Visible to the assignment owner
            </small>
            <button
              className="primary push"
              disabled={pending || preview || checking || (!!repoError && (!same || refresh))}
            >
              {pending ? 'Saving…' : entry ? 'Save changes' : 'Submit project'}
              <ArrowRight />
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
