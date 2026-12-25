import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import type { Server } from 'node:http'
import { temporary } from '../scripts/database'
import { owner, app } from '../server/app'
import { GitHub, fixtureUrl, fixturePin, repository } from '../server/github'
import { secret } from '../server/core'
import { fresh, presets, ready, type Config } from '../shared/contracts'
let ctx: Awaited<ReturnType<typeof temporary>>,
  server: Server,
  base: string,
  cookie = ''
const email = 'owner@example.test',
  password = 'only-for-test-owner'
const key = secret()
const proof = { 'X-Edit-Key': key }
const headers = () => ({ ...proof, 'Idempotency-Key': crypto.randomUUID() })
const sample = {
  fields: { name: 'Asha', email: 'ASHA@example.test', repository: fixtureUrl },
  documents: [],
  answers: {},
  pinPolicy: 'resolve',
}
function config(): Config {
  return {
    ...fresh(),
    fields: { ...presets.Quick },
    title: 'QA',
    deadlineAt: new Date(Date.now() + 3600000).toISOString(),
  }
}
async function send(
  method: string,
  path: string,
  body?: any,
  h: Record<string, string> = {},
  session = cookie,
) {
  const form = body instanceof FormData
  const r = await fetch(base + path, {
    method,
    headers: {
      'X-CodeSquare': '1',
      cookie: session,
      ...(!form && body ? { 'Content-Type': 'application/json' } : {}),
      ...h,
    },
    body: form ? body : JSON.stringify(body),
  })
  const data = r.headers.get('content-type')?.includes('json')
    ? ((await r.json()) as any)
    : await r.text()
  return { status: r.status, data, token: r.headers.get('set-cookie')?.split(';')[0] ?? '' }
}
async function ok(method: string, path: string, body?: any, h: Record<string, string> = {}) {
  const res = await send(method, path, body, h)
  assert.ok(res.status < 300, path + ' ' + JSON.stringify(res.data).slice(0, 280))
  return res.data
}
async function publish(c = config()) {
  const draft = await ok('POST', '/assignments', { config: c })
  return ok('POST', '/assignments/' + draft.id + '/publish', { expectedVersion: 1 })
}
before(async () => {
  ctx = await temporary()
  await owner(ctx.db, email, password)
  server = app(ctx.db, true).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  base = 'http://127.0.0.1:' + address.port + '/api/v1'
  const login = await send('POST', '/session', { email, password })
  assert.equal(login.status, 200)
  cookie = login.token
})
after(async () => {
  server?.close()
  await ctx?.close()
})
test('owner login, unauthenticated access, other owner isolation', async () => {
  assert.equal((await send('POST', '/session', { email, password: 'wrong' })).status, 401)
  assert.equal((await send('GET', '/assignments', undefined, {}, '')).status, 401)
  const task = await publish()
  await owner(ctx.db, 'second@example.test', password)
  const second = await send('POST', '/session', { email: 'second@example.test', password }, {}, '')
  assert.equal(
    (await send('GET', '/assignments/' + task.id, undefined, {}, second.token)).status,
    404,
  )
  assert.equal(
    (await send('GET', '/assignments/' + task.id + '/submissions', undefined, {}, second.token))
      .status,
    404,
  )
})
test('draft validation and published configuration isolation', async () => {
  const a = config()
  a.fields.repository = 'optional'
  assert.match(ready(a, false)!, /deliverable/)
  const t = await publish()
  const pub = await ok('GET', '/public/' + t.slug)
  assert.ok(!('rubric' in pub) && !('ownerId' in pub))
  assert.equal(
    (await ok('POST', '/assignments/' + t.id + '/publish', { expectedVersion: 1 })).slug,
    t.slug,
  )
  assert.equal(
    (await send('PATCH', '/assignments/' + t.id, { config: a, expectedVersion: 2 })).status,
    409,
  )
  const copy = await ok('POST', '/assignments/' + t.id + '/reuse')
  assert.equal(copy.slug, undefined)
  assert.equal(copy.deadlineAt, null)
  await ok('DELETE', '/assignments/' + copy.id)
})
test('candidate cannot send hidden fields, unknown answers or marks', async () => {
  const t = await publish()
  for (const change of [
    { scores: {} },
    { fields: { ...sample.fields, phone: '123' } },
    { answers: { q2: 'no' } },
  ]) {
    const r = await send(
      'POST',
      '/public/' + t.slug + '/submissions',
      { ...sample, ...change },
      headers(),
    )
    assert.equal(r.status, 422)
  }
})
test('reject invalid GitHub roots, preview large/binary files, evidence and history', async () => {
  for (const bad of [
    'https://example.org/name/repo',
    'https://github.com/abc/repo/tree/main',
    'http://github.com/a/b',
    'https://github.com/a/..',
  ])
    assert.throws(() => repository(bad))
  const g = new GitHub(true)
  const p = await g.pin(fixtureUrl)
  assert.equal((await g.tree(p)).files.filter((f) => f.reason).length, 2)
  assert.match((await g.file(p, 'server/routes/tasks.ts')).text!, /router/)
  assert.match((await g.file(p, 'fixtures/export.json')).reason!, /512/)
  assert.ok((await g.evidence(p)).rows.some((e) => e.label.includes('express')))
  assert.equal((await g.history(p, 1))[0].sha, p.sha)
})
test('two creates, unique email constraint, same-key retry and invalid proof', async () => {
  const t = await publish(),
    url = '/public/' + t.slug + '/submissions'
  const keys = [headers(), headers()]
  const results = await Promise.all(keys.map((h) => send('POST', url, sample, h)))
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409])
  const i = results.findIndex((r) => r.status === 201)
  const r = await ok('POST', url, sample, keys[i])
  assert.equal(r.id, results[i].data.id)
  assert.equal(
    (await send('POST', url, { ...sample, fields: { ...sample.fields, name: 'Changed' } }, keys[i]))
      .status,
    409,
  )
  assert.equal(
    (await send('GET', '/entries/' + r.submissionId, undefined, { 'X-Edit-Key': secret() })).status,
    404,
  )
  assert.equal(await ctx.db.entries.countDocuments({ assignmentId: t.id }), 1)
  assert.equal(await ctx.db.revisions.countDocuments({ submissionId: r.submissionId }), 1)
})
test('concurrent updates commit one revision, retain the pin and reject stale writes', async () => {
  const t = await publish(),
    r = await ok('POST', '/public/' + t.slug + '/submissions', sample, headers())
  const url = '/entries/' + r.submissionId
  const update = { ...sample, expectedNo: 1, pinPolicy: 'keep' }
  assert.equal((await ok('PUT', url, update, headers())).no, 1)
  const results = await Promise.all(
    ['Dev', 'Maya'].map((name) =>
      send('PUT', url, { ...update, fields: { ...sample.fields, name } }, headers()),
    ),
  )
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
  const { entry } = await ok('GET', url, undefined, proof)
  assert.equal(entry.no, 2)
  assert.equal(entry.repo.sha, fixturePin.sha)
  assert.equal(await ctx.db.revisions.countDocuments({ submissionId: r.submissionId }), 2)
  assert.equal(
    (
      await send(
        'PUT',
        url,
        { ...update, expectedNo: 2, pinPolicy: 'refresh', expectedSha: 'wrong' },
        headers(),
      )
    ).status,
    409,
  )
})
test('closure rejects reads and writes, extension restores original key', async () => {
  const t = await publish(),
    pub = '/public/' + t.slug
  const r = await ok('POST', pub + '/submissions', sample, headers())
  const edit = '/entries/' + r.submissionId,
    deadline = '/assignments/' + t.id + '/deadline'
  const closed = await ok('PATCH', deadline, {
    deadlineAt: new Date(Date.now() - 1000).toISOString(),
    expectedVersion: t.version,
    confirm: true,
  })
  assert.equal((await send('GET', pub)).status, 410)
  assert.equal((await send('GET', edit, undefined, proof)).status, 410)
  assert.equal((await send('PUT', edit, sample, headers())).status, 410)
  assert.equal((await send('POST', pub + '/submissions', sample, headers())).status, 410)
  await ok('PATCH', deadline, {
    deadlineAt: config().deadlineAt,
    expectedVersion: closed.version,
    confirm: false,
  })
  assert.equal((await ok('GET', edit, undefined, proof)).entry.id, r.id)
})
test('file upload checks, authorised reads, link replacement and immutable historical asset', async () => {
  const t = await publish({ ...config(), fields: { documents: 'required' } })
  const url = '/public/' + t.slug + '/submissions'
  function form(text: string) {
    const f = new FormData()
    f.set(
      'manifest',
      JSON.stringify({
        fields: {},
        documents: [{ title: 'Report', part: 'file0' }],
        answers: {},
        pinPolicy: 'remove',
      }),
    )
    f.set('file0', new Blob([text], { type: 'application/pdf' }), 'test.pdf')
    return f
  }
  assert.equal((await send('POST', url, form('bad'), headers())).status, 415)
  const pdf = '%PDF-1.4\n% test\n%%EOF'
  const r = await ok('POST', url, form(pdf), headers())
  const file = r.documents[0].assetId
  assert.equal(
    await ok('GET', '/entries/' + r.submissionId + '/assets/' + file, undefined, proof),
    pdf,
  )
  const replacement = {
    fields: {},
    answers: {},
    pinPolicy: 'remove',
    documents: [{ title: 'Link', url: 'https://example.org' }],
  }
  await ok('PUT', '/entries/' + r.submissionId, { ...replacement, expectedNo: 1 }, headers())
  assert.equal(
    (await send('GET', '/entries/' + r.submissionId + '/assets/' + file, undefined, proof)).status,
    404,
  )
  assert.equal(await ok('GET', '/revisions/' + r.id + '/assets/' + file), pdf)
  await ok('POST', url, replacement, headers())
  assert.equal(await ctx.db.entries.countDocuments({ assignmentId: t.id }), 2)
})
test('manual review requires all scores, preserves explicit zero, resets on edits', async () => {
  const t = await publish(),
    r = await ok('POST', '/public/' + t.slug + '/submissions', sample, headers())
  const path = '/revisions/' + r.id + '/review'
  const initial = { scores: { c0: 26 }, notes: [], feedback: '', expectedVersion: 0 }
  assert.equal((await send('PUT', path, initial)).status, 422)
  const draft = await ok('PUT', path, { ...initial, scores: { c0: 0 } })
  assert.equal(draft.state, 'In review')
  assert.equal(
    (await send('POST', path + '/complete', { ...initial, scores: {}, expectedVersion: 1 })).status,
    422,
  )
  const completed = {
    ...initial,
    scores: Object.fromEntries(t.rubric.map((c: any) => [c.id, 0])),
    expectedVersion: 1,
  }
  assert.equal((await ok('POST', path + '/complete', completed)).earned, 0)
  const list = '/assignments/' + t.id + '/submissions'
  assert.equal((await ok('GET', list)).rows[0].reviewState, 'Reviewed')
  const next = await ok(
    'PUT',
    '/entries/' + r.submissionId,
    { ...sample, fields: { ...sample.fields, name: 'Asha Rao' }, expectedNo: 1, pinPolicy: 'keep' },
    headers(),
  )
  assert.equal((await ok('GET', list)).rows[0].reviewState, 'Unreviewed')
  assert.equal((await ok('GET', path)).state, 'Reviewed')
  assert.equal((await send('POST', path + '/reopen', { expectedVersion: 2 })).status, 409)
  assert.equal((await ok('GET', '/revisions/' + next.id + '/review')).state, 'Unreviewed')
})
test('GitHub adapter pins tree, file and history requests and reports inaccessible resources', async (t) => {
  const root = 'https://api.github.com/repos/example/project'
  const calls: string[] = []
  const replies = new Map<string, unknown>([
    ['', { private: false, visibility: 'public', id: 99, default_branch: 'production' }],
    ['/commits/production', { sha: 'commitA', commit: { tree: { sha: 'treeA' } } }],
    [
      '/git/trees/treeA?recursive=1',
      { truncated: false, tree: [{ path: 'README.md', type: 'blob', size: 10 }] },
    ],
    [
      '/contents/README.md?ref=commitA',
      { encoding: 'base64', size: 5, content: Buffer.from('Hello').toString('base64') },
    ],
    [
      '/commits?sha=commitA&per_page=20&page=1',
      [
        {
          sha: 'commitA',
          commit: { message: 'Add README', author: { date: '2001-01-01', name: 'Dev' } },
        },
      ],
    ],
  ])
  t.mock.method(globalThis, 'fetch', async (input: string) => {
    calls.push(input)
    const value = replies.get(input.slice(root.length))
    if (!value) return new Response(null, { status: 404 })
    return Response.json(value)
  })
  const g = new GitHub()
  const pin = await g.pin('https://github.com/example/project.git')
  assert.equal(pin.sha, 'commitA')
  assert.equal(pin.branch, 'production')
  assert.equal((await g.file(pin, 'README.md')).text, 'Hello')
  assert.equal((await g.history(pin, 1))[0].sha, pin.sha)
  assert.ok(!calls.some((c) => c.includes('/branches')))
  const tip = '9'.repeat(40)
  replies.set('/branches?per_page=100&page=1', [{ name: 'feature/view', commit: { sha: tip } }])
  replies.set('/commits/' + tip, { sha: tip, commit: { tree: { sha: 'treeB' } } })
  replies.set('/git/trees/treeB?recursive=1', {
    truncated: false,
    tree: [{ path: 'view.js', type: 'blob', size: 123 }],
  })
  replies.set('/commits?sha=' + tip + '&per_page=20&page=1', [
    {
      sha: tip,
      parents: [{ sha: 'commitA' }, { sha: 'commitB' }],
      commit: { message: 'Merge feature', author: { name: 'Developer', date: '2001-01-01' } },
    },
  ])
  const alt = await g.explore(pin, 1, tip)
  assert.equal(alt.branch, 'feature/view')
  assert.equal((await g.tree(alt)).files[0].path, 'view.js')
  assert.deepEqual((await g.history(alt, 1))[0].parents, ['commitA', 'commitB'])
  assert.ok(calls.every((c) => c.startsWith(root)))
  replies.clear()
  await assert.rejects(() => g.file(pin, 'README.md'), /public access/)
})
test('brief only, rejected intake and protected formatter fallback', async () => {
  const t = await publish({
    ...config(),
    mode: 'structured',
    brief: '## Frontend task',
    collects: false,
    deadlineAt: null,
  })
  const url = '/public/' + t.slug
  assert.equal((await ok('GET', url)).brief, '## Frontend task')
  assert.equal((await send('POST', url + '/submissions', sample, headers())).status, 404)
  assert.equal((await send('POST', '/format', { text: 'Private brief' }, {}, '')).status, 401)
})
test('an owner closing intake during a pending GitHub call prevents final acceptance', async (t) => {
  const a = await publish()
  const original = GitHub.prototype.pin
  t.mock.method(GitHub.prototype, 'pin', async function (this: GitHub, url: string) {
    await ok('PATCH', '/assignments/' + a.id + '/deadline', {
      deadlineAt: new Date(Date.now() - 1000).toISOString(),
      expectedVersion: a.version,
      confirm: true,
    })
    return original.call(this, url)
  })
  const r = await send('POST', '/public/' + a.slug + '/submissions', sample, headers())
  assert.equal(r.status, 410)
  assert.equal(await ctx.db.entries.countDocuments({ assignmentId: a.id }), 0)
})
test('structured formatting is explicitly requested and schema checked', async (t) => {
  const { format } = await import('../server/format')
  const key = process.env.FORMAT_API_KEY,
    model = process.env.FORMAT_MODEL
  process.env.FORMAT_API_KEY = 'fixture'
  process.env.FORMAT_MODEL = 'fixture'
  let received = ''
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      choices: [
        {
          message: {
            content: JSON.stringify({
              sections: [{ heading: 'Deliverables', items: ['Test report'] }],
            }),
          },
        },
      ],
    }),
  )
  try {
    await format(
      { body: { text: 'Test report' } } as any,
      { json: (val: { text: string }) => (received = val.text) } as any,
    )
    assert.equal(received, '## Deliverables\n\n- Test report')
    await assert.rejects(() =>
      format({ body: { text: 'Test report', candidateEmail: 'sample' } } as any, {} as any),
    )
  } finally {
    if (key) process.env.FORMAT_API_KEY = key
    else delete process.env.FORMAT_API_KEY
    if (model) process.env.FORMAT_MODEL = model
    else delete process.env.FORMAT_MODEL
  }
})

