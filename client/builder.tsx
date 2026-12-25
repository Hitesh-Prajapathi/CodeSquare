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
  CircleCheck,
  MessageSquarePlus,
  ArrowRight,
  Check,
  Plus,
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
  rubric,
  configSchema,
  secureUrl,
} from '../shared/contracts'
import { useQuery, Busy, api, Alert, DueInput, Share, Badge, display, info } from './ui'
import { cover, Illustration } from './visual'
import './styles/builder.css'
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
const placeholders: Partial<Record<keyof typeof titles, string>> = {
  name: 'Your name',
  email: 'you@example.com',
  title: 'Project name',
  repository: 'https://github.com/owner/repo',
  site: 'https://',
  demo: 'https://',
}
const mainFields = Object.keys(fieldIcons) as (keyof typeof titles)[]
function stepIssue(n: number, c: Config, hasFile: boolean): string {
  if (n === 0) {
    if (!c.title.trim()) return 'Add an assignment title to continue.'
    if (c.mode === 'structured' && !c.brief.trim())
      return 'Add assignment instructions to continue.'
    if (c.mode === 'document') {
      if (!hasFile && !c.briefUrl.trim()) return 'Attach a PDF or paste an HTTPS link to continue.'
      if (!hasFile && !secureUrl.safeParse(c.briefUrl).success)
        return 'Enter a valid HTTPS link to continue.'
    }
    if (c.mode === 'form' && !c.collects) return 'A form must collect submissions.'
    if (c.collects) {
      if (!c.deadlineAt || !Number.isFinite(Date.parse(c.deadlineAt)))
        return 'Choose a deadline to continue.'
      if (Date.parse(c.deadlineAt) <= Date.now()) return 'Choose a future deadline to continue.'
      if (!c.zone.trim()) return 'Choose a time zone to continue.'
    }
    return ''
  }
  if (n === 1) {
    if (
      ![c.fields.repository, c.fields.site, c.fields.demo, c.fields.documents].includes('required')
    )
      return 'Require at least one deliverable to continue.'
    if (c.questions.some((q) => !q.label.trim()))
      return 'Complete or remove blank custom questions.'
    return ''
  }
  if (n === 2) {
    if (c.rubric.some((r) => !r.label.trim())) return 'Name every rubric criterion.'
    if (new Set(c.rubric.map((r) => r.label.trim().toLowerCase())).size < c.rubric.length)
      return 'Give each rubric criterion a unique name.'
    if (c.rubric.some((r) => !Number.isInteger(r.max) || r.max < 1 || r.max > 100))
      return 'Set each criterion maximum between 1 and 100.'
    const sum = c.rubric.reduce((acc, r) => acc + r.max, 0)
    if (sum !== 100) return 'Set rubric totals to 100 (currently ' + sum + ').'
    return ''
  }
  return ''
}
function LivePreview({ config: c }: { config: Config }) {
  const [small, size] = useState(false)
  const shown = keys.filter((k) => c.fields[k] && c.fields[k] !== 'off')
  const required = shown.filter((k) => c.fields[k] === 'required')
  return (
    <aside className="live stack">
      <div className="row">
        <strong className="caption">Candidate preview</strong>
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
          <span className="tag demo">Preview</span>
        </div>
        <div className="mini-content">
          <h2>{c.title || 'Your assignment'}</h2>
          {c.collects && (
            <small className="row">
              <CalendarDays />
              {display(c.deadlineAt, c.zone)}
            </small>
          )}
          {c.collects ? (
            <>
              {shown.map((k) => (
                <div key={k} className="mini-field">
                  {k === 'documents' ? (
                    <span className="row">
                      <Paperclip />
                      Add a document
                    </span>
                  ) : (
                    <>
                      {titles[k]} {c.fields[k] === 'required' ? <b>*</b> : <span>(optional)</span>}
                      <div>{placeholders[k] ?? titles[k]}</div>
                    </>
                  )}
                </div>
              ))}
              {c.questions.map((q) => (
                <div key={q.id} className="mini-field">
                  {q.label}
                  {q.required ? ' *' : ''}
                  <div>Answer</div>
                </div>
              ))}
            </>
          ) : (
            <p>Brief only · No submission form</p>
          )}
        </div>
      </div>
      {c.collects && (
        <small className="row">
          <CircleCheck />
          {shown.length} visible fields · {required.length} required
        </small>
      )}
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
    [step, move] = useState(source?.draftStep ?? 0),
    [message, error] = useState(''),
    [published, publish] = useState<Assignment>(),
    [pending, busy] = useState(false),
    [dirty, mark] = useState(false),
    [proposed, propose] = useState(''),
    go = useNavigate(),
    [previous, remember] = useState('')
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
    mark(true)
    set({ ...config, ...v })
    error('')
  }
  const validSteps = config.collects ? [0, 1, 2, 3] : [0, 3]
  const stepIssues: Record<number, string> = {
    0: stepIssue(0, config, !!filename),
    1: stepIssue(1, config, !!filename),
    2: stepIssue(2, config, !!filename),
  }
  let maxUnlockedIndex = 0
  while (maxUnlockedIndex < validSteps.length - 1 && !stepIssues[validSteps[maxUnlockedIndex]]) {
    maxUnlockedIndex++
  }
  const currentIssue = stepIssues[step] ?? ''
  const nextBlocked = validSteps.indexOf(step) + 1 > maxUnlockedIndex
  const blockerMessage = currentIssue || stepIssues[validSteps[maxUnlockedIndex]] || ''
  const previewLocked = maxUnlockedIndex < validSteps.length - 1
  function change(n: number) {
    const targetIdx = validSteps.indexOf(n)
    if (targetIdx === -1 || targetIdx > maxUnlockedIndex) return
    move(n)
    window.scrollTo(0, 0)
    error('')
  }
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
  async function save(live: boolean) {
    if (pending) return
    error('')
    const result = configSchema.safeParse(config)
    if (!result.success) {
      error(
        'Check ' + result.error.issues[0].path.join(' ') + ' · ' + result.error.issues[0].message,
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
        config,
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
      <Link
        className="back"
        onClick={(e) => {
          if (dirty && !confirm('Leave without saving?')) e.preventDefault()
        }}
        to="/assignments"
      >
        <ArrowLeft />
        Assignments
      </Link>
      <div className="row heading">
        <h1>{source ? 'Edit assignment' : 'New assignment'}</h1>
        <Badge text="Draft" />
        <button className="push" disabled={pending} onClick={() => save(false)}>
          <Save />
          Save draft
        </button>
        {step < 3 && (
          <button
            className="primary"
            disabled={previewLocked}
            title={previewLocked ? stepIssues[validSteps[maxUnlockedIndex]] : undefined}
            onClick={() => change(3)}
          >
            <Eye />
            Preview
          </button>
        )}
      </div>
      <div className={step === 3 ? 'builder-grid final' : 'builder-grid'}>
        <aside className="rail">
          <nav className="steps" aria-label="Assignment setup steps">
            {validSteps.map((n, i) => {
              const locked = i > maxUnlockedIndex
              return (
                <button
                  key={n}
                  disabled={locked}
                  title={locked ? stepIssues[validSteps[maxUnlockedIndex]] : undefined}
                  aria-current={step === n ? 'step' : undefined}
                  className={step === n ? 'active' : step > n ? 'completed' : ''}
                  onClick={() => change(n)}
                >
                  <span>{step > n ? <Check /> : i + 1}</span>
                  {steps[n]}
                </button>
              )
            })}
          </nav>
          <div className="rail-info stack">
            <span className="caption">Current assignment</span>
            <b>{config.title || 'Untitled assignment'}</b>
            {config.collects && (
              <small className="row">
                <CalendarDays />
                {display(config.deadlineAt, config.zone)}
              </small>
            )}
          </div>
        </aside>
        <div className="stack">
          {step === 0 && (
            <section className="panel stack">
              <h2>What do you already have?</h2>
              <div className="options">
                {(
                  [
                    ['form', 'Form only', 'I already shared the brief.', ClipboardList],
                    ['document', 'Existing document', 'Attach a PDF or paste a link.', FileText],
                    [
                      'structured',
                      'Structured page',
                      'Turn written instructions into a page.',
                      PanelsTopLeft,
                    ],
                  ] as const
                ).map(([mode, name, desc, Icon]) => (
                  <button
                    key={mode}
                    className={config.mode === mode ? 'chosen' : ''}
                    onClick={() =>
                      patch({ mode, collects: mode === 'form' ? true : config.collects })
                    }
                  >
                    <Icon />
                    <b>{name}</b>
                    <small>{desc}</small>
                  </button>
                ))}
              </div>
              <label>
                Assignment title
                <input
                  maxLength={120}
                  value={config.title}
                  placeholder="e.g. Software developer intern"
                  onChange={(e) => patch({ title: e.target.value })}
                />
              </label>
              {config.mode === 'document' && (
                <>
                  <label>
                    Link to assignment
                    <input
                      disabled={!!filename}
                      value={config.briefUrl}
                      onChange={(e) => patch({ briefUrl: e.target.value })}
                      placeholder="https://…"
                    />
                  </label>
                  {filename ? (
                    <div className="row">
                      {filename}{' '}
                      <button
                        onClick={() => {
                          pick(undefined)
                          remove(true)
                          mark(true)
                        }}
                      >
                        Remove PDF
                      </button>
                    </div>
                  ) : (
                    <label>
                      Or upload a PDF · 5 MiB maximum
                      <input
                        disabled={!!config.briefUrl}
                        type="file"
                        accept=".pdf"
                        onChange={(e) => {
                          pick(e.target.files?.[0])
                          mark(true)
                        }}
                      />
                    </label>
                  )}
                </>
              )}
              {config.mode === 'structured' && (
                <>
                  <label>
                    Instructions
                    <textarea
                      rows={10}
                      maxLength={20000}
                      placeholder={
                        '## Task\nBuild a useful app.\n\n## Deliverables\n- GitHub repository'
                      }
                      value={config.brief}
                      onChange={(e) => patch({ brief: e.target.value })}
                    />
                  </label>
                  <small>
                    Use Markdown headings and lists. The preview shows your published layout. Check
                    dates against the configured deadline.
                  </small>
                  {info.format && (
                    <button
                      disabled={pending || !config.brief}
                      onClick={async () => {
                        if (
                          !confirm(
                            'Send only this brief to the configured OpenAI model for formatting?',
                          )
                        )
                          return
                        busy(true)
                        try {
                          propose((await api('/format', 'POST', { text: config.brief })).text)
                        } catch (e: any) {
                          error(e.message)
                        } finally {
                          busy(false)
                        }
                      }}
                    >
                      Format with AI
                    </button>
                  )}
                  {previous && (
                    <button
                      onClick={() => {
                        patch({ brief: previous })
                        remember('')
                      }}
                    >
                      Restore original brief
                    </button>
                  )}
                  {proposed && (
                    <div className="stack">
                      <label>
                        Proposed formatting
                        <textarea readOnly rows={10} value={proposed} />
                      </label>
                      <div className="row">
                        <button
                          onClick={() => {
                            remember(config.brief)
                            patch({ brief: proposed })
                            propose('')
                          }}
                        >
                          Apply after review
                        </button>
                        <button onClick={() => propose('')}>Discard</button>
                      </div>
                    </div>
                  )}
                </>
              )}
              {config.mode !== 'form' && (
                <label className="row">
                  <input
                    type="checkbox"
                    checked={config.collects}
                    onChange={(e) => patch({ collects: e.target.checked })}
                  />
                  Collect submissions on this page
                </label>
              )}
              {config.collects && (
                <div className="split">
                  <label>
                    Deadline
                    <DueInput
                      value={config.deadlineAt}
                      zone={config.zone}
                      change={(deadlineAt) => patch({ deadlineAt })}
                    />
                  </label>
                  <label>
                    Time zone
                    <select value={config.zone} onChange={(e) => patch({ zone: e.target.value })}>
                      {[
                        ...new Set(['Asia/Kolkata', 'UTC', ...Intl.supportedValuesOf('timeZone')]),
                      ].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </section>
          )}
          {step === 1 && (
            <>
              <section className="panel stack">
                <div>
                  <h2>Submission fields</h2>
                  <p>Choose what candidates can submit and which fields they must fill in.</p>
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
                          {titles[k]}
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
                {expanded && (
                  <small>
                    ZIP upload is unavailable in this release. Require a repository, site, demo or
                    document.
                  </small>
                )}
                {config.fields.email !== 'required' && (
                  <small className="warn">
                    Duplicate detection is limited for entries without an email.
                  </small>
                )}
                <details className="questions" open={qs.length > 0 || undefined}>
                  <summary className="row">
                    <MessageSquarePlus />
                    Custom questions ({qs.length}) <span className="push">Edit questions</span>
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
              <h2>Manual review rubric</h2>
              <p>Only the reviewer can see these criteria. Maximum scores must total 100.</p>
              <div className="row">
                <button onClick={() => patch({ rubric })}>Frigga template</button>
                <button
                  onClick={() =>
                    patch({ rubric: [{ label: 'Technical review', id: 'c0', max: 100 }] })
                  }
                >
                  Single score
                </button>
              </div>
              {rs.map((r, i) => (
                <div key={r.id} className="row">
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
                    title="Remove criterion"
                    onClick={() => patch({ rubric: rs.filter((v) => v !== r) })}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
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
                <b className="push">Total {total} / 100</b>
              </div>
            </section>
          )}
          {step === 3 && (
            <>
              <p className="notice">
                Candidate preview · Publishing locks the form and rubric. You can still change the
                deadline.
              </p>
              <CandidateForm
                preview
                config={{
                  ...config,
                  slug: source?.id ?? '',
                  serverNow: new Date().toISOString(),
                  briefFile: filename,
                }}
              />
            </>
          )}
          <Alert>{message}</Alert>
          <div className="row wrap">
            {step > 0 && (
              <button onClick={() => change(validSteps[validSteps.indexOf(step) - 1])}>Back</button>
            )}
            {step < 3 && nextBlocked && blockerMessage && (
              <small className="step-hint" role="status">
                {blockerMessage}
              </small>
            )}
            {step === 3 ? (
              <button className="primary push" disabled={pending} onClick={() => save(true)}>
                Publish link <ArrowRight />
              </button>
            ) : (
              <button
                className="primary push"
                disabled={nextBlocked}
                title={nextBlocked ? blockerMessage : undefined}
                aria-label={step === 2 || !config.collects ? 'Preview assignment' : 'Continue'}
                onClick={() => change(validSteps[validSteps.indexOf(step) + 1])}
              >
                {step === 2 || !config.collects ? (
                  <>
                    <Eye />
                    Preview
                  </>
                ) : step === 1 ? (
                  'Review settings'
                ) : (
                  'Continue'
                )}{' '}
                <ArrowRight />
              </button>
            )}
          </div>
        </div>
        {step !== 3 && <LivePreview config={config} />}
      </div>
      {published && <Share a={published} close={() => go('/assignments')} />}
    </main>
  )
}
