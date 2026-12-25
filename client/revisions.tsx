import { useState } from 'react'
import { ArrowRight, GitCommitHorizontal, History } from 'lucide-react'
import { titles, keys, type Assignment, type Revision } from '../shared/contracts'
import { Busy, Dialog, useQuery } from './ui'

type Difference = { label: string; previous?: string; current?: string }

function differences(before: Revision, after: Revision, task: Assignment) {
  const list: Difference[] = []
  function compare(label: string, previous?: string, current?: string) {
    if (previous !== current) list.push({ label, previous, current })
  }
  for (const key of keys) compare(titles[key], before.fields[key], after.fields[key])
  for (const question of task.questions)
    compare(question.label, before.answers[question.id], after.answers[question.id])
  compare('Submitted commit', before.repo?.sha, after.repo?.sha)
  const documents = (r: Revision) =>
    r.documents.map((d) => d.title + ' · ' + (d.url || d.filename)).join('\n')
  if (JSON.stringify(before.documents) !== JSON.stringify(after.documents)) {
    const sameNames = documents(before) === documents(after)
    list.push({
      label: sameNames ? 'Supporting document replaced' : 'Supporting documents',
      previous: documents(before),
      current: documents(after),
    })
  }
  return list
}

export function Compare({
  previousId,
  item,
  assignment,
  open,
}: {
  previousId: string
  item: Revision
  assignment: Assignment
  open: (n: number) => void
}) {
  const q = useQuery<Revision>('/revisions/' + previousId)
  const [visible, toggle] = useState(false)
  if (!q.data) return <Busy {...q} />
  const previous = q.data
  const changes = differences(previous, item, assignment)
  const unchanged = !!item.repo && item.repo.sha === previous.repo?.sha
  return (
    <section className="differences stack">
      <strong>Updated in revision {item.no}</strong>
      <p>
        {changes.length
          ? 'Changed ' + changes.map((x) => x.label.toLowerCase()).join(', ') + '.'
          : 'No submitted fields changed.'}{' '}
        {unchanged && 'The submitted commit is unchanged.'}
      </p>
      <button className="text" onClick={() => toggle(true)}>
        Compare revisions <ArrowRight />
      </button>
      {visible && (
        <Dialog title="Compare revisions" close={() => toggle(false)}>
          <div className="stack">
            <div className="row wrap">
              <strong>{item.fields.title || assignment.title}</strong>
              {item.fields.name}
            </div>
            {changes.map(({ label, previous: old, current }, i) => (
              <div className="stack compact" key={i}>
                <div className="caption">{label}</div>
                <div className="diff old">
                  <b>−</b>
                  <code>{old || 'Empty'}</code>
                  <small>v{previous.no}</small>
                </div>
                <div className="diff new">
                  <b>+</b>
                  <code>{current || 'Empty'}</code>
                  <small>v{item.no}</small>
                </div>
              </div>
            ))}
            {unchanged && (
              <small className="row">
                <GitCommitHorizontal />
                Commit {item.repo?.sha.slice(0, 7)} stayed the same.
              </small>
            )}
            <div className="row wrap">
              <button onClick={() => open(previous.no)}>
                <History />
                Open revision {previous.no}
              </button>
              <button className="primary push" onClick={() => toggle(false)}>
                Review revision {item.no}
                <ArrowRight />
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  )
}
