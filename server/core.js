import { MongoClient } from 'mongodb'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { maxPDF } from '../shared/contracts.js'
export class Problem extends Error {
  status
  fields
  constructor(status, message, fields) {
    super(message)
    this.status = status
    this.fields = fields
  }
}
export function check(v, status = 422, message = 'Invalid input', fields) {
  if (!v) throw new Problem(status, message, fields)
}
export function found(value) {
  check(value, 404, 'This item is unavailable.')
  return value
}
export const digest = (v) => createHash('sha256').update(v).digest('hex')
export const secret = () => randomBytes(32).toString('hex')
export async function passwordHash(password, salt = secret()) {
  const hash = await promisify(scrypt)(password, salt, 64)
  return salt + ':' + hash.toString('hex')
}
export const matches = (a, b) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
export async function database(uri) {
  const client = await new MongoClient(uri, {
    serverSelectionTimeoutMS: 6000,
    promoteBuffers: true,
  }).connect()
  const db = client.db()
  const users = db.collection('users')
  const sessions = db.collection('sessions')
  const tasks = db.collection('assignments'),
    entries = db.collection('submissions')
  const revisions = db.collection('revisions'),
    reviews = db.collection('reviews')
  const assets = db.collection('assets')
  const events = db.collection('auditEvents')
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
export function pdf(file) {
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
export function payload(req) {
  if (!req.is('multipart/form-data')) return req.body
  try {
    check(Object.keys(req.body).length === 1)
    return JSON.parse(req.body.manifest)
  } catch {
    throw new Problem(400, 'Invalid multipart manifest.')
  }
}
export async function owned(db, id, ownerId) {
  return found(await db.tasks.findOne({ _id: id, ownerId }))
}
export function publiclyVisible(a) {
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
export function open(a) {
  check(a.slug, 404, 'This assignment is unavailable.')
  if (a.collects)
    check(
      a.deadlineAt && Date.parse(a.deadlineAt) > Date.now(),
      410,
      'Submissions closed on ' +
        new Date(a.deadlineAt).toLocaleString('en-GB', {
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
}) => ({ id: _id, submissionId, no, fields, answers, documents, acceptedAt, repo })
