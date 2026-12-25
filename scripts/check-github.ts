// Optional live smoke test. Keep the automated suite deterministic and offline.
import 'dotenv/config'
import { GitHub } from '../server/github'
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
