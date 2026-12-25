import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Monitor,
  Smartphone,
  UserRound,
  Mail,
  Type,
  GitBranch,
  Globe,
  Video,
  Paperclip,
  ChevronDown,
  Zap,
  CodeXml,
  Files,
  CalendarDays,
  X,
  ArrowUpRight,
  CopyPlus,
  ListChecks,
  Gauge,
  LockKeyhole,
  ChevronLeft,
  GripVertical,
  MessageSquarePlus,
  ArrowRight,
  Check,
  Plus,
  Upload,
  ClipboardList,
  FileText,
  PanelsTopLeft,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  Save,
} from 'lucide-react'
import {
  keys,
  titles,
  type Assignment,
  type Config,
  fresh,
  presets,
  questions,
  ready,
  stepProblem,
  rubric,
  configSchema,
} from '../shared/contracts'
import {
  useUnsavedDraft,
  useQuery,
  Busy,
  api,
  Alert,
  DueInput,
  Share,
  Dialog,
  Badge,
  display,
  info,
} from './ui'
import { cover, Illustration } from './visual'
import './styles/builder.css'
import { HtmlBrief } from './htmlBrief'
import { CandidateForm } from './portal'
export function Builder() {
  const { id } = useParams()
  const a = useQuery<Assignment>(id ? '/assignments/' + id : '')
  if (id && !a.data) return <Busy {...a} />
  if (a.data?.slug)
    return (
      <div className="container">
        <Link to="/assignments">Published · Back to assignments</Link>
      </div>
    )
  return <Editor key={id ?? 'new'} source={a.data} />
}
const steps = ['Assignment brief', 'Submission form', 'Review settings', 'Preview & publish']
const fieldIcons = {
  name: UserRound,
  email: Mail,
  title: Type,
  repository: GitBranch,
  site: Globe,
  demo: Video,
  documents: Paperclip,
}
const mainFields = Object.keys(fieldIcons) as (keyof typeof titles)[]
function LivePreview({ config: c, preview }: { config: Config; preview: () => void }) {
  const [small, size] = useState(false)
  const shown = keys.filter((k) => c.fields[k] && c.fields[k] !== 'off')

  return (
    <aside className="live stack">
      <div className="row">
        <strong className="caption">Candidate view</strong>
        <button
          className="iconbtn push"
          title="Desktop preview"
          aria-pressed={!small}
          onClick={() => size(false)}
        >
          <Monitor />
        </button>
        <button
          className="iconbtn"
          title="Phone preview"
          aria-pressed={small}
          onClick={() => size(true)}
        >
          <Smartphone />
        </button>
      </div>
      <div className={'panel mini ' + cover(c.title) + (small ? ' narrow' : '')}>
        <div className="banner">
          <Illustration />
        </div>
        <div className="mini-content">
          <h2>{c.title || 'Your assignment'}</h2>
          {c.collects && (
            <small className="row">
              <CalendarDays />
              {display(c.deadlineAt, c.zone)}
            </small>
          )}
          {c.mode !== 'form' && (
            <button className="text" onClick={preview}>
              <FileText />
              Open brief <ArrowUpRight />
            </button>
          )}
          <hr />
          {c.collects ? (
            <>
              {shown.map((k) => (
                <div key={k} className={k === 'documents' ? 'mini-doc' : 'mini-field'}>
                  {k === 'documents' ? (
                    <span className="row">
                      <Paperclip />
                      Add a document
                    </span>
                  ) : (
                    <>
                      {k === 'repository' ? 'GitHub repository' : titles[k]}{' '}
                      {c.fields[k] === 'required' ? <b>*</b> : <span>· optional</span>}
                    </>
                  )}
                </div>
              ))}
              {c.questions.map((q) => (
                <div key={q.id} className="mini-field">
                  {q.label}
                  {q.required ? ' *' : ''}
                </div>
              ))}
            </>
          ) : (
            <p>Brief only · No submission form</p>
          )}
        </div>
      </div>
    </aside>
  )
}
function Editor({ source }: { source?: Assignment }) {
  const [config, set] = useState<Config>(() => {
    const a = fresh()
    return source
      ? (Object.fromEntries(Object.keys(a).map((k) => [k, source[k as keyof Config]])) as Config)
      : a
  })
  const [file, pick] = useState<File>(),
    [removed, remove] = useState(false),
    [active, move] = useState(source?.draftStep ?? 0),
    [reached, reach] = useState(source?.draftStep ?? 0),
    [message, error] = useState(''),
    [published, publish] = useState<Assignment>(),
    [pending, busy] = useState(false),
    [dirty, mark] = useState(false),
    [proposed, propose] = useState(''),
    go = useNavigate(),
    [previous, remember] = useState('')
  const [preview, showPreview] = useState(false)
  const [reuse, showReuse] = useState(false)
  const originals = useQuery<Assignment[]>(reuse ? '/assignments' : '')
  const [expanded, expand] = useState(false)
  const [pres, choose] = useState(
    () =>
      Object.entries(presets).find(
        ([, v]) => JSON.stringify(v) === JSON.stringify(config.fields),
      )?.[0],
  )
  const others = keys.filter((k) => !mainFields.includes(k))
  const filename = file?.name ?? (!removed ? source?.briefFile : undefined)
  function patch(v: Partial<Config>) {
    if (v.mode && v.mode !== config.mode) {
      reach(0)
      move(0)
      propose('')
    }
    mark(true)
    if (v.fields)
      choose(
        Object.entries(presets).find(([, policy]) =>
          keys.every(
            (k) => (policy[k as keyof typeof policy] ?? 'off') === (v.fields?.[k] ?? 'off'),
          ),
        )?.[0],
      )
    set({ ...config, ...v })
    error('')
  }
  const validSteps = config.collects ? [0, 1, 2, 3] : [0, 3]
  const [, tick] = useState(0)
  useEffect(() => {
    if (!config.deadlineAt) return
    const wait = Date.parse(config.deadlineAt) - Date.now()
    if (wait > 0 && wait < 2147483646) {
      const timer = setTimeout(() => tick((i) => i + 1), wait + 1)
      return () => clearTimeout(timer)
    }
  }, [config.deadlineAt])
  const firstInvalid = validSteps.find((n) => stepProblem(config, n, !!filename)) ?? 3
  const step = validSteps.includes(active) ? Math.min(active, firstInvalid) : 0
  const issue = stepProblem(config, step, !!filename)
  const locked = (n: number) =>
    n > firstInvalid || (n !== 0 && validSteps[validSteps.indexOf(n) - 1] > reached)
  function change(n: number) {
    if (locked(n)) return
    reach((v) => Math.max(n, v))
    move(n)
    window.scrollTo(0, 0)
    error('')
  }
  useUnsavedDraft(dirty)
  async function save(live: boolean) {
    if (pending) return
    error('')
    const normalized = {
      ...config,
      briefUrl: config.mode === 'document' ? config.briefUrl : '',
      brief: config.mode === 'structured' ? config.brief : '',
    }
    const result = configSchema.safeParse(normalized)
    if (!result.success) {
      const field = String(result.error.issues[0].path[0])
      error(
        (
          {
            title: 'Add an assignment title.',
            briefUrl: 'Enter an HTTPS link to the brief.',
            rubric: 'Give every criterion a name and 1 to 100 whole points.',
            questions: 'Enter a question of up to 250 characters.',
          } as Record<string, string>
        )[field] ?? 'Check the assignment settings.',
      )
      return
    }
    const reason = ready(config, !!filename)
    if (live && reason) {
      error(reason)
      return
    }
    const body = new FormData()
    body.append(
      'manifest',
      JSON.stringify({
        config: normalized,
        draftStep: step,
        expectedVersion: source?.version,
        removePDF: removed,
      }),
    )
    if (file && config.mode === 'document') body.append('brief', file)
    busy(true)
    try {
      const a = await api<Assignment>(
        source ? '/assignments/' + source.id : '/assignments',
        source ? 'PATCH' : 'POST',
        body,
      )
      mark(false)
      if (!live) return go('/assignments')
      try {
        const result = await api('/assignments/' + a.id + '/publish', 'POST', {
          expectedVersion: a.version,
        })
        publish(result)
      } catch (e: any) {
        alert('Draft saved. ' + e.message)
        go('/assignments')
      }
    } catch (e: any) {
      error(e.message)
    } finally {
      busy(false)
    }
  }
  const qs = config.questions,
    rs = config.rubric
  function addQuestion(label: string) {
    patch({ questions: [...qs, { id: 'q' + crypto.randomUUID(), label, required: false }] })
  }
  function sort(i: number, j: number) {
    const list = [...qs]
    ;[list[i], list[j]] = [list[j], list[i]]
    patch({ questions: list })
  }
  const total = rs.reduce((n, r) => r.max + n, 0)
  return (
    <main className="container builder">
      <div className="row heading">
        <Link
          to="/assignments"
          aria-label="Back to assignments"
          className="button iconbtn"
          onClick={(e) => {
            if (dirty && !confirm('Leave without saving?')) e.preventDefault()
          }}
        >
          <ArrowLeft />
        </Link>
        <h1>{source ? 'Edit assignment' : 'New assignment'}</h1>
        <Badge text="Draft" />
        <button className="push" disabled={pending} onClick={() => save(false)}>
          <Save />
          Save draft
        </button>
        <button onClick={() => showPreview(true)}>
          <Eye />
          Preview
        </button>
      </div>
      <div className="builder-grid">
        <aside className="rail">
          <nav className="steps">
            {validSteps.map((n, i) => (
              <button
                key={n}
                disabled={locked(n) || pending}
                aria-current={step === n ? 'step' : undefined}
                className={step === n ? 'active' : step > n ? 'completed' : ''}
                onClick={() => change(n)}
              >
                <span>{step > n ? <Check /> : i + 1}</span>
                {steps[n]}
              </button>
            ))}
          </nav>
          <hr />
          <button className="text" onClick={() => showReuse(true)}>
            <CopyPlus /> Reuse assignment
          </button>
        </aside>
        <div className="stack step-content" key={step}>
          {step === 0 && (
            <section className="panel stack">
              <h2>Assignment brief</h2>
              <p>Start with an existing brief or go straight to the form.</p>
              <label>
                Assignment title
                <input
                  maxLength={120}
                  value={config.title}
                  placeholder="e.g. Software Developer Intern"
                  onChange={(e) => patch({ title: e.target.value })}
                />
              </label>
              <div className="stack compact">
                <strong>What should candidates see?</strong>
                <div className="segment presets">
                  {(
                    [
                      ['document', 'Document', FileText],
                      ['structured', 'Web page', PanelsTopLeft],
                      ['form', 'Form only', ClipboardList],
                    ] as const
                  ).map(([mode, name, Icon]) => (
                    <button
                      key={mode}
                      aria-pressed={config.mode === mode}
                      onClick={() =>
                        patch({ mode, collects: mode === 'form' ? true : config.collects })
                      }
                    >
                      <Icon />
                      {name}
                    </button>
                  ))}
                </div>
                {config.mode === 'document' && (
                  <>
                    <div className="row attachment">
                      <FileText />
                      <div className="stack">
                        <b>{filename ?? 'Attach a PDF'}</b>
                        <small>
                          {file
                            ? 'PDF · ' + Math.ceil(file.size / 1024) + ' KB'
                            : 'PDF · up to 5 MiB'}
                        </small>
                      </div>
                      <label className="button push upload-label">
                        <Upload />
                        {filename ? 'Replace' : 'Choose PDF'}
                        <input
                          aria-label="Assignment PDF"
                          disabled={!!config.briefUrl}
                          type="file"
                          accept=".pdf"
                          onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (!f) return
                            if (f.size > 5242880 || !f.name.toLowerCase().endsWith('.pdf')) {
                              error('Choose a PDF up to 5 MiB.')
                              e.target.value = ''
                              return
                            }
                            error('')
                            pick(f)
                            remove(false)
                            mark(true)
                          }}
                        />
                      </label>
                      {filename && (
                        <button
                          aria-label="Remove PDF"
                          className="iconbtn"
                          onClick={() => {
                            pick(undefined)
                            remove(true)
                            mark(true)
                          }}
                        >
                          <X />
                        </button>
                      )}
                    </div>
                    {!filename && (
                      <label>
                        Or link to the assignment
                        <input
                          type="url"
                          placeholder="https://"
                          value={config.briefUrl}
                          onChange={(e) => patch({ briefUrl: e.target.value })}
                        />
                      </label>
                    )}
                  </>
                )}
              </div>
              {config.mode === 'structured' && (
                <>
                  <label>
                    Web page HTML
                    <textarea
                      className="html-code"
                      rows={9}
                      maxLength={60000}
                      placeholder="Paste your HTML code for the web page here…"
                      value={config.brief}
                      onChange={(e) => patch({ brief: e.target.value })}
                    />
                  </label>
                  <small>
                    Include embedded CSS and responsive layouts. Scripts, external resources and
                    interactive forms are blocked.
                  </small>
                  {config.brief.trim() && <HtmlBrief text={config.brief} />}
                  {previous && (
                    <button
                      onClick={() => {
                        patch({ brief: previous })
                        remember('')
                      }}
                    >
                      Restore original HTML
                    </button>
                  )}
                </>
              )}
              {info.groq && (
                <button
                  disabled={pending || !config.title.trim()}
                  onClick={async () => {
                    const pdfSource = config.mode === 'document' && !!filename
                    if (config.mode === 'document' && !pdfSource) {
                      error('For linked briefs, paste the text in Web page or upload a PDF first.')
                      return
                    }
                    if (
                      !confirm(
                        'Send the selected brief and public form configuration to Groq to draft a web page?',
                      )
                    )
                      return
                    const form = new FormData()
                    form.append(
                      'manifest',
                      JSON.stringify({
                        title: config.title,
                        text: config.mode === 'structured' ? config.brief : '',
                        fields: config.collects
                          ? keys
                              .filter((k) => config.fields[k] && config.fields[k] !== 'off')
                              .map(
                                (k) =>
                                  titles[k] +
                                  (config.fields[k] === 'required' ? ' (required)' : ' (optional)'),
                              )
                          : [],
                        questions: config.collects ? config.questions.map((q) => q.label) : [],
                        source: pdfSource && !file ? source?.id : undefined,
                      }),
                    )
                    if (pdfSource && file) form.append('brief', file)
                    busy(true)
                    error('')
                    try {
                      propose((await api('/webpage', 'POST', form)).html)
                    } catch (e: any) {
                      error(e.message)
                    } finally {
                      busy(false)
                    }
                  }}
                >
                  {pending ? 'Working…' : 'Convert to HTML with Groq'}
                </button>
              )}
              {proposed && (
                <div className="stack">
                  <b>Proposed web page</b>
                  <HtmlBrief text={proposed} />
                  <div className="row wrap">
                    <button
                      className="primary"
                      onClick={() => {
                        remember(config.brief)
                        patch({ mode: 'structured', brief: proposed })
                        propose('')
                      }}
                    >
                      Use this web page
                    </button>
                    <button onClick={() => propose('')}>Discard</button>
                  </div>
                </div>
              )}
              {config.mode !== 'form' && (
                <label className="row option">
                  <input
                    className="switch"
                    type="checkbox"
                    checked={config.collects}
                    onChange={(e) => patch({ collects: e.target.checked })}
                  />
                  <span>
                    <b>Accept submissions</b>
                    <small>Candidates can submit projects through the same link.</small>
                  </span>
                </label>
              )}
              {config.collects && (
                <>
                  <DueInput
                    value={config.deadlineAt}
                    zone={config.zone}
                    change={(deadlineAt) => patch({ deadlineAt })}
                  />
                  <label>
                    Time zone
                    <select value={config.zone} onChange={(e) => patch({ zone: e.target.value })}>
                      {[
                        ...new Set(['Asia/Kolkata', 'UTC', ...Intl.supportedValuesOf('timeZone')]),
                      ].map((t) => (
                        <option key={t} value={t}>
                          {t === 'Asia/Kolkata' ? 'India Standard Time (UTC+05:30)' : t}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </section>
          )}
          {step === 1 && (
            <>
              <section className="panel stack">
                <div>
                  <h2>Submission form</h2>
                  <p>Choose what to collect and which fields candidates must fill in.</p>
                </div>
                <div className="segment presets">
                  {Object.entries(presets).map(([name, fields]) => (
                    <button
                      aria-label={name + ' preset'}
                      aria-pressed={pres === name}
                      key={name}
                      onClick={() => {
                        choose(name)
                        patch({ fields: { ...fields } })
                      }}
                    >
                      {name === 'Quick' ? <Zap /> : name === 'Developer' ? <CodeXml /> : <Files />}
                      {name}
                    </button>
                  ))}
                </div>
                <div>
                  <div className="fieldrow muted">
                    <b>Field</b>
                    <b>Show</b>
                    <b>Required</b>
                  </div>
                  {[...mainFields, ...(expanded ? others : [])].map((k) => {
                    const Icon = fieldIcons[k as keyof typeof fieldIcons] ?? FileText
                    const v = config.fields[k] ?? 'off'
                    return (
                      <div className="fieldrow" key={k}>
                        <span className="row">
                          <Icon />
                          {k === 'repository' ? 'GitHub repository' : titles[k]}
                        </span>
                        <input
                          aria-label={'Show ' + titles[k]}
                          className="switch"
                          type="checkbox"
                          checked={v !== 'off'}
                          onChange={(e) =>
                            patch({
                              fields: {
                                ...config.fields,
                                [k]: e.target.checked ? 'optional' : 'off',
                              },
                            })
                          }
                        />
                        <input
                          type="checkbox"
                          aria-label={'Require ' + titles[k]}
                          disabled={v === 'off'}
                          checked={v === 'required'}
                          onChange={(e) =>
                            patch({
                              fields: {
                                ...config.fields,
                                [k]: e.target.checked ? 'required' : 'optional',
                              },
                            })
                          }
                        />
                      </div>
                    )
                  })}
                  <button
                    className="text morefields"
                    aria-expanded={expanded}
                    onClick={() => expand(!expanded)}
                  >
                    <ChevronDown />
                    {expanded ? 'Show fewer fields' : 'Show ' + others.length + ' more fields'}
                  </button>
                </div>
                {config.fields.email !== 'required' && (
                  <small className="warn">
                    Duplicate detection is limited for entries without an email.
                  </small>
                )}
                <details className="questions" open={qs.length > 0 || undefined}>
                  <summary className="row">
                    <MessageSquarePlus />
                    Custom questions <span className="count">{qs.length}</span>{' '}
                    <span className="push row">
                      <Plus />
                      Add question
                    </span>
                    <ChevronDown />
                  </summary>
                  <div className="stack">
                    <small>
                      Choose a suggestion or write your own. Every question can be removed.
                    </small>
                    {qs.map((q, i) => (
                      <div className="stack compact" key={q.id}>
                        <input
                          placeholder="Your question"
                          aria-label={'Question ' + (i + 1)}
                          value={q.label}
                          onChange={(e) =>
                            patch({
                              questions: qs.map((v) =>
                                v === q ? { ...v, label: e.target.value } : v,
                              ),
                            })
                          }
                        />
                        <div className="row">
                          <label className="row">
                            <input
                              type="checkbox"
                              checked={q.required}
                              onChange={(e) =>
                                patch({
                                  questions: qs.map((v) =>
                                    v === q ? { ...v, required: e.target.checked } : v,
                                  ),
                                })
                              }
                            />
                            Required
                          </label>
                          <button
                            className="push"
                            title="Move up"
                            disabled={!i}
                            onClick={() => sort(i, i - 1)}
                          >
                            <ArrowUp />
                          </button>
                          <button
                            title="Move down"
                            disabled={i === qs.length - 1}
                            onClick={() => sort(i, i + 1)}
                          >
                            <ArrowDown />
                          </button>
                          <button
                            title="Remove question"
                            onClick={() => patch({ questions: qs.filter((x) => x !== q) })}
                          >
                            <Trash2 />
                          </button>
                        </div>
                      </div>
                    ))}
                    {qs.length < 10 && (
                      <>
                        <button onClick={() => addQuestion('')}>
                          <Plus />
                          Add a question
                        </button>
                        {questions
                          .filter((s) => !qs.some((q) => q.label === s))
                          .map((s) => (
                            <button className="text" key={s} onClick={() => addQuestion(s)}>
                              <Plus />
                              {s}
                            </button>
                          ))}
                      </>
                    )}
                  </div>
                </details>
              </section>
            </>
          )}
          {step === 2 && (
            <section className="panel stack">
              <h2>Review settings</h2>
              <p>These criteria are visible only to reviewers.</p>
              {info.groq && (
                <details>
                  <summary>Assistant requirements · optional</summary>
                  <label>
                    Private project requirements
                    <textarea
                      maxLength={2600}
                      rows={4}
                      value={config.reviewBrief ?? ''}
                      onChange={(e) => patch({ reviewBrief: e.target.value })}
                      placeholder="Summarise the requirements for form-only or linked assignments…"
                    />
                  </label>
                  <small>
                    This summary replaces brief extraction for Groq. Keep scores in the rubric
                    below.
                  </small>
                </details>
              )}
              <div className="segment presets">
                <button
                  aria-pressed={rs.length !== 1}
                  onClick={() => {
                    if (rs.length === 1) patch({ rubric })
                  }}
                >
                  <ListChecks />
                  Rubric
                </button>
                <button
                  aria-pressed={rs.length === 1}
                  onClick={() => {
                    if (rs.length !== 1)
                      patch({ rubric: [{ label: 'Technical review', id: 'c0', max: 100 }] })
                  }}
                >
                  <Gauge />
                  Single score
                </button>
              </div>
              <div className="row">
                <b>Scoring criteria</b>
                <small>{rs.length} of 10</small>
                <small className="push">Points</small>
              </div>
              <div>
                {rs.map((r, i) => (
                  <div className="criterion row" key={r.id}>
                    <button
                      className="iconbtn"
                      title="Move criterion up"
                      aria-label={'Move criterion ' + (i + 1) + ' up'}
                      disabled={i === 0}
                      onClick={() => {
                        const list = [...rs]
                        list.splice(i, 1)
                        list.splice(i - 1, 0, r)
                        patch({ rubric: list })
                      }}
                    >
                      <GripVertical />
                    </button>
                    <input
                      aria-label={'Criterion ' + (i + 1)}
                      value={r.label}
                      onChange={(e) =>
                        patch({
                          rubric: rs.map((v) => (v === r ? { ...v, label: e.target.value } : v)),
                        })
                      }
                    />
                    <input
                      aria-label={'Maximum ' + (i + 1)}
                      type="number"
                      min={1}
                      max={100}
                      value={r.max || ''}
                      onChange={(e) =>
                        patch({
                          rubric: rs.map((v) =>
                            v === r ? { ...v, max: Number(e.target.value) } : v,
                          ),
                        })
                      }
                    />
                    <button
                      disabled={rs.length === 1}
                      className="iconbtn"
                      title="Remove criterion"
                      onClick={() => patch({ rubric: rs.filter((v) => v !== r) })}
                    >
                      <X />
                    </button>
                  </div>
                ))}
              </div>
              <div className="row">
                <button
                  disabled={rs.length >= 10}
                  onClick={() =>
                    patch({ rubric: [...rs, { id: 'c' + crypto.randomUUID(), label: '', max: 1 }] })
                  }
                >
                  <Plus />
                  Add criterion
                </button>
                <b className={'push ' + (total === 100 ? '' : 'warn')}>
                  {total} points total{total !== 100 ? ' · need 100' : ''}
                </b>
              </div>
            </section>
          )}
          {step === 3 && (
            <section className="panel stack">
              <h2>Ready to publish?</h2>
              <p>Review the details before sharing this assignment.</p>
              <div>
                {(
                  [
                    [
                      0,
                      FileText,
                      'Assignment brief',
                      config.mode === 'form'
                        ? 'Form only'
                        : config.mode === 'structured'
                          ? 'Web page'
                          : filename || config.briefUrl || 'Add a document',
                    ],
                    [0, CalendarDays, 'Deadline', display(config.deadlineAt, config.zone)],
                    [
                      1,
                      ClipboardList,
                      'Submission form',
                      Object.values(config.fields).filter((v) => v !== 'off').length +
                        ' fields · ' +
                        Object.values(config.fields).filter((v) => v === 'required').length +
                        ' required',
                    ],
                    [
                      2,
                      ListChecks,
                      'Review rubric',
                      rs.length +
                        (rs.length === 1 ? ' criterion' : ' criteria') +
                        ' · ' +
                        total +
                        ' points',
                    ],
                  ] as const
                ).map(
                  ([n, Icon, label, value], i) =>
                    (i === 0 || config.collects) && (
                      <div className="row summaryrow" key={label}>
                        <Icon />
                        <div>
                          <b>{label}</b>
                          <small>{value}</small>
                        </div>
                        <button
                          className="push"
                          aria-label={'Edit ' + label}
                          onClick={() => change(n)}
                        >
                          Edit
                        </button>
                      </div>
                    ),
                )}
              </div>
              <div className="notice">
                <LockKeyhole />
                {config.collects
                  ? 'Publishing locks the brief, fields and rubric. You can still change the deadline.'
                  : 'Publishing locks this brief.'}
              </div>
              <button className="text" onClick={() => showPreview(true)}>
                Open candidate preview <ArrowUpRight />
              </button>
            </section>
          )}
          <Alert>{message}</Alert>
          {issue && !message && (
            <small className="step-hint" role="status">
              <LockKeyhole />
              {issue}
            </small>
          )}
          <div className="row step-buttons">
            <button
              className="text"
              onClick={() => {
                if (step > 0) change(validSteps[validSteps.indexOf(step) - 1])
                else if (!dirty || confirm('Leave without saving?')) go('/assignments')
              }}
            >
              <ChevronLeft />
              {step === 0 ? 'Cancel' : 'Back'}
            </button>
            {step === 3 ? (
              <button className="primary push" disabled={pending} onClick={() => save(true)}>
                Publish assignment <ArrowRight />
              </button>
            ) : (
              <button
                className="primary push"
                disabled={pending || !!issue}
                onClick={() => change(validSteps[validSteps.indexOf(step) + 1])}
              >
                {steps[validSteps[validSteps.indexOf(step) + 1]]}
                <ArrowRight />
              </button>
            )}
          </div>
        </div>
        <LivePreview config={config} preview={() => showPreview(true)} />
      </div>
      {preview && (
        <Dialog title="Candidate preview" close={() => showPreview(false)}>
          <CandidateForm
            preview
            config={{
              ...config,
              slug: source?.id ?? '',
              serverNow: new Date().toISOString(),
              briefFile: filename,
            }}
          />
        </Dialog>
      )}
      {reuse && (
        <Dialog title="Reuse assignment" close={() => showReuse(false)}>
          <div className="stack">
            {!originals.data ? (
              <Busy {...originals} />
            ) : !originals.data.length ? (
              <p>Save an assignment first to reuse its settings.</p>
            ) : (
              originals.data.map((a) => (
                <button
                  key={a.id}
                  disabled={pending}
                  onClick={async () => {
                    if (dirty && !confirm('Discard unsaved changes and open a new copy?')) return
                    busy(true)
                    try {
                      const copy = await api('/assignments/' + a.id + '/reuse', 'POST')
                      go('/assignments/' + copy.id + '/edit')
                    } catch (e: any) {
                      showReuse(false)
                      error(e.message)
                    } finally {
                      busy(false)
                    }
                  }}
                >
                  {a.title}
                  <CopyPlus />
                </button>
              ))
            )}
          </div>
        </Dialog>
      )}
      {published && <Share a={published} close={() => go('/assignments')} />}
    </main>
  )
}
