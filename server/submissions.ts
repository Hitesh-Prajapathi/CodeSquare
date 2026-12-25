import { Router, type Request, type Response } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { manifest, maxPDF, validateValues, type FileItem } from '../shared/contracts'
import {
  check,
  digest,
  found,
  matches,
  open,
  payload,
  pdf,
  publiclyVisible,
  viewRevision,
  type Database,
  type Work,
  type Saved,
} from './core'
import type { GitHub } from './github'
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 5, fileSize: maxPDF, fields: 1, fieldSize: 350000, parts: 8 },
})
export async function download(db: Database, owner: string, id: string, res: Response) {
  const a = found(await db.assets.findOne({ _id: id, owner }))
  res.attachment(a.filename).type('application/pdf').send(a.data)
}
function proof(req: Request) {
  return digest(
    z
      .string()
      .regex(/^[0-9a-f]{64}$/)
      .parse(req.get('X-Edit-Key')),
  )
}
async function access(db: Database, id: string, req: Request) {
  const entry = found(await db.entries.findOne({ _id: id }))
  check(matches(entry.editDigest, proof(req)), 404, 'This item is unavailable.')
  const a = found(await db.tasks.findOne({ _id: entry.assignmentId }))
  open(a)
  const prior = found(await db.revisions.findOne({ submissionId: id, no: entry.currentNo }))
  return { a, prior }
}
export function candidate(db: Database, git: GitHub) {
  const r = Router()
  async function bySlug(slug: string) {
    const a = found(await db.tasks.findOne({ slug }))
    open(a)
    return a
  }
  r.get('/public/:slug', async (req, res) =>
    res.json(publiclyVisible(await bySlug(String(req.params.slug)))),
  )
  r.get('/public/:slug/brief', async (req, res) => {
    const a = await bySlug(String(req.params.slug))
    check(a.mode === 'document' && a.briefAsset, 404)
    await download(db, a._id, a.briefAsset, res)
  })
  r.post('/public/:slug/repository', async (req, res) => {
    const a = await bySlug(String(req.params.slug))
    check(a.collects && a.fields.repository && a.fields.repository !== 'off', 404)
    const p = await git.pin(z.string().max(2048).parse(req.body.url))
    res.json(p)
  })
  r.get('/entries/:id', async (req, res) => {
    const { a, prior } = await access(db, String(req.params.id), req)
    res.json({ config: publiclyVisible(a), entry: viewRevision(prior) })
  })
  r.get('/entries/:id/assets/:file', async (req, res) => {
    const { prior } = await access(db, String(req.params.id), req)
    check(
      prior.documents.some((d) => d.assetId === req.params.file),
      404,
    )
    await download(db, prior.submissionId, req.params.file, res)
  })
  async function save(req: Request, res: Response, a: Work, prior?: Saved) {
    check(a.collects, 404)
    const editDigest = proof(req)
    const requestId = z.uuid().parse(req.get('Idempotency-Key'))
    const raw = manifest.parse(payload(req))
    const files = (req.files ?? []) as Express.Multer.File[]
    const payloadDigest = digest(
      JSON.stringify([raw, files.map((f) => [f.fieldname, digest(f.buffer)])]),
    )
    async function replay() {
      const match = prior
        ? null
        : await db.entries.findOne({ assignmentId: a._id, createRequestId: requestId })
      if (match) check(matches(match.editDigest, editDigest), 409, 'Request already used.')
      const target = prior?.submissionId ?? match?._id
      if (!target) return
      const saved = await db.revisions.findOne({ submissionId: target, requestId })
      if (saved) {
        check(payloadDigest === saved.payloadDigest, 409, 'Request has changed.')
        return viewRevision(saved)
      }
    }
    const retry = await replay()
    if (retry) return res.json(retry)
    if (prior)
      check(
        prior.no === raw.expectedNo,
        409,
        'A newer revision exists. Reopen your private link before editing.',
      )
    const { fields, answers } = raw
    if (fields.stack)
      fields.stack = [
        ...new Set(
          fields.stack
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean),
        ),
      ].join(', ')
    const errors = validateValues(a, raw)
    check(!Object.keys(errors).length, 422, 'Check highlighted fields.', errors)
    const submissionId = prior?.submissionId ?? crypto.randomUUID()
    const pending: { _id: string; owner: string; data: Buffer; filename: string }[] = []
    const documents: FileItem[] = raw.documents.map((d) => {
      if (d.url) return { title: d.title, url: d.url }
      if (d.assetId) {
        const old = prior?.documents.find((o) => o.assetId === d.assetId)
        check(old, 422, 'Invalid file reference.')
        return { ...old, title: d.title }
      }
      const f = files.find((f) => f.fieldname === d.part)
      check(f, 422, 'Missing file.')
      const asset = { _id: crypto.randomUUID(), owner: submissionId, ...pdf(f) }
      pending.push(asset)
      return { title: d.title, assetId: asset._id, size: f.size, filename: asset.filename }
    })
    check(
      files.length === pending.length &&
        files.every((f) => raw.documents.filter((d) => d.part === f.fieldname).length === 1) &&
        new Set(files.map((f) => f.fieldname)).size === files.length,
      422,
      'Unexpected upload.',
    )
    check(
      documents.reduce((n, f) => n + (f.size ?? 0), 0) <= maxPDF * 2,
      413,
      'Use at most 10 MiB of documents.',
    )
    const url = fields.repository,
      same = !!prior?.repo && url === prior.fields.repository
    let repo: import('../shared/contracts').Pin | undefined
    if (url) {
      check(
        same ? ['keep', 'refresh'].includes(raw.pinPolicy) : raw.pinPolicy === 'resolve',
        422,
        'Confirm your repository choice.',
      )
      repo = await git.pin(url, raw.pinPolicy === 'keep' ? prior?.repo : undefined)
      if (raw.pinPolicy === 'refresh' || raw.expectedSha)
        check(repo.sha === raw.expectedSha, 409, 'The branch moved. Check the repository again.')
    } else if (prior?.repo) check(raw.pinPolicy === 'remove', 422, 'Confirm repository removal.')
    const contentDigest = digest(
      JSON.stringify([
        Object.entries(fields).sort(),
        Object.entries(answers).sort(),
        documents,
        repo?.sha,
      ]),
    )
    if (prior?.contentDigest === contentDigest) {
      const latest = await access(db, submissionId, req)
      check(latest.prior.no === prior.no, 409, 'A newer revision exists.')
      return res.json(viewRevision(prior))
    }
    const no = (prior?.no ?? 0) + 1
    try {
      const record = await db.client.withSession((s) =>
        s.withTransaction(async () => {
          const session = { session: s }
          // Both deadline updates and intake write the assignment. A conflicting
          // transaction retries against the new deadline before adding any files.
          const guard = await db.tasks.findOneAndUpdate(
            { _id: a._id, collects: true, $expr: { $gt: [{ $toDate: '$deadlineAt' }, '$$NOW'] } },
            { $inc: { writeSeq: 1 } },
            { ...session, returnDocument: 'after' },
          )
          check(guard, 410, 'Submissions have closed.')
          const at = new Date()
          const row = {
            currentNo: no,
            name: fields.name ?? '',
            title: fields.title ?? '',
            email: fields.email ?? '',
            reviewState: 'Unreviewed' as const,
            updatedAt: at,
            hasRepo: !!repo,
            ...(fields.email ? { emailNorm: fields.email.toLowerCase() } : {}),
          }
          if (!prior)
            await db.entries.insertOne(
              {
                ...row,
                _id: submissionId,
                assignmentId: a._id,
                editDigest,
                createRequestId: requestId,
                firstSavedAt: at,
              },
              session,
            )
          else {
            const update = await db.entries.updateOne(
              { _id: submissionId, currentNo: prior.no, editDigest },
              { $set: row, ...(!fields.email ? { $unset: { emailNorm: '' as const } } : {}) },
              session,
            )
            check(
              update.matchedCount,
              409,
              'A newer revision exists. Reload using your private link.',
            )
          }
          if (pending.length) await db.assets.insertMany(pending, session)
          const revision = {
            _id: crypto.randomUUID(),
            submissionId,
            requestId,
            payloadDigest,
            contentDigest,
            no,
            acceptedAt: at.toISOString(),
            repo,
            fields,
            answers,
            documents,
          }
          await db.revisions.insertOne(revision, session)
          return viewRevision(revision)
        }),
      )
      res.status(prior ? 200 : 201).json(record)
    } catch (e: any) {
      if (e.code === 11000 || e.status === 409) {
        const again = await replay()
        if (again) return res.json(again)
        check(
          e.code !== 11000,
          409,
          'An entry already exists. Use your saved private link or correct your email.',
        )
      }
      throw e
    }
  }
  r.post('/public/:slug/submissions', upload.any(), async (req, res) =>
    save(req, res, await bySlug(String(req.params.slug))),
  )
  r.put('/entries/:id', upload.any(), async (req, res) => {
    const { a, prior } = await access(db, String(req.params.id), req)
    return save(req, res, a, prior)
  })
  return r
}
