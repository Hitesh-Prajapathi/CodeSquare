import { MongoClient } from 'mongodb'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import type { Request } from 'express'
import { maxPDF, type Config, type Review, type Revision, type Row } from '../shared/contracts'
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message)
  }
}
export function check(
  v: unknown,
  status = 422,
  message = 'Invalid input',
  fields?: Record<string, string>,
): asserts v {
  if (!v) throw new Problem(status, message, fields)
}
export function found<T>(value: T | null | undefined): T {
  check(value, 404, 'This item is unavailable.')
  return value
}
export const digest = (v: string | Buffer) => createHash('sha256').update(v).digest('hex')
export const secret = () => randomBytes(32).toString('hex')
export async function passwordHash(password: string, salt = secret()) {
  const hash = (await promisify(scrypt)(password, salt, 64)) as Buffer
  return salt + ':' + hash.toString('hex')
}
export const matches = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
export type Work = Config & {
  draftStep?: number
  _id: string
  ownerId: string
  updatedAt: Date
  slug?: string
  version: number
  writeSeq: number
  briefAsset?: string
  briefFile?: string
}
export type Entry = Omit<Row, 'id' | 'updatedAt'> & {
  _id: string
  assignmentId: string
  updatedAt: Date
  firstSavedAt: Date
  emailNorm?: string
  editDigest: string
  createRequestId: string
}
export type Saved = Omit<Revision, 'id'> & {
  _id: string
  requestId: string
  payloadDigest: string
  contentDigest: string
}
type Grade = Review & { _id: string; ownerId: string; updatedAt: Date }
export async function database(uri: string) {
  const client = await new MongoClient(uri, {
    serverSelectionTimeoutMS: 6000,
    promoteBuffers: true,
  }).connect()
  const db = client.db()
  const users = db.collection<{ _id: string; email: string; passwordHash: string }>('users')
  const sessions = db.collection<{ _id: string; ownerId: string; expires: Date }>('sessions')
  const tasks = db.collection<Work>('assignments'),
    entries = db.collection<Entry>('submissions')
  const revisions = db.collection<Saved>('revisions'),
    reviews = db.collection<Grade>('reviews')
  const assets = db.collection<{ _id: string; owner: string; filename: string; data: Buffer }>(
    'assets',
  )
  const events = db.collection<{
    _id: string
    actor: string
    action: string
    at: Date
    target: string
    before?: string | null
    after?: string
  }>('auditEvents')
  const system = await db.admin().command({ hello: 1 })
  check(
    system.setName || system.msg === 'isdbgrid',
    500,
    'MongoDB must support transactions. Start a replica set or use Atlas.',
  )
  await Promise.all([
    users.createIndex({ email: 1 }, { unique: true }),
    sessions.createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    tasks.createIndex({ slug: 1 }, { unique: true, sparse: true }),
    tasks.createIndex({ ownerId: 1, updatedAt: -1 }),
    entries.createIndex(
      { assignmentId: 1, emailNorm: 1 },
      { unique: true, partialFilterExpression: { emailNorm: { $type: 'string' } } },
    ),
    entries.createIndex({ assignmentId: 1, createRequestId: 1 }, { unique: true }),
    entries.createIndex({ assignmentId: 1, updatedAt: -1, _id: -1 }),
    entries.createIndex({ assignmentId: 1, reviewState: 1, updatedAt: -1, _id: -1 }),
    revisions.createIndex({ submissionId: 1, no: 1 }, { unique: true }),
    revisions.createIndex({ submissionId: 1, requestId: 1 }, { unique: true }),
    reviews.createIndex({ ownerId: 1 }),
    assets.createIndex({ owner: 1 }),
    events.createIndex({ target: 1, at: -1 }),
  ])
  return { client, users, sessions, tasks, entries, revisions, reviews, assets, events }
}
export type Database = Awaited<ReturnType<typeof database>>
export function pdf(file: Express.Multer.File) {
  check(file.size <= maxPDF, 413, 'Each PDF must be at most 5 MiB.')
  check(
    file.mimetype === 'application/pdf' &&
      /\.pdf$/i.test(file.originalname) &&
      file.buffer.subarray(0, 5).toString() === '%PDF-' &&
      file.buffer.subarray(-1024).includes('%%EOF'),
    415,
    'Choose a valid PDF or use an HTTPS link.',
  )
  return {
    filename: file.originalname.replace(/[^A-Za-z0-9_. -]/g, '_').slice(-110),
    data: file.buffer,
  }
}
export function payload(req: Request) {
  if (!req.is('multipart/form-data')) return req.body
  try {
    check(Object.keys(req.body).length === 1)
    return JSON.parse(req.body.manifest)
  } catch {
    throw new Problem(400, 'Invalid multipart manifest.')
  }
}
export async function owned(db: Database, id: string, ownerId: string) {
  return found(await db.tasks.findOne({ _id: id, ownerId }))
}
export function publiclyVisible(a: Work) {
  const {
    title,
    slug,
    mode,
    brief,
    briefUrl,
    briefFile,
    collects,
    deadlineAt,
    zone,
    fields,
    questions,
  } = a
  return {
    title,
    slug,
    mode,
    brief: mode === 'structured' ? brief : '',
    briefUrl: mode === 'document' ? briefUrl : '',
    briefFile: mode === 'document' ? briefFile : undefined,
    collects,
    deadlineAt,
    zone,
    fields: collects ? fields : {},
    questions: collects ? questions : [],
    serverNow: new Date().toISOString(),
  }
}
export function open(a: Work) {
  check(a.slug, 404, 'This assignment is unavailable.')
  if (a.collects)
    check(
      a.deadlineAt && Date.parse(a.deadlineAt) > Date.now(),
      410,
      'Submissions closed on ' +
        new Date(a.deadlineAt!).toLocaleString('en-GB', {
          timeZone: a.zone,
          timeZoneName: 'short',
        }),
    )
}
export const viewRevision = ({
  _id,
  submissionId,
  no,
  fields,
  answers,
  documents,
  acceptedAt,
  repo,
}: Saved) => ({ id: _id, submissionId, no, fields, answers, documents, acceptedAt, repo })
