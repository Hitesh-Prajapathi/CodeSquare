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
  r.get('/assignments/:id/submissions', async (req, res) => {
    const a = await owned(db, req.params.id, res.locals.user)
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
      assignmentId: a._id,
      ...(state ? { reviewState: state } : {}),
      ...(q ? { $or: [{ name: regex }, { title: regex }, { email: regex }] } : {}),
    }
    const dir = order === 'newest' ? -1 : 1
    const [summary, items, matched] = await Promise.all([
      db.entries
        .aggregate<{ _id: Row['reviewState']; count: number }>([
          { $match: { assignmentId: a._id } },
          { $group: { _id: '$reviewState', count: { $sum: 1 } } },
        ])
        .toArray(),
      db.entries
        .find(filter, {
          projection: {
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
    res.json({ counts, all, total, rows: items.map(({ _id, ...rest }) => ({ ...rest, id: _id })) })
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
      assignment: { id: a._id, title: a.title, questions: a.questions, rubric: a.rubric },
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
      const path = z
        .string()
        .max(1024)
        .parse(req.query.path ?? '')
      if (action === '/tree') return res.json(await git.tree(repo, path))
      if (action === '/file') return res.json(await git.file(repo, path))
      if (action === '/evidence') return res.json(await git.evidence(repo))
      if (action === '/commits')
        return res.json(
          await git.history(
            repo,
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
        check(repo && n.start && n.end && n.start <= n.end, 422, 'Invalid source selection.')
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
