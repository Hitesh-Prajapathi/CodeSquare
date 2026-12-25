import { exportSubmissions } from './export'
import { Router } from 'express'
import { z } from 'zod'
import { type Row, states, reviewInput, type Review } from '../shared/contracts'
import { found, check, owned, viewRevision, type Database } from './core'
import type { GitHub } from './github'
import { download } from './submissions'
export const blankReview = (): Review => ({
  state: 'Unreviewed',
  feedback: '',
  scores: {},
  notes: [],
  version: 0,
})
export function reviews(db: Database, git: GitHub) {
  const r = Router()
  r.get('/assignments/:id/submissions.xlsx', async (req, res) => {
    const a = await owned(db, req.params.id, res.locals.user)
    await exportSubmissions(db, a, (process.env.APP_ORIGIN ?? '').replace(/\/$/, ''), res)
  })
  r.get('/submissions/:id/profile', async (req, res) => {
    const entry = found(await db.entries.findOne({ _id: req.params.id }))
    const a = await owned(db, entry.assignmentId, res.locals.user)
    const history = await db.revisions
      .find({ submissionId: entry._id, no: { $lte: entry.currentNo } })
      .sort({ no: -1 })
      .toArray()
    res.json({
      title: a.title,
      zone: a.zone,
      questions: a.questions,
      first: entry.firstSavedAt,
      state: entry.reviewState,
      history: history.map(viewRevision),
    })
  })
  // Derive the scope from the authenticated owner. Never accept a client-supplied owner filter.
  r.get(['/assignments/:id/submissions', '/review-queue'], async (req, res) => {
    const id = req.params.id ? String(req.params.id) : undefined
    const assignments = id
      ? [await owned(db, id, res.locals.user)]
      : await db.tasks
          .find({ ownerId: res.locals.user }, { projection: { title: 1, zone: 1 } })
          .toArray()
    const byId = new Map(assignments.map((a) => [a._id, a]))
    const scope = id
      ? { assignmentId: id }
      : { assignmentId: { $in: [...byId.keys()] }, reviewState: { $ne: 'Reviewed' as const } }

    const { q, state, page, limit, order } = z
      .object({
        q: z.string().max(120).default(''),
        limit: z.coerce.number().int().min(1).max(25).default(25),
        order: z.enum(['newest', 'oldest']).default('newest'),
        state: z.enum(states).optional(),
        page: z.coerce.number().int().min(1).max(10000).default(1),
      })
      .parse(req.query)
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    const filter = {
      ...scope,
      ...(state ? { reviewState: state } : {}),
      ...(q ? { $or: [{ name: regex }, { title: regex }, { email: regex }] } : {}),
    }
    check(!!id || state !== 'Reviewed', 422, 'Choose an open review state.')
    const dir = order === 'newest' ? -1 : 1
    const [summary, items, matched] = await Promise.all([
      db.entries
        .aggregate<{ _id: Row['reviewState']; count: number; assignments: string[] }>([
          { $match: scope },
          {
            $group: {
              _id: '$reviewState',
              count: { $sum: 1 },
              assignments: { $addToSet: '$assignmentId' },
            },
          },
        ])
        .toArray(),
      db.entries
        .find(filter, {
          projection: {
            assignmentId: 1,
            currentNo: 1,
            name: 1,
            email: 1,
            title: 1,
            reviewState: 1,
            updatedAt: 1,
            hasRepo: 1,
          },
        })
        .sort({ updatedAt: dir, _id: dir })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      q ? db.entries.countDocuments(filter) : Promise.resolve(null),
    ])
    const counts = Object.fromEntries(summary.map((r) => [r._id, r.count]))
    const all = summary.reduce((n, r) => n + r.count, 0)
    const total = matched ?? (state ? (counts[state] ?? 0) : all)
    res.json({
      counts,
      all,
      total,
      assignmentCount: new Set(summary.flatMap((g) => g.assignments)).size,
      rows: items.map(({ _id, assignmentId, ...rest }) => ({
        ...rest,
        id: _id,
        assignment: byId.get(assignmentId)?.title,
        zone: byId.get(assignmentId)?.zone,
      })),
    })
  })
  // Follow the same stable newest-first order as the global queue, including ties.
  r.get('/review-queue/next/:id', async (req, res) => {
    const ids = await db.tasks.distinct('_id', { ownerId: res.locals.user })
    const scope = { assignmentId: { $in: ids } }
    const current = found(
      await db.entries.findOne({ ...scope, _id: req.params.id }, { projection: { updatedAt: 1 } }),
    )
    const open = { ...scope, reviewState: { $ne: 'Reviewed' as const } }
    const options = { sort: { updatedAt: -1, _id: -1 } as const, projection: { currentNo: 1 } }
    const next =
      (await db.entries.findOne(
        {
          ...open,
          $or: [
            { updatedAt: { $lt: current.updatedAt } },
            { updatedAt: current.updatedAt, _id: { $lt: current._id } },
          ],
        },
        options,
      )) ?? (await db.entries.findOne({ ...open, _id: { $ne: current._id } }, options))
    res.json({ next: next ? { id: next._id, currentNo: next.currentNo } : null })
  })
  r.get('/submissions/:id/revisions', async (req, res) => {
    const entry = found(await db.entries.findOne({ _id: req.params.id }))
    const a = await owned(db, entry.assignmentId, res.locals.user)
    const history = await db.revisions
      .find({ submissionId: entry._id }, { projection: { no: 1, 'repo.sha': 1, acceptedAt: 1 } })
      .sort({ no: -1 })
      .toArray()
    res.json({
      history,
      current: entry.currentNo,
      assignment: {
        id: a._id,
        title: a.title,
        zone: a.zone,
        questions: a.questions,
        rubric: a.rubric,
      },
    })
  })
  r.use('/revisions/:id', async (req, res, next) => {
    const revision = found(await db.revisions.findOne({ _id: req.params.id }))
    const entry = found(await db.entries.findOne({ _id: revision.submissionId }))
    const assignment = await owned(db, entry.assignmentId, res.locals.user)
    const { repo } = revision
    const action = req.path
    if (req.method === 'GET') {
      if (action === '/') return res.json(viewRevision(revision))
      if (action === '/review')
        return res.json((await db.reviews.findOne({ _id: revision._id })) ?? blankReview())
      if (action.startsWith('/assets/')) {
        const id = action.split('/')[2]
        check(
          revision.documents.some((d) => d.assetId === id),
          404,
        )
        return download(db, entry._id, id, res)
      }
      check(repo, 404, 'No repository supplied.')
      if (action === '/branches')
        return res.json(
          await git.branches(
            repo,
            z.coerce
              .number()
              .int()
              .min(1)
              .max(1000)
              .parse(req.query.page ?? 1),
          ),
        )
      const branch =
        /^\/explore\/([1-9]\d{0,2}|1000)\/([a-f0-9]{40})(\/(tree|file|evidence|commits))$/.exec(
          action,
        )
      const selected = branch ? await git.explore(repo, Number(branch[1]), branch[2]) : repo
      const resource = branch?.[3] ?? action
      const path = z
        .string()
        .max(1024)
        .parse(req.query.path ?? '')
      if (resource === '/tree') return res.json(await git.tree(selected, path))
      if (resource === '/file') return res.json(await git.file(selected, path))
      if (resource === '/evidence') return res.json(await git.evidence(selected))
      if (resource === '/commits')
        return res.json(
          await git.history(
            selected,
            z.coerce
              .number()
              .int()
              .min(1)
              .max(100)
              .parse(req.query.page ?? 1),
          ),
        )
      return next()
    }
    const complete = action === '/review/complete',
      reopen = action === '/review/reopen'
    if (!(
      (req.method === 'PUT' && action === '/review') ||
      (req.method === 'POST' && (complete || reopen))
    ))
      return next()
    const prior = (await db.reviews.findOne({ _id: revision._id })) ?? blankReview()
    check(
      prior.version === req.body.expectedVersion && entry.currentNo === revision.no,
      409,
      'This review or submission changed. Your draft was not applied.',
    )
    check(
      reopen ? prior.state === 'Reviewed' : prior.state !== 'Reviewed',
      409,
      'Reopen the review before editing.',
    )
    const { scores, feedback, notes } = reopen ? prior : reviewInput.parse(req.body)
    const criteria = assignment.rubric
    for (const [key, score] of Object.entries(scores)) {
      const c = criteria.find((k) => k.id === key)
      check(c && score <= c.max, 422, 'Score outside the rubric.')
    }
    if (complete)
      check(
        criteria.every((c) => Object.hasOwn(scores, c.id)),
        422,
        'Score every criterion before completing.',
      )
    for (const n of notes)
      if (n.path) {
        check(
          repo && !n.branch && n.start && n.end && n.start <= n.end,
          422,
          'Invalid source selection.',
        )
      }
    const stored = {
      _id: revision._id,
      ownerId: assignment.ownerId,
      state: complete ? ('Reviewed' as const) : ('In review' as const),
      version: prior.version + 1,
      notes,
      feedback,
      scores,
      updatedAt: new Date(),
      earned: Object.values(scores).reduce((s, v) => s + v, 0),
    }
    await db.client.withSession((s) =>
      s.withTransaction(async () => {
        check(
          (
            await db.entries.updateOne(
              { _id: entry._id, currentNo: revision.no },
              { $set: { reviewState: stored.state } },
              { session: s },
            )
          ).matchedCount,
          409,
          'Revision changed.',
        )
        const opts = { session: s }
        if (prior.version)
          check(
            (
              await db.reviews.replaceOne(
                { _id: revision._id, version: prior.version },
                stored,
                opts,
              )
            ).matchedCount,
            409,
            'Review changed.',
          )
        else await db.reviews.insertOne(stored, opts)
        if (reopen)
          await db.events.insertOne(
            {
              _id: crypto.randomUUID(),
              actor: assignment.ownerId,
              target: revision._id,
              at: new Date(),
              action: 'reopen',
            },
            opts,
          )
      }),
    )
    res.json(stored)
  })
  return r
}
