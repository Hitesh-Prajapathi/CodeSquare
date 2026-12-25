import { useState, useEffect, useRef, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import {
  Plus,
  LockKeyhole,
  Check,
  CalendarClock,
  GitCommitHorizontal,
  Pencil,
  Globe,
  GitFork,
  X,
  Download,
  ShieldCheck,
  RefreshCw,
  Trash2,
  CheckCircle2,
  FileText,
  Clock,
  ArrowRight,
  GitBranch,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import { Alert, Busy, Top, CopyLink, api, linkFor, External, display, base, Failure } from './ui'
import { reveal } from './motion'
import { cover, Illustration, Spinner } from './visual'
import './styles/portal.css'
import { HtmlBrief } from './htmlBrief'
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
    [closed, lock] = useState(false),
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
          lock(e.status === 410)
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
          <section className="panel empty closed">
            {closed ? <LockKeyhole /> : <Clock />}
            <h1>{closed ? 'Submissions are closed' : 'Unable to open this assignment'}</h1>
            <p>{message}</p>
            {closed && (
              <p>
                If the recruiter extends the deadline, reopen the same link to submit or edit your
                project.
              </p>
            )}
            <button
              onClick={() => {
                error('')
                retry((n) => n + 1)
              }}
            >
              <RefreshCw />
              Check again
            </button>
          </section>
        ) : data ? (
          <CandidateForm
            {...data}
            key={data.entry?.no ?? 0}
            onEdit={(entry) => {
              history.replaceState(history.state, '', '/edit/' + entry.submissionId)
              set({ ...data, entry })
            }}
            editKey={key}
            expired={(msg) => {
              lock(true)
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
  onEdit,
}: Details & {
  onEdit?: (v: Revision) => void
  preview?: boolean
  editKey?: string
  expired?: (e: string) => void
}) {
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
  const [docIndex, expandDoc] = useState(-1)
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
  useEffect(() => {
    if (
      preview ||
      !fields.repository ||
      same ||
      !/^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/i.test(fields.repository.trim())
    )
      return
    const t = setTimeout(() => {
      if (sequence.current === start) void verify()
    }, 520)
    const start = sequence.current
    return () => clearTimeout(t)
  }, [fields.repository, same])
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
    if (
      docs.some(
        (d) =>
          !d.title.trim() ||
          (!d.file && !d.url && !d.assetId) ||
          (d.url && !/^https:\/\//i.test(d.url)),
      )
    )
      errs.documents = 'Give each document a title and a PDF or HTTPS link.'
    if (
      docs.some((d) => (d.file?.size ?? 0) > 5242880) ||
      docs.reduce((sum, d) => sum + (d.file?.size ?? d.size ?? 0), 0) > 10485760
    )
      errs.documents = 'Each PDF must be within 5 MiB and the total within 10 MiB.'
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
      reveal(() => {
        saved(response)
        window.scrollTo(0, 0)
      })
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
    expandDoc(to)
  }
  if (receipt) {
    const url = linkFor('/edit/' + receipt.submissionId + '#' + editKey)
    return (
      <section className="panel stack receipt">
        <div className="rechead">
          <Check />
          <h1>{entry ? 'Changes saved' : 'Project submitted'}</h1>
          <p>
            {a.title} · {display(receipt.acceptedAt, a.zone)}
          </p>
        </div>
        <div className="recdata stack">
          {receipt.fields.title && (
            <div>
              Project <strong>{receipt.fields.title}</strong>
            </div>
          )}
          <div>
            Revision <strong>{receipt.no}</strong>
          </div>
          {receipt.repo && (
            <div>
              Commit{' '}
              <span className="row">
                <GitBranch />
                {receipt.repo.branch}
                <GitCommitHorizontal />
                <code>{receipt.repo.sha.slice(0, 7)}</code>
              </span>
            </div>
          )}
          <div>
            Edit until <strong>{display(a.deadlineAt, a.zone)}</strong>
          </div>
        </div>
        <div className="private stack compact">
          <h2 className="row">
            <LockKeyhole />
            Save your private link
          </h2>
          <p>
            Anyone with this link can edit your submission until the deadline. Save it before you
            leave this page.
          </p>
          <div className="with-icon private-link">
            <LockKeyhole />
            <input
              type="password"
              readOnly
              autoComplete="off"
              aria-label="Private edit link"
              value={url}
            />
            <CopyLink url={url} text="Copy link" />
          </div>
        </div>
        <div className="row wrap receipt-actions">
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
            className="button push"
            onClick={() =>
              reveal(() => {
                onEdit?.(receipt)
                window.scrollTo(0, 0)
              })
            }
          >
            <Pencil />
            Edit submission
          </button>
        </div>
      </section>
    )
  }
  return (
    <div className={'submission-layout ' + (!a.collects ? 'solo' : '')}>
      <aside className="stack sidebrief">
        <section className={'panel brief ' + cover(a.title)}>
          <div className="banner">
            <Illustration />
          </div>
          <div className="briefbody stack">
            <span className="caption">
              {entry ? 'Your submission' : a.mode === 'form' ? 'Assignment' : 'Assignment brief'}
            </span>
            <h1>{entry?.fields.title || a.title || 'Your assignment'}</h1>
            {entry && entry.fields.title && entry.fields.title !== a.title && <p>{a.title}</p>}
            {a.collects && (
              <div className="row brief-due">
                <CalendarClock />
                <div>
                  <b>
                    {entry ? 'Edit until ' : 'Due '}
                    {display(a.deadlineAt, a.zone).split(' · ')[0]}
                  </b>
                  <small>
                    {display(a.deadlineAt, a.zone).split(' · ')[1]}
                    {!preview &&
                      ' · ' +
                        (remaining >= 1440 ? Math.floor(remaining / 1440) + 'd ' : '') +
                        (Math.floor(remaining / 60) % 24) +
                        'h ' +
                        (remaining % 60) +
                        'm left'}
                  </small>
                </div>
              </div>
            )}
            {entry && (
              <div className="saved-data stack">
                <div className="row">
                  Current revision <code className="push">{entry.no}</code>
                </div>
                {entry.repo && (
                  <div className="row">
                    Submitted commit<code className="push">{entry.repo.sha.slice(0, 7)}</code>
                  </div>
                )}
              </div>
            )}
            {a.mode === 'structured' && <HtmlBrief text={a.brief} />}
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
            {a.mode === 'structured' && !preview && (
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
                ? 'Saving creates a new revision. Your earlier submission stays on record.'
                : 'Fields marked with an asterisk are required.'}
            </p>
          </div>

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
                    {docIndex >= 0 && (
                      <small>Up to five labelled PDFs or links. 5 MiB each, 10 MiB combined.</small>
                    )}
                    {docs.map((d, i) =>
                      docIndex !== i && d.title && (d.file || d.assetId || d.url) ? (
                        <div className="row docrow" key={i}>
                          <FileText />
                          <div>
                            <b>{d.title}</b>
                            <small>
                              {d.url ||
                                (d.file?.name ?? d.filename) +
                                  ' · ' +
                                  Math.ceil((d.file?.size ?? d.size ?? 0) / 1024) +
                                  ' KB'}
                            </small>
                          </div>
                          <button type="button" className="push" onClick={() => expandDoc(i)}>
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label="Remove document"
                            className="iconbtn"
                            onClick={() => {
                              setDocs(docs.filter((_, j) => i !== j))
                              expandDoc(-1)
                            }}
                          >
                            <X />
                          </button>
                        </div>
                      ) : (
                        <div className="doc stack compact" key={i}>
                          <div className="row">
                            <input
                              required
                              maxLength={80}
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
                              onClick={() => {
                                setDocs(docs.filter((_, j) => i !== j))
                                expandDoc(-1)
                              }}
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
                                <button
                                  type="button"
                                  onClick={() => editDoc(i, { title: d.title })}
                                >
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
                          <button
                            type="button"
                            className="push"
                            disabled={
                              !d.title.trim() ||
                              !(d.file || d.assetId || d.url?.startsWith('https://'))
                            }
                            onClick={() => expandDoc(-1)}
                          >
                            Done
                          </button>
                        </div>
                      ),
                    )}
                    {docs.length < 5 && (
                      <button
                        type="button"
                        className="text"
                        onClick={() => {
                          expandDoc(docs.length)
                          setDocs([...docs, { title: '' }])
                        }}
                      >
                        <Plus />
                        Add PDF or link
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
                  invalid({ ...errors, [k]: '' })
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
                      <span className={k === 'repository' || k === 'site' ? 'with-icon' : ''}>
                        {k === 'repository' ? <GitFork /> : k === 'site' ? <Globe /> : null}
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
                      </span>
                    )}
                  </label>
                  {errors[k] && <small className="warn">{errors[k]}</small>}
                  {k === 'repository' && (
                    <>
                      {(!same || refresh) && (
                        <div className="row repo-controls" aria-live="polite">
                          {checking ? (
                            <>
                              <Spinner />
                              Checking repository…
                            </>
                          ) : repoError ? (
                            <>
                              <span role="alert" className="warn">
                                {repoError}
                              </span>
                              <button className="push" type="button" onClick={verify}>
                                <RefreshCw />
                                Retry
                              </button>
                            </>
                          ) : pin ? (
                            <>
                              <strong className="row good">
                                <CheckCircle2 />
                                {pin.repoId < 0 ? 'Verified' : 'Public'}
                              </strong>
                              <span className="row">
                                <GitBranch />
                                {pin.branch}
                              </span>
                              <span className="row">
                                <GitCommitHorizontal />
                                <code>{pin.sha.slice(0, 7)}</code>
                              </span>
                              <button
                                type="button"
                                className="text push"
                                onClick={() => {
                                  store(undefined)
                                  update(false)
                                  document
                                    .querySelector<HTMLInputElement>('.field-repository input')
                                    ?.select()
                                }}
                              >
                                Change
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={preview || !fields.repository}
                              className="text"
                              onClick={verify}
                            >
                              <GitBranch />
                              Check repository
                            </button>
                          )}
                        </div>
                      )}
                      {same && (
                        <div className="stack compact">
                          <label className="row choice">
                            <input
                              type="radio"
                              name="commit"
                              checked={!refresh}
                              onChange={() => {
                                update(false)
                                report('')
                                sequence.current++
                                wait(false)
                                store(undefined)
                              }}
                            />{' '}
                            Keep submitted commit <code>{entry!.repo!.sha.slice(0, 7)}</code>
                          </label>
                          <label className="row choice">
                            <input
                              type="radio"
                              name="commit"
                              checked={refresh}
                              onChange={() => {
                                update(true)
                                void verify()
                              }}
                            />{' '}
                            Use the latest commit on {entry!.repo!.branch}
                          </label>
                        </div>
                      )}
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
          <Alert>
            {msg ||
              (!preview && !linkFor('/')
                ? 'Open the assignment on its public domain to submit.'
                : '')}
          </Alert>
          <div className="row wrap">
            <small className="row">
              <ShieldCheck />
              {entry ? 'New revision · v' + (entry.no + 1) : 'Shared with the assignment owner.'}
            </small>
            <button
              className="primary push"
              disabled={
                pending ||
                preview ||
                !linkFor('/') ||
                checking ||
                (!!repoError && (!same || refresh))
              }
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
