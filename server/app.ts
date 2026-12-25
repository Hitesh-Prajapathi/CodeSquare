import express, { type ErrorRequestHandler } from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import multer from 'multer'
import { resolve } from 'node:path'
import { passwordHash, check, digest, Problem, secret, matches, type Database } from './core'
import { assignments } from './assignments'
import { reviews } from './reviews'
import { candidate } from './submissions'
import { assistant } from './assistant'
import { format } from './format'
import { GitHub } from './github'
export async function owner(db: Database, email: string, password: string) {
  check(
    email && password?.length >= 12,
    500,
    'Set OWNER_EMAIL and a password of at least 12 characters in .env.',
  )
  const lookup = z.email().parse(email.trim().toLowerCase())
  await db.users.updateOne(
    { email: lookup },
    {
      $setOnInsert: {
        _id: crypto.randomUUID(),
        email: lookup,
        passwordHash: await passwordHash(password),
      },
    },
    { upsert: true },
  )
  return (await db.users.findOne({ email: lookup }))!._id
}
export function app(db: Database, demo = false, git = new GitHub(demo)) {
  const api = express.Router(),
    app = express()
  const origin = demo ? '' : (process.env.APP_ORIGIN ?? '').trim().replace(/\/$/, '')
  if (origin) {
    const parsed = new URL(origin)
    check(
      parsed.origin === origin &&
        (parsed.protocol === 'https:' || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)),
      500,
      'APP_ORIGIN must be the frontend HTTPS origin.',
    )
  }
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  app.use(
    helmet({
      strictTransportSecurity: process.env.APP_ORIGIN?.startsWith('https:') ? undefined : false,
      contentSecurityPolicy: {
        directives: { 'upgrade-insecure-requests': null, 'img-src': ["'self'", 'data:'] },
      },
    }),
  )
  app.use('/api/v1', api)
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.method !== 'GET') {
      const requestOrigin = req.get('origin')
      const local =
        requestOrigin && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(requestOrigin)
      check(
        req.get('X-CodeSquare') === '1' &&
          (!requestOrigin || (origin ? requestOrigin === origin : local)),
        403,
        'Request origin not allowed.',
      )
    }
    next()
  })
  api.use(
    rateLimit({
      windowMs: 60000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: { message: 'Please wait before retrying.' } },
    }),
    express.json({ limit: '384kb' }),
  )
  const token = (req: express.Request) =>
    digest((req.headers.cookie ?? '').match(/(?:^|; *)cs=([a-f0-9]{64})/)?.[1] ?? '')
  api.post('/session', rateLimit({ windowMs: 60000, limit: 12 }), async (req, res) => {
    const { email, password } = z
      .object({ email: z.email(), password: z.string().max(256) })
      .parse(req.body)
    const user = await db.users.findOne({ email: email.toLowerCase() })
    const actual = await passwordHash(password, user?.passwordHash.split(':')[0] ?? secret())
    check(user && matches(actual, user.passwordHash), 401, 'Email or password is incorrect.')
    const key = secret()
    await db.sessions.deleteOne({ _id: token(req) })
    await db.sessions.insertOne({
      _id: digest(key),
      ownerId: user._id,
      expires: new Date(Date.now() + 28800000),
    })
    res.cookie('cs', key, {
      httpOnly: true,
      sameSite: 'strict',
      secure: origin.startsWith('https:'),
      maxAge: 28800000,
    })
    res.json({ email: user.email })
  })
  api.delete('/session', async (req, res) => {
    await db.sessions.deleteOne({ _id: token(req) })
    res.clearCookie('cs').sendStatus(204)
  })
  api.get('/info', (_req, res) =>
    res.json({
      demo,
      groq: Boolean(process.env.GROQ_API_KEY),
      origin,
      format: !!(process.env.FORMAT_API_KEY && process.env.FORMAT_MODEL),
    }),
  )
  api.use(candidate(db, git))
  api.use(async (req, res, next) => {
    const s = await db.sessions.findOne({ _id: token(req), expires: { $gt: new Date() } })
    check(s, 401, 'Please sign in.')
    res.locals.user = s.ownerId
    next()
  })
  api.get('/session', async (_req, res) =>
    res.json({ email: (await db.users.findOne({ _id: res.locals.user }))?.email }),
  )
  api.post('/format', rateLimit({ windowMs: 60000, limit: 6 }), format)
  api.use(assignments(db), assistant(db, git), reviews(db, git))
  api.use(() => {
    throw new Problem(404, 'Route not found.')
  })
  const errors: ErrorRequestHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err)
    let status = 500,
      message = 'Something went wrong. Please retry.'
    if (err instanceof Problem) {
      status = err.status
      message = err.message
    } else if (err instanceof z.ZodError) {
      status = 422
      message = err.issues
        .map((i) => [i.path.join(' '), i.message].join(' '))
        .join('. ')
        .slice(0, 320)
    } else if (err instanceof multer.MulterError) {
      status = 413
      message = 'Check file count and the 5 MiB PDF limit.'
    } else if (err.code === 11000) {
      status = 409
      message = 'A newer copy already exists.'
    } else if (err.status === 400 || err.status === 413) {
      status = err.status
      message = 'Invalid request.'
    } else console.error(err.name, err.code ?? '', req.method)
    res.status(status).json({ error: { message, fields: err.fields } })
  }
  app.use(express.static('dist'))
  app.get(/.*/, (_req, res) => res.sendFile(resolve('dist/index.html')))
  app.use(errors)
  return app
}
