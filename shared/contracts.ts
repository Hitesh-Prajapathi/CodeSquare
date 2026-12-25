import { z } from 'zod'
export const titles = {
  name: 'Full name',
  email: 'Email address',
  college: 'College or university',
  phone: 'Contact number',
  profile: 'GitHub profile',
  title: 'Project title',
  summary: 'Project description',
  repository: 'Public GitHub repository',
  site: 'Live site',
  demo: 'Demo video',
  stack: 'Technology stack',
  documents: 'Additional documents',
  tools: 'AI tools and verification',
}
export type Field = keyof typeof titles
export const keys = Object.keys(titles) as Field[]
export const required = (n: number) => z.string().trim().min(1).max(n)
export const secureUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((s) => {
    try {
      const u = new URL(s)
      return u.protocol === 'https:' && !u.username && !u.password
    } catch {
      return false
    }
  }, 'Use a valid HTTPS link')
export const presets = {
  Quick: { name: 'required', email: 'required', repository: 'required' },
  Developer: {
    name: 'required',
    email: 'required',
    title: 'required',
    repository: 'required',
    site: 'optional',
    demo: 'off',
    documents: 'optional',
  },
  Documents: { name: 'required', email: 'required', documents: 'required' },
} as const
export const questions = [
  'What was technically hardest?',
  'Which design decision mattered most, and why?',
  'What would you improve with another 48 hours?',
]
export const rubric = [
  ['Technical implementation', 25],
  ['Code quality', 20],
  ['Problem-solving', 15],
  ['AI tool usage', 15],
  ['Functionality and testing', 10],
  ['Documentation', 10],
  ['Independent understanding', 5],
].map(([label, max], i) => ({ id: 'c' + i, label: String(label), max: Number(max) }))
const id = z
  .string()
  .regex(/^[a-z][a-z0-9-]{0,49}$/i)
  .refine((v) => !['constructor', 'prototype', 'toString'].includes(v))
const config = z
  .object({
    title: required(120),
    mode: z.enum(['form', 'document', 'structured']),
    reviewBrief: z.string().max(2600).optional(),
    brief: z.string().max(60000),
    briefUrl: z.union([secureUrl, z.literal('')]),
    collects: z.boolean(),
    deadlineAt: z.iso.datetime().nullable(),
    zone: required(80),
    fields: z.partialRecord(z.enum(keys), z.enum(['off', 'optional', 'required'])),
    questions: z.array(z.object({ id, label: required(250), required: z.boolean() })).max(10),
    rubric: z
      .array(z.object({ id, label: required(100), max: z.number().int().min(1).max(100) }))
      .min(1)
      .max(10),
  })
  .strict()
export const configSchema = config
export type Config = z.infer<typeof config>
export type Assignment = Config & {
  draftStep?: number
  id: string
  version: number
  slug?: string
  briefFile?: string
  updatedAt: string
  count: number
  done: number
}
export type PublicConfig = Omit<Config, 'rubric' | 'reviewBrief'> & {
  slug: string
  briefFile?: string
  serverNow: string
}
export function fresh(): Config {
  return {
    title: '',
    mode: 'form',
    reviewBrief: '',
    brief: '',
    briefUrl: '',
    collects: true,
    deadlineAt: null,
    zone: 'Asia/Kolkata',
    fields: { ...presets.Developer },
    questions: [],
    rubric: structuredClone(rubric),
  }
}
// Shared between the editor, restored drafts and publication.
export function stepProblem(
  a: Config,
  step: number,
  hasFile: boolean,
  now = Date.now(),
): string | undefined {
  if (step === 0) {
    if (!a.title.trim()) return 'Add an assignment title.'
    if (a.mode === 'form' && !a.collects) return 'A form must collect submissions.'
    if (a.mode === 'structured' && !a.brief.trim()) return 'Add assignment instructions.'
    if (a.mode === 'document' && !hasFile && !secureUrl.safeParse(a.briefUrl).success)
      return 'Attach a PDF or enter a valid HTTPS link.'
    if (a.collects && (!a.deadlineAt || !(Date.parse(a.deadlineAt) > now)))
      return 'Choose a future deadline.'
  } else if (a.collects && step === 1) {
    if (
      ![a.fields.repository, a.fields.site, a.fields.demo, a.fields.documents].includes('required')
    )
      return 'Require at least one deliverable (repository, live site, demo or documents).'
    if (!config.shape.questions.safeParse(a.questions).success)
      return 'Complete or remove empty questions. Use up to 250 characters.'
    if (new Set(a.questions.map((q) => q.id)).size !== a.questions.length)
      return 'Use unique question identifiers.'
  } else if (a.collects && step === 2) {
    if (!config.shape.rubric.safeParse(a.rubric).success)
      return 'Name every criterion and assign 1 to 100 whole points.'
    if (
      a.rubric.reduce((s, c) => s + c.max, 0) !== 100 ||
      new Set(a.rubric.map((c) => c.label.trim().toLowerCase())).size !== a.rubric.length
    )
      return 'Give each criterion a unique name and set the total to 100.'
    if (new Set(a.rubric.map((c) => c.id)).size !== a.rubric.length)
      return 'Use unique criterion identifiers.'
  }
}
export function ready(a: Config, hasFile: boolean, now = Date.now()) {
  for (const step of [0, 1, 2]) {
    const problem = stepProblem(a, step, hasFile, now)
    if (problem) return problem
  }
}
export type Pin = {
  owner: string
  repo: string
  repoId: number
  branch: string
  sha: string
  tree: string
  observedAt: string
}
export type FileItem = {
  title: string
  url?: string
  assetId?: string
  size?: number
  filename?: string
  part?: string
}
export type Submission = {
  fields: Partial<Record<Field, string>>
  answers: Record<string, string>
  documents: FileItem[]
}
export type Revision = Submission & {
  id: string
  submissionId: string
  no: number
  acceptedAt: string
  repo?: Pin
}
export const states = ['Unreviewed', 'In review', 'Reviewed'] as const
export type State = (typeof states)[number]
export type Row = {
  id: string
  currentNo: number
  name: string
  email: string
  title: string
  updatedAt: string
  reviewState: State
  hasRepo: boolean
}
export const note = z.object({
  kind: z.enum(['Strength', 'Concern', 'General']),
  text: required(1000),
  path: required(1024).optional(),
  start: z.number().int().positive().optional(),
  end: z.number().int().positive().optional(),
  startColumn: z.number().int().nonnegative().optional(),
  endColumn: z.number().int().nonnegative().optional(),
  quote: z.string().max(200).optional(),
  branch: required(1024).optional(),
})
export const reviewInput = z
  .object({
    expectedVersion: z.number().int().nonnegative(),
    notes: z.array(note).max(100),
    feedback: z.string().max(5000),
    scores: z.record(id, z.number().int().nonnegative()),
  })
  .strict()
