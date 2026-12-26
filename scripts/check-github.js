// Optional live smoke test. Keep the automated suite deterministic and offline.
import 'dotenv/config'
import { GitHub } from '../server/github.js'
const gh = new GitHub()
const url = process.argv[2] ?? 'https://github.com/octocat/Hello-World'
const pin = await gh.pin(url)
const tree = await gh.tree(pin)
const path = tree.files.find((f) => /^(readme)(\..+)?$/i.test(f.path))?.path
if (!path) throw new Error('No root README found for this smoke test')
const file = await gh.file(pin, path)
const commits = await gh.history(pin, 1)
if (!file.text || commits[0].sha !== pin.sha) throw new Error('Unexpected version or no text')
console.log('Verified public repository, tree, README and history at', pin.sha)
const heads = await gh.branches(pin, 1)
if (!heads.length) throw new Error('No branch heads found.')
const next = heads.find((h) => h.sha !== pin.sha)
if (next) {
  const preview = await gh.explore(pin, 1, next.sha)
  const [tree, history] = await Promise.all([gh.tree(preview), gh.history(preview, 1)])
  if (!tree.files.length || history[0].sha !== next.sha)
    throw new Error('Selected branch context changed')
  console.log('Verified separate branch tree and history at', preview.branch, preview.sha)
}
console.log('Read', heads.length, 'branch labels on page 1')