test('draft step survives saving, resets on reuse, and stays private after publish', async () => {
  const draft = await ok('POST', '/assignments', { config: config(), draftStep: 2 })
  assert.equal((await ok('GET', '/assignments/' + draft.id)).draftStep, 2)
  const clone = await ok('POST', '/assignments/' + draft.id + '/reuse')
  assert.equal(clone.draftStep, 0)
  const live = await ok('POST', '/assignments/' + draft.id + '/publish', { expectedVersion: 1 })
  assert.equal((await ok('GET', '/public/' + live.slug)).draftStep, undefined)
  assert.equal((await send('POST', '/assignments', { config: config(), draftStep: 4 })).status, 422)
})

test('queue reports complete status counts across search results, pages and sort direction', async () => {
  const live = await publish()
  const path = '/assignments/' + live.id + '/submissions'
  for (const who of ['Hana', 'Ash', 'Ria']) {
    const fields = { ...sample.fields, name: who, email: who + '@example.test' }
    await ok('POST', '/public/' + live.slug + '/submissions', { ...sample, fields }, headers())
  }
  const all = await ok('GET', path + '?limit=2')
  assert.deepEqual(all.counts, { Unreviewed: 3 })
  assert.equal(all.rows.length, 2)
  assert.equal(all.all, 3)
  const second = await ok('GET', path + '?limit=2&page=2')
  assert.equal(second.rows.length, 1)
  const first = await ok('GET', path + '?limit=1&order=oldest')
  assert.equal(first.rows[0].id, second.rows[0].id)
  const search = await ok('GET', path + '?q=hana')
  assert.equal(search.total, 1)
  assert.equal(search.counts.Unreviewed, 3)
  assert.equal((await ok('GET', path + '?state=Reviewed')).total, 0)
  assert.equal((await send('GET', path + '?limit=0')).status, 422)
  assert.equal((await send('GET', path + '?order=bad')).status, 422)
})

