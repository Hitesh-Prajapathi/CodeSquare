import { Router } from 'express'
import { z } from 'zod'
import { configSchema, ready } from '../shared/contracts'
import { check, found, owned, payload, pdf, type Database, type Work } from './core'
import { upload, download } from './submissions'
import { DateTime } from 'luxon'
const expose = ({ _id, ownerId, writeSeq, briefAsset, ...v }: Work) => ({ ...v, id: _id })
const updateSchema = z.object({
  config: configSchema,
  draftStep: z.number().int().min(0).max(3).optional(),
  expectedVersion: z.number().int().optional(),
  removePDF: z.boolean().optional(),
})
export function assignments(db: Database) {
  const r = Router()
  r.get('/assignments', async (_req, res) => {
    const list = await db.tasks.find({ ownerId: res.locals.user }).sort({ updatedAt: -1 }).toArray()
    const counts = await db.entries
      .aggregate([
        { $match: { assignmentId: { $in: list.map((a) => a._id) } } },
        {
          $group: {
            _id: '$assignmentId',
            count: { $sum: 1 },
            done: { $sum: { $cond: [{ $eq: ['$reviewState', 'Reviewed'] }, 1, 0] } },
          },
        },
      ])
      .toArray()
    res.json(
      list.map((a) => {
        const c = counts.find((x) => x._id === a._id)
        return { ...expose(a), count: c?.count ?? 0, done: c?.done ?? 0 }
      }),
    )
  })
  r.get('/assignments/:id', async (req, res) =>
    res.json(expose(await owned(db, req.params.id, res.locals.user))),
  )
  r.get('/assignments/:id/brief', async (req, res) => {
    const a = await owned(db, req.params.id, res.locals.user)
    await download(db, a._id, found(a.briefAsset), res)
  })
  r.post('/assignments/:id/reuse', async (req, res) => {
    const { slug, deadlineAt, ...original } = await owned(db, req.params.id, res.locals.user)
    const copy: Work = {
      ...original,
      draftStep: 0,
      _id: crypto.randomUUID(),
      title: original.title.slice(0, 110) + ' · Copy',
      deadlineAt: null,
      updatedAt: new Date(),
      version: 1,
      writeSeq: 0,
    }
    await db.client.withSession((s) =>
      s.withTransaction(async () => {
        if (original.briefAsset) {
          const f = found(
            await db.assets.findOne(
              { _id: original.briefAsset, owner: original._id },
              { session: s },
            ),
          )
          copy.briefAsset = crypto.randomUUID()
          await db.assets.insertOne({ ...f, _id: copy.briefAsset, owner: copy._id }, { session: s })
        }
        await db.tasks.insertOne(copy, { session: s })
      }),
    )
    res.status(201).json(expose(copy))
  })
  r.delete('/assignments/:id', async (req, res) => {
    const task = await owned(db, req.params.id, res.locals.user)
    await db.client.withSession((s) =>
      s.withTransaction(async () => {
        check(
          (await db.tasks.deleteOne({ _id: task._id, slug: { $exists: false } }, { session: s }))
            .deletedCount,
          409,
          'Only drafts can be discarded.',
        )
        await db.assets.deleteMany({ owner: task._id }, { session: s })
      }),
    )
    res.sendStatus(204)
  })
  r.post('/assignments', upload.single('brief'), store)
  r.patch('/assignments/:id', upload.single('brief'), store)
  async function store(req: import('express').Request, res: import('express').Response) {
    const { config, expectedVersion, removePDF, draftStep } = updateSchema.parse(payload(req))
    check(DateTime.now().setZone(config.zone).isValid, 422, 'Invalid timezone.')
    const prior = req.params.id ? await owned(db, String(req.params.id), res.locals.user) : null
    check(
      !prior || (!prior.slug && expectedVersion === prior.version),
      409,
      'This draft has changed. Reload to continue.',
    )
    const asset = req.file ? pdf(req.file) : undefined
    const id = prior?._id ?? crypto.randomUUID()
    const retain = config.mode === 'document' && !config.briefUrl && !removePDF && !asset
    const file = asset
      ? { briefAsset: crypto.randomUUID(), briefFile: asset.filename }
      : retain && prior?.briefAsset
        ? { briefAsset: prior.briefAsset, briefFile: prior.briefFile }
        : {}
    check(
      !asset || (config.mode === 'document' && !config.briefUrl),
      422,
      'Choose a document or link.',
    )
    const a: Work = {
      ...config,
      draftStep: config.collects || draftStep === 3 ? draftStep : 0,
      ...file,
      _id: id,
      version: (prior?.version ?? 0) + 1,
      writeSeq: 0,
      updatedAt: new Date(),
      ownerId: res.locals.user,
    }
    await db.client.withSession((s) =>
      s.withTransaction(async () => {
        if (asset)
          await db.assets.insertOne({ ...asset, _id: file.briefAsset!, owner: id }, { session: s })
        if (!retain && prior?.briefAsset)
          await db.assets.deleteOne({ _id: prior.briefAsset, owner: id }, { session: s })
        if (prior)
          check(
            (await db.tasks.replaceOne({ _id: id, version: prior.version }, a, { session: s }))
              .matchedCount,
            409,
            'Draft changed.',
          )
        else await db.tasks.insertOne(a, { session: s })
      }),
    )
    res.status(prior ? 200 : 201).json(expose(a))
  }
  r.post('/assignments/:id/publish', async (req, res) => {
    const a = await owned(db, req.params.id, res.locals.user)
    if (a.slug) return res.json(expose(a))
    const error = ready(a, !!a.briefAsset)
    check(!error, 422, error)
    check(a.version === req.body.expectedVersion, 409, 'Reload the current draft.')
    const result = await db.client.withSession((s) =>
      s.withTransaction(async () => {
        const live = await db.tasks.findOneAndUpdate(
          { _id: a._id, version: a.version },
          { $set: { slug: crypto.randomUUID(), updatedAt: new Date() }, $inc: { version: 1 } },
          { returnDocument: 'after', session: s },
        )
        check(live, 409, 'Draft changed.')
        await db.events.insertOne(
          {
            _id: crypto.randomUUID(),
            actor: a.ownerId,
            target: a._id,
            action: 'publish',
            at: new Date(),
          },
          { session: s },
        )
        return live
      }),
    )
    res.json(expose(result))
  })
  r.patch('/assignments/:id/deadline', async (req, res) => {
    const a = await owned(db, req.params.id, res.locals.user)
    const { deadlineAt, expectedVersion, confirm } = z
      .object({ deadlineAt: z.iso.datetime(), expectedVersion: z.number(), confirm: z.boolean() })
      .parse(req.body)
    check(a.slug && a.collects && a.deadlineAt)
    check(deadlineAt > a.deadlineAt || confirm, 422, 'Confirm shortening this window.')
    const saved = await db.client.withSession((s) =>
      s.withTransaction(async () => {
        const next = await db.tasks.findOneAndUpdate(
          { _id: a._id, version: expectedVersion },
          { $set: { deadlineAt, updatedAt: new Date() }, $inc: { version: 1 } },
          { returnDocument: 'after', session: s },
        )
        check(next, 409, 'Deadline has changed. Reload first.')
        await db.events.insertOne(
          {
            _id: crypto.randomUUID(),
            target: a._id,
            actor: a.ownerId,
            action: 'deadline',
            before: a.deadlineAt,
            after: deadlineAt,
            at: new Date(),
          },
          { session: s },
        )
        return next
      }),
    )
    res.json(expose(saved))
  })
  return r
}
