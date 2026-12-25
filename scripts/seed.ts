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
    'Software Developer Intern',
    'Frontend Engineer',
    'Backend Engineer',
    'Platform Engineer',
    'Data Engineer',
    'Mobile Developer',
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
    const n = [12, 8, 0, 4, 6, 0][i],
      done = [5, 6, 0, 1, 6, 0][i]
    const a = {
      ...fresh(),
      draftStep: i === 2 ? 1 : 0,
      _id: crypto.randomUUID(),
      ownerId,
      title,
      version: 1,
      writeSeq: 0,
      updatedAt: new Date(Date.now() - i * 3600000),
      fields: {
        ...fresh().fields,
        summary: 'optional' as const,
        phone: 'optional' as const,
        college: 'optional' as const,
        stack: 'optional' as const,
      },
      mode: 'structured' as const,
      brief:
        '## ' +
        title +
        ' challenge\nBuild a useful project and share your work for review.\n\n## Deliverables\n- Public GitHub repository with a README\n- Clear installation instructions and tests\n- Optional deployment link and supporting documents',
      deadlineAt: new Date(Date.now() + [3, 5, 6, 10, -4, 8][i] * 86400000).toISOString(),
      ...(n ? { slug: crypto.randomUUID() } : {}),
    }
    await db.tasks.insertOne(a)
    for (let j = 0; j < n; j++) {
      const sid = crypto.randomUUID(),
        rid = crypto.randomUUID(),
        dt = new Date(Date.now() - (j + 1) * 3400000 - i * 360000 - (i === 4 ? 5 : 0) * 86400000)
      const index = (j + 5 * i) % names.length
      const name = names[index],
        email = name.toLowerCase().replace(' ', '.') + '@example.test',
        state =
          j >= n - done
            ? ('Reviewed' as const)
            : j === 1
              ? ('In review' as const)
              : ('Unreviewed' as const)
      const revised = i === 0 && j === 0
      await db.entries.insertOne({
        _id: sid,
        assignmentId: a._id,
        email,
        emailNorm: email,
        title: projects[index],
        name,
        editDigest: secret(),
        firstSavedAt: dt,
        updatedAt: revised ? new Date(dt.getTime() + 60000) : dt,
        reviewState: state,
        currentNo: revised ? 2 : 1,
        hasRepo: true,
        createRequestId: crypto.randomUUID(),
      })
      const original = {
        _id: rid,
        submissionId: sid,
        no: 1,
        acceptedAt: dt.toISOString(),
        fields: {
          title: projects[index],
          name,
          email,
          college: 'Riverside Institute of Technology',
          phone: '+1 202 555 01' + String(index).padStart(2, '0'),
          stack: 'React, Express, MongoDB',
          summary: 'A team task planner built with React and Express.',
          repository: fixtureUrl,
        },
        repo: { ...fixturePin, observedAt: dt.toISOString() },
        documents: [],
        answers: {},
        contentDigest: 'sample',
        payloadDigest: 'sample',
        requestId: crypto.randomUUID(),
      }
      await db.revisions.insertOne(original)
      if (revised) {
        await db.revisions.insertOne({
          ...original,
          _id: crypto.randomUUID(),
          no: 2,
          requestId: crypto.randomUUID(),
          acceptedAt: new Date(dt.getTime() + 60000).toISOString(),
          fields: { ...original.fields, summary: 'A shared task board for small teams.' },
        })
      }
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