test('owner-wide queue includes only unfinished work from owned assignments', async () => {
  const first = await publish({ ...config(), title: 'Developer' })
  const second = await publish({ ...config(), title: 'QA engineer' })
  const fields = { ...sample.fields, name: 'QueueCheck' }
  const v = await ok(
    'POST',
    '/public/' + first.slug + '/submissions',
    { ...sample, fields },
    headers(),
  )
  await ok('POST', '/public/' + second.slug + '/submissions', { ...sample, fields }, headers())
  const path = '/review-queue?q=QueueCheck'
  const data = await ok('GET', path)
  assert.equal(data.total, 2)
  assert.deepEqual(
    data.rows.map((r: any) => r.assignment),
    ['QA engineer', 'Developer'],
  )
  assert.equal(data.rows[0].editDigest, undefined)
  assert.equal((await send('GET', path, undefined, {}, '')).status, 401)
  const other = await send('POST', '/session', { email: 'second@example.test', password }, {}, '')
  assert.equal((await send('GET', path, undefined, {}, other.token)).data.all, 0)
  const scores = Object.fromEntries(first.rubric.map((c: { id: string }) => [c.id, 0]))
  await ok('POST', '/revisions/' + v.id + '/review/complete', {
    notes: [],
    scores,
    feedback: '',
    expectedVersion: 0,
  })
  assert.equal((await ok('GET', path)).total, 1)
  assert.equal((await send('GET', path + '&state=Reviewed')).status, 422)
})

