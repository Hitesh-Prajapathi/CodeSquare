import type { Pin, TreeFile, Commit, Evidence, BranchRef } from '../shared/contracts'
import { Problem, check } from './core'
export const fixtureUrl = 'https://github.com/codesquare-labs/orbit'
const files: Record<string, string> = {
  'README.md':
    '# Orbit\n\nA small task planner for product teams.\n\n## Getting started\n\nInstall dependencies with `npm ci` and run `npm run dev`. Configure `MONGODB_URI` on the server.\n\n## Project layout\n\n- **client** · React task board\n- **server** · Express routes and database services\n- **tests** · API and validation checks\n\n## Testing\n\nRun `npm test` to execute the suite.',
  'server/routes/tasks.ts': `import { Router } from 'express'
import { tasks } from '../models/task'
import { requireUser } from '../auth'

export const router = Router()

router.get('/tasks', requireUser, async (req, res) => {
  const workspace = req.session.workspaceId
  const items = await tasks
    .find({ workspace })
    .sort({ createdAt: -1 })
    .limit(25)
    .toArray()

  res.json({ items })
})

router.get('/tasks/:id', requireUser, async (req, res) => {
  const task = await tasks.findOne({
    id: req.params.id,
    workspace: req.session.workspaceId
  })
  if (!task) return res.sendStatus(404)
  res.json(task)
})`,
  'server/models/task.ts':
    'import { db } from "../database"\nexport const tasks = db.collection("tasks")',
  'server/database.ts':
    'import { MongoClient } from "mongodb"\nconst client = new MongoClient(process.env.MONGODB_URI!)\nexport const db = client.db()',
  'client/src/App.tsx':
    'import Board from "./Board"\n\nexport function App() {\n  return <main>\n    <h1>My tasks</h1>\n    <Board />\n  </main>\n}',
  'client/src/Board.tsx':
    'export default function Board() {\n  return <section>In progress</section>\n}',
  'client/package.json': '{ "dependencies": { "react": "^19.0.0" } }',
  'server/package.json': '{ "dependencies": { "express": "^5.0.0", "mongodb": "^6.0.0" } }',
  'tests/tasks.test.ts':
    'import { test } from "node:test"\nimport assert from "node:assert"\n\ntest("rejects negative limits", () => {\n  assert.equal(Math.max(1, -1), 1)\n})',
  'fixtures/export.json': 'large',
  'public/icon.png': 'binary',
  '.gitignore': 'node_modules\n.env\ndist\n',
}
export function repository(url: string) {
  const m = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+?)\/?$/i.exec(url)
  check(m, 422, 'Enter the root URL of a GitHub repository.')
  const repo = m[2].replace(/\.git$/i, '')
  check(repo && !/^\.+$/.test(repo), 422, 'Invalid repository.')
  return { owner: m[1], repo }
}
const limit = 512 * 1024
function describe(path: string, size: number, type: string): TreeFile {
  const reason =
    type === 'tree'
      ? undefined
      : type !== 'blob'
        ? 'Linked content'
        : size > limit
          ? 'Larger than 512 KiB'
          : /\.(png|jpe?g|gif|pdf|zip|woff2?|ico|mp[34]|webp|ttf|exe|gz|wasm)$/i.test(path)
            ? 'Binary file'
            : undefined
  return { path, size, type, reason }
}
export const fixturePin = {
  ...repository(fixtureUrl),
  repoId: -1,
  branch: 'main',
  sha: 'a47c92e' + '2'.repeat(33),
  tree: '3'.repeat(40),
  observedAt: new Date().toISOString(),
}
const boardHead = 'b'.repeat(40)
function sampleFiles(pin: Pin) {
  return pin.sha === boardHead
    ? {
        ...files,
        'client/src/Board.tsx':
          'export default function Board(){ return <section>Design preview</section> }',
        'client/src/layout.css': '.board { display:grid; gap: 1rem }',
      }
    : files
}
export class GitHub {
  constructor(private demo = false) {}
  private cache = new Map<string, { until: number; value: any }>()
  private async request(path: string, cache = false) {
    const hit = this.cache.get(path)
    if (cache && hit && hit.until > Date.now()) return hit.value
    try {
      const token = process.env.GITHUB_TOKEN
      const response = await fetch('https://api.github.com/repos/' + path, {
        redirect: 'error',
        headers: {
          Accept: 'application/vnd.github+json',
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
        },
        signal: AbortSignal.timeout(10000),
      })
      check(
        response.status !== 404,
        422,
        'We could not verify public access to this repository or version. Check the URL and visibility.',
      )
      check(
        response.status !== 403 && response.status !== 429,
        429,
        response.headers.get('x-ratelimit-reset')
          ? 'GitHub is rate limited. Retry after ' +
              new Date(Number(response.headers.get('x-ratelimit-reset')) * 1000).toUTCString() +
              '.'
          : 'GitHub has limited requests. Please retry later.',
      )
      check(response.status !== 409, 422, 'The repository needs at least one commit.')
      check(response.ok, 503, 'GitHub is unavailable. Please retry.')
      const value = await response.json()
      if (cache) {
        if (this.cache.size >= 30) this.cache.delete(this.cache.keys().next().value!)
        this.cache.set(path, { until: Date.now() + 120000, value })
      }
      return value
    } catch (e) {
      if (e instanceof Problem) throw e
      throw new Problem(503, 'GitHub did not respond. Please retry.')
    }
  }
  private async metadata(base: string) {
    const v = await this.request(base)
    check(v.private === false && v.visibility === 'public', 422, 'The repository must be public.')
    return v
  }
  async pin(url: string, keep?: Pin): Promise<Pin> {
    const { owner, repo } = repository(url),
      base = owner + '/' + repo
    if (this.demo && url === fixtureUrl)
      return keep ?? { ...fixturePin, observedAt: new Date().toISOString() }
    const meta = await this.metadata(base)
    if (keep)
      check(meta.id === keep.repoId, 409, 'The repository has changed. Select the new source.')
    const c = await this.request(
      base + '/commits/' + encodeURIComponent(keep?.sha ?? meta.default_branch),
    )
    check(c.sha && (!keep || c.sha === keep.sha), 422, 'The selected commit is unavailable.')
    return (
      keep ?? {
        owner,
        repo,
        repoId: meta.id,
        branch: meta.default_branch,
        sha: c.sha,
        tree: c.commit.tree.sha,
        observedAt: new Date().toISOString(),
      }
    )
  }
  private async verify(p: Pin) {
    if (p.repoId === -1 && this.demo) return
    check(
      (await this.metadata(p.owner + '/' + p.repo)).id === p.repoId,
      422,
      'The original repository is no longer available.',
    )
  }
  async tree(p: Pin, dir = '') {
    await this.verify(p)
    if (p.repoId === -1)
      return {
        truncated: false,
        files: Object.entries(sampleFiles(p)).map(([key, text]) =>
          describe(key, text === 'large' ? 1900000 : text.length, 'blob'),
        ),
      }
    const base = p.owner + '/' + p.repo + '/git/trees/'
    check(
      dir.length <= 1024 && dir.split('/').length <= 24,
      422,
      'Directory is too deep to preview.',
    )
    let treeSha = p.tree
    for (const segment of dir.split('/').filter(Boolean)) {
      const listing = await this.request(base + treeSha, true)
      const child = listing.tree.find((t: any) => t.path === segment && t.type === 'tree')
      check(child, 404, 'Unknown directory.')
      treeSha = child.sha
    }
    let obj = await this.request(base + treeSha + '?recursive=1', true)
    const truncated = !!obj.truncated
    if (truncated) obj = await this.request(base + treeSha, true)
    const items: TreeFile[] = obj.tree.map((f: any) =>
      describe(
        (dir ? dir + '/' : '') + f.path,
        f.size ?? 0,
        f.mode === '120000' ? 'symlink' : f.type,
      ),
    )
    return { files: items, truncated }
  }
  async file(p: Pin, path: string) {
    check(
      path && path.length < 1024 && !path.split('/').some((q) => !q || q === '..' || q === '.'),
      422,
      'Invalid path.',
    )
    let tree = await this.tree(p)
    if (tree.truncated && path.includes('/'))
      tree = await this.tree(p, path.slice(0, path.lastIndexOf('/')))
    const item = tree.files.find((x) => x.path === path)
    check(item && item.type !== 'tree', 404, 'File unavailable.')
    if (item.reason) return { reason: item.reason }
    if (p.repoId === -1) return { text: sampleFiles(p)[path] }
    const obj = await this.request(
      p.owner +
        '/' +
        p.repo +
        '/contents/' +
        path.split('/').map(encodeURIComponent).join('/') +
        '?ref=' +
        p.sha,
      true,
    )
    if (obj.encoding !== 'base64' || obj.size > limit || obj.content.length > limit * 1.5)
      return { reason: 'No text preview available' }
    const data = Buffer.from(obj.content, 'base64')
    try {
      if (data.includes(0)) return { reason: 'Binary file' }
      return { text: new TextDecoder('utf-8', { fatal: true }).decode(data) }
    } catch {
      return { reason: 'Binary or unsupported encoding' }
    }
  }
  async branches(p: Pin, page: number): Promise<BranchRef[]> {
    await this.verify(p)
    if (p.repoId === -1)
      return page > 1
        ? []
        : [
            { name: 'main', sha: fixturePin.sha, page },
            { name: 'feature/board', sha: boardHead, page },
            { name: 'tests/limits', sha: '2'.repeat(40), page },
          ]
    const rows = await this.request(
      p.owner + '/' + p.repo + '/branches?per_page=100&page=' + page,
      true,
    )
    return rows.map((b: any) => ({ name: b.name, sha: b.commit.sha, page }))
  }
  async explore(p: Pin, page: number, sha: string): Promise<Pin> {
    const branch = (await this.branches(p, page)).find((b) => b.sha === sha)
    check(branch, 409, 'This branch moved. Refresh the branch list and try again.')
    if (p.repoId === -1) return { ...p, branch: branch.name, sha }
    const c = await this.request(p.owner + '/' + p.repo + '/commits/' + sha, true)
    check(c.sha === sha && c.commit.tree.sha, 422, 'Branch unavailable.')
    return { ...p, sha, branch: branch.name, tree: c.commit.tree.sha }
  }
  async history(p: Pin, page: number): Promise<Commit[]> {
    await this.verify(p)
    if (p.repoId === -1) {
      if (page > 1) return []
      const rows: [string, string, string[]][] = [
        [fixturePin.sha, 'Merge board and API changes', ['1', 'b']],
        ['1', 'Test pagination limits', ['2']],
        ['b', 'Build board layout', ['3']],
        ['2', 'Add task routes', ['3']],
        ['3', 'Connect database', ['4']],
        ['4', 'Initial project setup', []],
      ]
      const list =
        p.sha === boardHead
          ? [rows[2], ...rows.slice(4)]
          : p.sha === '2'.repeat(40)
            ? rows.slice(3)
            : rows
      return list.map(([sha, message, parents], i) => ({
        sha: sha.length === 1 ? sha.repeat(40) : sha,
        parents: parents.map((s) => s.repeat(40)),
        message,
        date: new Date(Date.parse(p.observedAt) - i * 3600000).toISOString(),
        author: 'Asha Rao',
      }))
    }
    const r = await this.request(
      p.owner + '/' + p.repo + '/commits?sha=' + p.sha + '&per_page=20&page=' + page,
      true,
    )
    return r.map((c: any) => ({
      sha: c.sha,
      parents: (c.parents ?? []).map((parent: any) => parent.sha),
      message: c.commit.message.split('\n')[0],
      date: c.commit.author.date,
      author: c.commit.author.name,
    }))
  }
  async evidence(p: Pin) {
    const { files: items, truncated } = await this.tree(p)
    const rows: Evidence[] = []
    for (const [label, match] of [
      ['README', /^readme(\.md)?$/i],
      ['Test file', /\.(spec|test)\./],
      ['API routes', /\/routes\//],
      ['Database models', /\/models\//],
      ['CI workflow', /^\.github\/workflows\//],
    ] as const) {
      const item = items.find((x) => match.test(x.path))
      rows.push({ label: item ? label + ' found' : label + ' not found in scan', path: item?.path })
    }
    const manifests = items
      .filter((i) => /(^|\/)package\.json$/.test(i.path) && !i.path.includes('node_modules'))
      .sort((a, b) => a.path.length - b.path.length)
    for (const f of manifests.slice(0, 4)) {
      try {
        const pkg = JSON.parse((await this.file(p, f.path)).text ?? '')
        const libs = [
          'react',
          'express',
          'mongodb',
          'mongoose',
          'vite',
          'typescript',
          'vitest',
        ].filter((k) => pkg.dependencies?.[k] || pkg.devDependencies?.[k])
        rows.push({
          path: f.path,
          label: libs.length ? libs.join(', ') + ' declared' : 'Package manifest',
        })
      } catch {
        rows.push({ path: f.path, label: 'Manifest unavailable' })
      }
    }
    return {
      rows,
      partial:
        truncated || manifests.length > 4 || rows.some((r) => r.label.includes('unavailable')),
    }
  }
}