export type Review = Omit<z.infer<typeof reviewInput>, 'expectedVersion'> & {
  state: State
  version: number
}
export type TreeFile = { path: string; size: number; type: string; reason?: string }
export type Evidence = { label: string; path?: string }
export type BranchRef = { name: string; sha: string; page: number }
export type Commit = {
  parents: string[]
  sha: string
  message: string
  date: string
  author: string
}
export const maxPDF = 5242880
export const part = z
  .object({
    title: required(80),
    assetId: z.string().uuid().optional(),
    url: secureUrl.optional(),
    part: z
      .string()
      .regex(/^file[0-4]$/)
      .optional(),
  })
  .strict()
  .refine(
    (d) => [d.assetId, d.url, d.part].filter(Boolean).length === 1,
    'Choose one document source',
  )
export const manifest = z
  .object({
    fields: z.partialRecord(z.enum(keys), required(2048)),
    answers: z.record(id, required(2000)),
    documents: z.array(part).max(5),
    expectedNo: z.number().int().positive().optional(),
    pinPolicy: z.enum(['keep', 'resolve', 'refresh', 'remove']),
    expectedSha: z.string().optional(),
  })
  .strict()
export function validateValues(a: PublicConfig | Config, v: Submission) {
  const errors: Record<string, string> = {}
  for (const key of keys) {
    const policy = a.fields[key] ?? 'off',
      s = v.fields[key],
      has = key === 'documents' ? !!v.documents.length : !!s
    if ((policy === 'off' && has) || (key === 'documents' && s)) errors[key] = 'Unexpected field.'
    if (policy === 'required' && !has) errors[key] = 'This field is required.'
    if (!s) continue
    const max: Partial<Record<Field, number>> = {
      name: 100,
      phone: 30,
      college: 150,
      title: 120,
      summary: 2000,
      tools: 2000,
    }
    if (s.length > (max[key] ?? 2048)) errors[key] = 'Value is too long.'
    if (key === 'email' && !z.email().safeParse(s).success)
      errors[key] = 'Enter a valid email address.'
    if (['site', 'demo', 'profile'].includes(key) && !secureUrl.safeParse(s).success)
      errors[key] = 'Use an HTTPS link.'
    if (key === 'profile' && !/^https:\/\/github\.com\/[\w-]+\/?$/i.test(s))
      errors[key] = 'Enter a GitHub profile URL.'
    if (
      key === 'stack' &&
      (s.split(',').length > 15 || s.split(',').some((t) => t.trim().length > 40))
    )
      errors[key] = 'Use up to 15 tags of 40 characters.'
  }
  for (const q of a.questions)
    if (q.required && !Object.hasOwn(v.answers, q.id)) errors[q.id] = 'Answer this question.'
  if (Object.keys(v.answers).some((k) => !a.questions.some((q) => q.id === k)))
    errors.questions = 'Unexpected question.'
  return errors
}