test('next review walks all open entries in order, wraps and rejects a foreign cursor', async () => {
  const task = await publish()
  for (const name of ['Rae', 'Lea', 'Ana']) {
    const fields = { ...sample.fields, name, email: name + '@example.test' }
    await ok('POST', '/public/' + task.slug + '/submissions', { ...sample, fields }, headers())
  }
  // Force equal timestamps so the implementation has to use the ID tiebreaker.
  await ctx.db.entries.updateMany({ assignmentId: task.id }, { $set: { updatedAt: new Date() } })
  const ids = (
    await ctx.db.entries
      .find({ reviewState: { $ne: 'Reviewed' } })
      .sort({ updatedAt: -1, _id: -1 })
      .toArray()
  ).map((e) => e._id)
  const path = '/review-queue/next/'
  for (const [index, id] of ids.entries()) {
    const { next } = await ok('GET', path + id)
    assert.equal(next.id, ids[(index + 1) % ids.length])
    assert.deepEqual(Object.keys(next).sort(), ['currentNo', 'id'])
  }
  const other = await send('POST', '/session', { email: 'second@example.test', password }, {}, '')
  assert.equal((await send('GET', path + ids[0], undefined, {}, other.token)).status, 404)
})

test('profile and workbook contain saved revisions across the whole assignment and no credentials', async (t) => {
  const { default: Excel } = await import('exceljs')
  const a = await publish({
    ...config(),
    questions: [{ id: 'what', label: 'What did you test?', required: false }],
  })
  const url = '/public/' + a.slug + '/submissions'
  const original = { ...sample, answers: { what: '=SUM(1,1)' } }
  const r = await ok('POST', url, original, headers())
  const edited = await ok(
    'PUT',
    '/entries/' + r.submissionId,
    { ...original, expectedNo: 1, pinPolicy: 'keep', answers: { what: 'Component tests' } },
    headers(),
  )
  for (let i = 0; i < 7; i++)
    await ok(
      'POST',
      url,
      { ...sample, fields: { ...sample.fields, email: 'other' + i + '@example.test' } },
      headers(),
    )
  t.mock.method(GitHub.prototype, 'tree', async () => {
    throw Error('Unexpected repository fetch')
  })
  const path = '/submissions/' + r.submissionId + '/profile'
  const profile = await ok('GET', path)
  assert.equal(profile.history[0].id, edited.id)
  assert.equal(profile.history[1].answers.what, '=SUM(1,1)')
  assert.ok(!/editDigest|payloadDigest|requestId/.test(JSON.stringify(profile)))
  const endpoint = '/assignments/' + a.id + '/submissions.xlsx'
  assert.equal((await send('GET', endpoint, undefined, {}, '')).status, 401)
  const other = await send('POST', '/session', { email: 'second@example.test', password }, {}, '')
  for (const route of [path, endpoint])
    assert.equal((await send('GET', route, undefined, {}, other.token)).status, 404)
  const response = await fetch(base + endpoint, { headers: { cookie } })
  assert.equal(response.status, 200)
  const workbook = new Excel.Workbook()
  await workbook.xlsx.load(await response.arrayBuffer())
  assert.equal(workbook.getWorksheet('Submissions')?.rowCount, 9)
  const history = workbook.getWorksheet('Revision history')!
  assert.equal(history.rowCount, 10)
  let seen = false
  history.eachRow((row) =>
    row.eachCell((cell) => {
      if (cell.value === '=SUM(1,1)') {
        seen = true
        assert.equal(cell.type, Excel.ValueType.String)
      }
    }),
  )
  assert.ok(seen)
  assert.equal(workbook.worksheets.length, 4)
})
test('branches load by verified head, never replace the submission and only permit general branch notes', async () => {
  const a = await publish()
  const r = await ok('POST', '/public/' + a.slug + '/submissions', sample, headers())
  const path = '/revisions/' + r.id
  const list = await ok('GET', path + '/branches')
  const branch = list.find((b: any) => b.name === 'feature/board')
  const root = path + '/explore/1/' + branch.sha
  assert.ok(
    (await ok('GET', root + '/tree')).files.some((f: any) => f.path === 'client/src/layout.css'),
  )
  assert.match((await ok('GET', root + '/file?path=client/src/Board.tsx')).text, /Design preview/)
  assert.doesNotMatch(
    (await ok('GET', path + '/file?path=client/src/Board.tsx')).text,
    /Design preview/,
  )
  assert.equal((await ok('GET', path + '/commits'))[0].parents.length, 2)
  assert.equal((await ok('GET', path)).repo.sha, fixturePin.sha)
  assert.equal((await send('GET', path + '/explore/1/' + 'c'.repeat(40) + '/tree')).status, 409)
  const note = { kind: 'General', text: 'Branch observation', branch: branch.name }
  const draft = { scores: {}, feedback: '', expectedVersion: 0, notes: [note] }
  assert.equal(
    (
      await send('PUT', path + '/review', {
        ...draft,
        notes: [{ ...note, path: 'README.md', start: 1, end: 2 }],
      })
    ).status,
    422,
  )
  await ok('PUT', path + '/review', draft)
  assert.deepEqual((await ok('GET', path + '/review')).notes[0], note)
})
test('Groq requires revision consent, limits tools to listed source, and only receives criteria for requested scores', async (t) => {
  const a = await publish({
    ...config(),
    reviewBrief: 'Filter data by workspace',
    rubric: [{ id: 'c0', label: 'Private rubric label', max: 100 }],
  })
  assert.equal((await ok('GET', '/public/' + a.slug)).reviewBrief, undefined)
  const r = await ok('POST', '/public/' + a.slug + '/submissions', sample, headers())
  const root = '/revisions/' + r.id
  const input = { consent: true, revision: r.id, question: 'Check task queries', scoring: false }
  const endpoint = root + '/assistant'
  assert.equal((await send('POST', endpoint, { ...input, consent: false })).status, 422)
  assert.equal(
    (await send('POST', endpoint, { ...input, revision: crypto.randomUUID() })).status,
    403,
  )
  const previous = process.env.GROQ_API_KEY
  process.env.GROQ_API_KEY = 'fixture-only'
  const prompts: string[] = []
  const original = globalThis.fetch
  // Exercise the real LangChain/Groq serialization and tool call, replacing only the provider transport.
  t.mock.method(
    globalThis,
    'fetch',
    async (request: Request | string | URL, options?: RequestInit) => {
      const url = request instanceof Request ? request.url : String(request)
      if (url.startsWith(base)) return original(request, options)
      assert.ok(url.startsWith('https://api.groq.com/'))
      const body = JSON.parse(String(options?.body ?? (await (request as Request).text())))
      const prompt = JSON.stringify(body.messages)
      prompts.push(prompt)
      const message = body.tools
        ? {
            role: 'assistant',
            content: null,
            tool_calls: [
              {
                id: 'call_1',
                type: 'function',
                function: {
                  name: 'read_sources',
                  arguments: JSON.stringify({
                    paths: ['server/routes/tasks.ts', '../outside', '.env', 'public/icon.png'],
                  }),
                },
              },
            ],
          }
        : {
            role: 'assistant',
            content: prompt.includes('Transform this assignment')
              ? '<h2>Build a task board</h2>'
              : JSON.stringify({
                  answer: 'Check the workspace filter',
                  ...(prompt.includes('Private rubric label')
                    ? {
                        scores: [
                          { id: 'c0', points: 65, reason: 'The query filters by workspace.' },
                        ],
                      }
                    : {}),
                }),
          }
      return Response.json({
        id: 'test',
        object: 'chat.completion',
        created: 1,
        model: body.model,
        choices: [{ index: 0, message, finish_reason: body.tools ? 'tool_calls' : 'stop' }],
      })
    },
  )
  try {
    const response = await ok('POST', endpoint, input)
    assert.deepEqual(response.sources, ['server/routes/tasks.ts'])
    assert.equal(response.marks, undefined)
    assert.ok(prompts[0].includes('Filter data by workspace'))
    assert.ok(prompts[1].includes('workspaceId'))
    assert.ok(!prompts.join('').includes('Private rubric label'))
    assert.ok(!prompts.join('').includes(sample.fields.email))
    const scored = await ok('POST', endpoint, {
      ...input,
      scoring: true,
      question: 'Suggest a score',
    })
    assert.equal(scored.marks[0].points, 65)
    assert.equal((await ok('GET', root + '/review')).state, 'Unreviewed')
    const page = await ok('POST', '/webpage', {
      title: 'Task board',
      text: 'Build it',
      fields: ['Project title'],
      questions: [],
    })
    assert.match(page.html, /task board/)
  } finally {
    if (previous === undefined) delete process.env.GROQ_API_KEY
    else process.env.GROQ_API_KEY = previous
  }
})
