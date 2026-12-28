# CodeSquare

MERN (JavaScript) platform for collecting technical assignments and reviewing the exact Git commit submitted.

**Live:** https://codesquare-wqd4.onrender.com  
**Docs:** [Interface](docs/interface.md) · [Engineering](docs/engineering.md) · [Review tools](docs/review-tools.md) · [Code0 log](docs/code0-usage.md).  
[Note: If the live link says 504 bad gateway error, please do close the page and relaod the site. As it is deployed on Render on a free plan, the startup of the deployed services requires a trigger and may sometimes end up showing a bad gateway error for the same.]
## Demo

[![Watch the CodeSquare demo on YouTube](https://img.youtube.com/vi/ClJk1ifKgG4/maxresdefault.jpg)](https://youtu.be/ClJk1ifKgG4)

[Watch on YouTube (6 min walkthrough)](https://youtu.be/ClJk1ifKgG4)

### Try the live app (recruiter demo access)

- **URL:** https://codesquare-wqd4.onrender.com *(free-tier host may take ~30–50 s to wake on first load)*
- **Email:** `demo-reviewer@codesquare.dev`
- **Password:** `abcd1234567890`

The workspace is preloaded with sample assignments and submissions—including CodeSquare's own public repository—so you can test pinned-commit code review, live branch switching, commit graphs, editable/deletable line notes, rubric scoring, XLSX export, and the Groq review assistant right away. *(Shared sandbox account; please leave sample entries intact for other reviewers, or create a draft to test the builder.)*

## Features

- **Assignment builder:** Reuse drafts, attach a PDF/HTTPS brief, publish a static HTML/CSS brief (DOMPurify-sanitized), or share a form-only link with configurable fields, questions, and a 100-point rubric.
- **Candidate intake:** No account required. Validates public GitHub URLs, pins the commit SHA, accepts up to 5 PDFs/links (5 MiB each, 10 MiB total), issues a private `/edit/:id#key` link, and enforces server-side deadlines with MongoDB transactions.
- **Revision-aware review:** Every candidate edit creates an immutable revision and resets review status to `Unreviewed`; prior reviews stay read-only.
- **Code inspection:** Browse pinned repository files, switch to live branch heads read-only, expand commit merge graphs, compare revisions, add editable/deletable line-range notes, and score manually.
- **Exports & queue:** Cross-assignment review inbox, search/filter/sort queue, candidate profile view, and full assignment XLSX export.
- **Optional AI & telemetry:** Groq + LangChain assistant (per-submission consent, read-only tool calls, rubric score suggestions, HTML brief conversion) with optional masked Langfuse tracing.

## Stack

| Layer | Technology |
| --- | --- |
| Client | React 19, JavaScript, Vite 7, React Router 7, Prism, Lucide, Luxon |
| Server | Node.js 24, Express 5, Zod 4, Helmet, Multer, ExcelJS, `pdf-parse` |
| Database | MongoDB 8 replica set (Atlas M0 in production, Docker Compose in dev) |
| AI / Telemetry | `@langchain/groq`, `@langchain/core`, `@langfuse/langchain`, `@langfuse/otel` |
| Hosting / CI | Render (Docker, free tier) + GitHub Actions (`.github/workflows/ci.yml`) |

## Quick Start

### Docker Compose (persistent local stack)

```sh
cp .env.example .env   # set OWNER_EMAIL and OWNER_PASSWORD (12+ chars)
docker compose up --build -d
```

- App (Vite dev): http://localhost:5173
- API / built app: http://localhost:3000 (health: `/api/health`)

### Ephemeral demo (no external DB)

```sh
npm ci
npm run demo
```

Open http://localhost:3000 and sign in with the prefilled demo account (`demo@example.test` / `codesquare-demo`). Data resets on exit.

If MongoDB binary download is blocked, pass a local binary:

```sh
MONGOMS_SYSTEM_BINARY="$(command -v mongod)" npm run demo
```

### Production build (persistent MongoDB replica set)

```sh
npm ci
cp .env.example .env
npm run build
npm start
```

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | Replica-set connection string including database name |
| `OWNER_EMAIL` | Yes | Initial reviewer account email (created on first boot) |
| `OWNER_PASSWORD` | Yes | Initial reviewer password (minimum 12 characters) |
| `APP_ORIGIN` | Prod | Exact public HTTPS origin, no trailing slash (e.g. `https://codesquare-wqd4.onrender.com`) |
| `HOST` / `PORT` | Optional | Bind address (`127.0.0.1` default; `0.0.0.0` in Docker) and port (`3000` default) |
| `GITHUB_TOKEN` | Optional | Fine-grained public-read token to raise GitHub API rate limits |
| `GROQ_API_KEY` | Optional | Enables the review assistant and HTML conversion UI |
| `GROQ_MODEL` | Optional | Defaults to `openai/gpt-oss-20b` (must support tool calling + JSON output) |
| `LANGFUSE_PUBLIC_KEY` | Optional | Enables Langfuse tracing when paired with secret key |
| `LANGFUSE_SECRET_KEY` | Optional | Langfuse secret key (server-side only) |
| `LANGFUSE_BASE_URL` | Optional | Defaults to `https://cloud.langfuse.com` |
| `LANGFUSE_MASK_CONTENT` | Optional | Defaults to `true` (masks prompt/output strings in traces) |
| `FORMAT_API_KEY` / `FORMAT_MODEL` | Optional | Legacy OpenAI Markdown formatter endpoint (`POST /api/v1/format`) |

## Structure

| Path | Responsibility |
| --- | --- |
| `shared/contracts.js` | Zod schemas, field policies, presets, step validation, rubric rules |
| `client/` | React routes (`workspace`, `builder`, `portal`, `reader`, `source`, `gitGraph`, `composer`, `revisions`, `profile`, `assistant`, `htmlBrief`) |
| `server/` | Express app (`app`, `assignments`, `submissions`, `reviews`, `github`, `export`, `assistant`, `telemetry`, `core`) |
| `tests/` | API and MongoDB transaction integration tests |
| `scripts/` | Seed, temporary demo DB, Playwright flow, GitHub smoke check, Vercel config helper |

## Verification

| Command | Checks |
| --- | --- |
| `npm run lint` | Prettier formatting |
| `npm run check` | Node ESM syntax check across `shared/`, `server/`, `scripts/`, `tests/` |
| `npm test` | 20 API & MongoDB replica-set tests |
| `npm run build` | Production Vite bundle |
| `npm run test:browser` | End-to-end Playwright flow (`npx playwright install chromium` first) |
| `npm run test:github` | Live public GitHub check |

Inside Docker:

```sh
docker exec CodeSquare sh -c 'npm run lint && npm run check && npm run build && npm test'
```

## Deployment & CI/CD

- **Single container:** `Dockerfile.prod` builds `dist/` and runs Express serving both static files and `/api/v1/*` as non-root `USER node`.
- **Render Blueprint:** `render.yaml` configures the free web service with health check `/api/health` and `autoDeploy: false`.
- **CI/CD:** `.github/workflows/ci.yml` runs `lint`, `check`, `test`, Playwright `test:browser`, and a `Dockerfile.prod` build on PRs/pushes. On `main`, passing jobs trigger `secrets.RENDER_DEPLOY_HOOK_URL` and probe `vars.APP_URL`.
- **Optional split deploy:** `npm run configure:vercel -- https://api.your-domain.example` generates `vercel.json` for hosting `dist/` separately.

## Known Limitations

- Single owner per assignment; candidate edit links are bearer credentials (no email verification or recovery).
- Public GitHub commits must remain accessible; text previews stop at 512 KiB and code is never executed.
- PDFs are checked for MIME, size, and markers, with no malware scanner; HTML conversion supports text PDFs up to 12 pages / 15,000 characters.
- No automated email delivery, ZIP ingestion, private repos, or AI final scoring.

## Development Assistance

See [docs/code0-usage.md](docs/code0-usage.md) for the five completed Code0 activities, Graph findings, and verification notes.
