import { fresh } from '../shared/contracts'
import { type Database, secret } from '../server/core'
import { fixturePin, fixtureUrl } from '../server/github'
import { blankReview } from '../server/reviews'
export async function seed(db: Database, ownerId: string) {
  const names = [
    'Asha Rao',
    'Dev Patel',
    'Maya Thomas',
    'Arjun Kumar',
    'Neha Verma',
    'Esha Singh',
    'Ishan Das',
    'Priya Nair',
    'Sahil Gupta',
    'Rina Roy',
    'Anya Shenoy',
    'Tara Roy',
  ]
  const items = [
    'Full-stack engineering',
    'Frontend development',
    'Backend engineering',
    'Data engineering',
    'Platform engineering',
    'Mobile development',
  ]
  for (const [i, title] of items.entries()) {
    const projects = [
      'Orbit',
      'Taskflow',
      'Keepsake',
      'Finboard',
      'EventSync',
      'Relay',
      'Pulse',
      'Stride',
      'Atlas',
      'Horizon',
      'Echo',
      'Trail',
    ]
    const n = [12, 8, 0, 6, 4, 0][i],
      done = [5, 6, 0, 6, 1, 0][i]
    const a = {
      ...fresh(),
      draftStep: i === 2 ? 1 : 0,
      _id: crypto.randomUUID(),
      ownerId,
      title,
      version: 1,
      writeSeq: 0,
      updatedAt: new Date(Date.now() - i * 3600000),
      mode: 'structured' as const,
      brief:
        '## ' +
        title +
        ' challenge\nBuild a useful project and share your work for review.\n\n## Deliverables\n- Public GitHub repository with a README\n- Clear installation instructions and tests\n- Optional deployment link and supporting documents',
      deadlineAt: new Date(Date.now() + [4, 2, 6, -4, 7, 8][i] * 86400000).toISOString(),
      ...(n ? { slug: crypto.randomUUID() } : {}),
    }
    await db.tasks.insertOne(a)
    for (let j = 0; j < n; j++) {
      const sid = crypto.randomUUID(),
        rid = crypto.randomUUID(),
        dt = new Date(Date.now() - (j + 1) * 3400000 - (i === 3 ? 5 : 0) * 86400000)
      const name = names[j],
        email = name.toLowerCase().replace(' ', '.') + '@example.test',
        state =
          j >= n - done
            ? ('Reviewed' as const)
            : j === 1
              ? ('In review' as const)
              : ('Unreviewed' as const)
      await db.entries.insertOne({
        _id: sid,
        assignmentId: a._id,
        email,
        emailNorm: email,
        title: projects[j],
        name,
        editDigest: secret(),
        firstSavedAt: dt,
        updatedAt: dt,
        reviewState: state,
        currentNo: 1,
        hasRepo: true,
        createRequestId: crypto.randomUUID(),
      })
      await db.revisions.insertOne({
        _id: rid,
        submissionId: sid,
        no: 1,
        acceptedAt: dt.toISOString(),
        fields: {
          title: projects[j],
          name,
          email,
          summary: 'A team task planner built with React and Express.',
          repository: fixtureUrl,
        },
        repo: { ...fixturePin, observedAt: dt.toISOString() },
        documents: [],
        answers: {},
        contentDigest: 'sample',
        payloadDigest: 'sample',
        requestId: crypto.randomUUID(),
      })
      if (state !== 'Unreviewed')
        await db.reviews.insertOne({
          ...blankReview(),
          _id: rid,
          ownerId,
          updatedAt: dt,
          version: 1,
          state,
          scores:
            state === 'Reviewed'
              ? Object.fromEntries(a.rubric.map((c) => [c.id, c.max - 1]))
              : { c0: 18 },
        })
    }
  }
}
