import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const input = process.argv[2]
if (!input) throw new Error('Pass the HTTPS origin of the Express server.')
const url = new URL(input)
if (
  url.protocol !== 'https:' ||
  url.username ||
  url.password ||
  url.pathname !== '/' ||
  url.search ||
  url.hash ||
  ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
) {
  throw new Error('Use the public HTTPS API origin without credentials, path, query or fragment.')
}
// Vercel reads rewrites before the frontend build, so generate the config before importing the repo.
const config = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  framework: 'vite',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  rewrites: [
    { source: '/api/v1/:path*', destination: url.origin + '/api/v1/:path*' },
    ...[
      '/login',
      '/assignments',
      '/assignments/:path*',
      '/review-queue',
      '/review/:path*',
      '/a/:slug',
      '/edit/:id',
    ].map((source) => ({ source, destination: '/index.html' })),
  ],
  headers: [
    {
      source: '/(.*)',
      headers: [
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
      ],
    },
    { source: '/api/v1/:path*', headers: [{ key: 'Cache-Control', value: 'private, no-store' }] },
  ],
}
await writeFile(resolve('vercel.json'), JSON.stringify(config, null, 2) + '\n', { flag: 'wx' })
console.log(
  'Created vercel.json. Set APP_ORIGIN on Express to the public frontend domain, including https://.',
)
