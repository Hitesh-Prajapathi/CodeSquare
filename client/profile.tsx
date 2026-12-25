import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FileDown, FileSpreadsheet, GitCommitHorizontal } from 'lucide-react'
import { type Revision, type Config, titles, keys } from '../shared/contracts'
import { useQuery, Dialog, Busy, Badge, External, display, base } from './ui'
import { Spinner } from './visual'
import './styles/profile.css'

export function ExportButton({ assignment }: { assignment: string }) {
  const [busy, set] = useState(false),
    [error, fail] = useState('')
  return (
    <div className="download-sheet">
      <button
        disabled={busy}
        onClick={async () => {
          set(true)
          fail('')
          try {
            const response = await fetch(base + '/assignments/' + assignment + '/submissions.xlsx')
            if (!response.ok || !response.headers.get('Content-Type')?.includes('spreadsheetml'))
              throw Error()
            const href = URL.createObjectURL(await response.blob())
            const a = document.createElement('a')
            a.href = href
            a.download =
              response.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] ??
              'submissions.xlsx'
            a.click()
            setTimeout(() => URL.revokeObjectURL(href), 30000)
          } catch {
            fail('Export failed. Please retry.')
          } finally {
            set(false)
          }
        }}
      >
        {busy ? <Spinner /> : <FileSpreadsheet />}Export XLSX
      </button>
      {error && <small role="alert">{error}</small>}
    </div>
  )
}
type ProfileData = {
  title: string
  zone: string
  first: string
  state: string
  questions: Config['questions']
  history: Revision[]
}
export function Profile({
  id,
  close,
  state,
  next,
}: {
  id: string
  close: () => void
  state: object
  next: () => void
}) {
  const q = useQuery<ProfileData>('/submissions/' + id + '/profile')
  const [index, select] = useState(0)
  const a = q.data,
    r = a?.history[index],
    latest = a?.history[0]
  return (
    <Dialog title="Submission details" close={close}>
      {a && r && latest ? (
        <div className="candidate-profile">
          <div className="row">
            <span className="avatar">
              {(r.fields.name ?? 'ID')
                .split(' ')
                .map((s) => s[0])
                .join('')
                .slice(0, 2)}
            </span>
            <div>
              <h3>{r.fields.name || id.slice(0, 8)}</h3>
              <small>{a.title}</small>
            </div>
            <div className="push">
              <Badge text={a.state} />
            </div>
          </div>
          <div className="profile-stats">
            <div>
              <small>First submitted</small>
              {display(a.first, a.zone)}
            </div>
            <div>
              <small>Last saved</small>
              {display(latest.acceptedAt, a.zone)}
            </div>
            <div>
              <small>Revisions</small>
              {latest.no - 1}
            </div>
          </div>
          {a.history.length > 1 && (
            <div className="revision-list row">
              {a.history.map((v, i) => (
                <button key={v.id} onClick={() => select(i)} aria-pressed={index === i}>
                  v{v.no}
                  {i === 0 ? ' · Current' : ''}
                </button>
              ))}
            </div>
          )}
          <dl>
            {keys.map((k) => {
              const v = r.fields[k]
              if (!v || k === 'name') return null
              return (
                <div key={k}>
                  <dt>{titles[k]}</dt>
                  <dd>
                    {['site', 'repository', 'profile', 'demo'].includes(k) ? (
                      <External href={v}>{v}</External>
                    ) : (
                      v
                    )}
                  </dd>
                </div>
              )
            })}
            {r.repo && (
              <div>
                <dt>Submitted commit</dt>
                <dd className="row">
                  <GitCommitHorizontal />
                  {r.repo.branch} · {r.repo.sha.slice(0, 8)}
                </dd>
              </div>
            )}
            {a.questions.map((k) => (
              <div key={k.id}>
                <dt>{k.label}</dt>
                <dd>{r.answers[k.id] || 'No response'}</dd>
              </div>
            ))}
            {r.documents.map((d, i) => (
              <div key={i}>
                <dt>{d.title}</dt>
                <dd>
                  {d.url ? (
                    <External href={d.url}>{d.url}</External>
                  ) : (
                    <a className="ext" href={base + '/revisions/' + r.id + '/assets/' + d.assetId}>
                      <FileDown />
                      {d.filename}
                    </a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <div className="row foot">
            <small>
              v{r.no} · {display(r.acceptedAt, a.zone)}
            </small>
            <Link
              className="button primary push"
              state={state}
              onClick={next}
              to={'/review/' + id + '/r/' + r.no}
            >
              {r.repo ? 'Review code' : 'Review submission'}
              <ArrowRight />
            </Link>
          </div>
        </div>
      ) : (
        <Busy {...q} />
      )}
    </Dialog>
  )
}
