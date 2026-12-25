# CodeSquare

A MERN application for collecting technical assignments and reviewing the exact version a candidate submitted.

A recruiter can publish an existing brief or a form, a candidate can correct an entry before its deadline, and the reviewer can annotate source lines and score one specific revision. A later push to GitHub never silently changes the code under review. The review queue gathers unfinished work across an owner’s assignments. The revision comparison highlights changed fields, documents and commits.

[Interface walkthrough](docs/CodeSquare-V4-Tour.mp4) · [Light workspace](docs/screenshots/assignments.png) · [Dark workspace](docs/screenshots/dark.png) · [Interface guide](docs/interface.md)

The walkthrough is a browser recording of the application using fictional records and a temporary local database. The recorder mirrors the pointer because the browser omits the operating system cursor. The local assignment URL only works during that demo session.

## Features

- Reuse earlier assignments, attach a PDF or HTTPS brief, publish a static HTML page, or collect just a form. Choose required fields, custom questions and a scoring rubric.
- Review a live preview while editing. Draft progress, delivery deadlines and review counts come from MongoDB.
- Share an assignment link. Candidates can submit a public GitHub project and supporting documents, download a receipt and make corrections with a private edit link.
- Add a responsive HTML brief with embedded CSS, or preview a Groq conversion of an uploaded PDF, existing text or the submission form. Required fields gate each builder step.
- Inspect each candidate’s complete profile and saved revisions before loading code. Export an entire assignment to XLSX with current submissions, revision history, documents and private comments.
- Explore a pinned GitHub repository, switch to live branch heads on demand, expand a merge graph, and return to the submitted version. Select text to add numbered comments and click a comment to revisit its source.
- Optionally ask a Groq assistant about the submitted code. Review citations and provisional scores against the rubric. Final marks are entered and saved manually.
- Switch between light and dark themes, filter queues and return to the last candidate. The narrow layout switches between Files, Code and Review.

![CodeSquare review workspace showing a note attached to a source range](docs/screenshots/note.png)

## Run the local demo

Use Node.js 24 LTS with npm. From the directory containing this README, run the following commands.

```sh
npm ci
npm run demo
```

Open [localhost:3000](http://localhost:3000) and choose **Sign in** using the prefilled credentials. The demo uses a real temporary single-member MongoDB replica set. On first launch it downloads a platform-specific MongoDB binary, so allow time and network access for setup. No Atlas account, GitHub token or AI key is required for the sample workflow. The records disappear when you stop the process with Control+C.

If a download is blocked and you already have MongoDB installed, point the runner at your local executable. The test suite accepts the same environment setting.

```sh
MONGOMS_SYSTEM_BINARY="$(command -v mongod)" npm run demo
```

Use fictional records only. The demo listens on loopback. Links created on localhost work on the same machine. A shared deployment needs a reachable HTTPS origin and persistent database.

## Try one complete review

1. Open **Software Developer Intern**. Choose **Export XLSX** for all submissions or select **Asha Rao** to inspect her profile. Switch between v1 and v2, then choose the current version and **Review code**. The built-in Orbit project is fictional and available only in demo mode.
2. Open **Commits → Expand graph**. From the file explorer, choose the branch name and select **feature/board**. Leave a general note in **Notes**. Return to the submitted version, open **server → routes → tasks.ts**, select some code and choose **Comment**. Reopen the file and line range by clicking its numbered comment.
3. Return to **Assignments** and select **New assignment**. Enter a title and future deadline, select the Quick preset and turn on Project title, Live site and Additional documents. Choose Single score or use the seven weighted criteria, preview the page and select **Preview & publish** to check the final summary. Choose **Publish assignment**.
4. Open the public link. For an offline test paste `https://github.com/codesquare-labs/orbit` into the repository field in demo mode. For a live check use your own public GitHub URL. Supply a document title with a PDF or an HTTPS link. Save the private receipt before closing the tab.
5. As the owner, score the entry and mark it Reviewed. Use the private link to change the live site. The queue now shows one entry with a new revision marked Unreviewed. Choose the previous revision to see the original score in read-only mode.
6. Use **Edit deadline** in the queue to move the cutoff into the past. Check that public and private student routes close. Set a future cutoff to reopen the same links.

[Candidate details](docs/screenshots/profile.png) · [Comparison](docs/screenshots/compare.png) · [Branch picker](docs/screenshots/branches.png) · [Commit graph](docs/screenshots/graph.png) · [Comment editor](docs/screenshots/composer.png) · [HTML page](docs/screenshots/html.png)

[Assignment cards](docs/screenshots/assignments.png) · [Form builder](docs/screenshots/builder.png) · [Candidate page](docs/screenshots/candidate.png) · [Queue](docs/screenshots/queue.png) · [Reader](docs/screenshots/review.png) · [Mobile](docs/screenshots/mobile.png)

## Run with persistent data

1. Use an Atlas deployment or a local MongoDB replica set supporting transactions. Include the intended database name in the connection string. A standalone MongoDB process lacks the transaction support used here.
2. Run `npm ci` and `cp .env.example .env`. Set `MONGODB_URI`, `OWNER_EMAIL` and a unique `OWNER_PASSWORD` of at least 12 characters. The owner is created on first run. Changing the environment password later does not reset an existing account.
3. Use `npm run build` followed by `npm start`. Visit [localhost:3000](http://localhost:3000). Normal mode never inserts demo candidates. For development, `npm run dev` starts the API on 3000 and Vite on 5173. Open the Vite address. The dev proxy defaults to port 3000.
4. To serve behind HTTPS, configure `APP_ORIGIN` as the exact browser origin without a trailing slash. The backend defaults to 127.0.0.1. Set `HOST` explicitly if your deployment requires a different bind address. Use TLS, protect secrets, and review the limitations below before any real intake.

### Sharing after deployment

Serve the production build at the root of one public HTTPS domain. React uses relative API URLs under `/api/v1`. Express already serves the compiled frontend and falls back to the React router for public and private deep links. A reverse proxy should forward these paths to the application.

The share dialog constructs `/a/<slug>` on the configured production frontend origin. Local development uses the current loopback origin. Set the server environment variable `APP_ORIGIN` to that exact origin, for example `https://codesquare.example` without a trailing slash. Redirect alternate domains to that address. On hosts that require it, set `HOST=0.0.0.0` and use their assigned `PORT`. Publish with persistent data and verify the copied link on a second device while signed out. A local demo link only works on the same computer.

The private receipt uses `/edit/<submissionId>#<secret>`. A candidate must retain the whole link. CodeSquare removes the fragment from the address bar after opening it. Reopen the complete original link after a refresh. Never publish the receipt or commit a live edit link in a screenshot.

### Split deployment with Vercel

You can host the whole app on one Node host as described above, or use Vercel for the frontend and a separate Node host for Express. Only Express needs the MongoDB URI and owner credentials. Use a persistent replica set such as Atlas. Review the current limits of your chosen services, especially cold starts, upload sizes and request timeouts.

1. Deploy this directory to a Node host with `npm ci` and `npm start`. Set the server environment from `.env.example`, including `HOST=0.0.0.0` if required. Use the port supplied by the host. Keep private environment variables out of the frontend.
2. From the repository root, run the command below with your Express address. The command creates a Vercel configuration that forwards API requests and serves the React routes on direct visits. It will refuse to overwrite an existing configuration. If the API domain changes, update the first destination manually.
3. Commit `vercel.json` with the project and import it on Vercel as a Vite project. Use the repository root, build command `npm run build` and output directory `dist`. Use a single stable production domain.
4. On the **Express** host set `APP_ORIGIN` to that exact frontend origin with HTTPS and restart. Only the canonical public frontend can share assignments. The browser builds each link automatically from that origin and the assignment's stable slug. Preview deployments must use isolated data. Redirect alternative public hostnames to the canonical URL.
5. Sign in on the frontend, publish, and open **Copy link** in a separate signed-out browser. Verify that a refresh still shows the form. Upload a small PDF and retest with the largest PDF the host accepts. Check private editing from the receipt link and confirm the deadline is enforced.

```sh
npm run configure:vercel -- https://api.your-domain.example
```

The example address is illustrative. Do not run `npm run demo` on a public server. On a slow host, allow time for startup before retrying a save. The API uses a request ID to prevent a repeated submission from creating a second revision.

### Optional integrations

- **GitHub.** The server reads public repositories at github.com. Without authentication, requests share the public IP’s GitHub allowance. For larger demos set a public-read-only `GITHUB_TOKEN` on the server and restart. Use `npm run test:github` to check metadata, a branch commit, tree, README and history against GitHub. The sample integration tests use controlled responses so they can run when the network is unavailable.
- **Groq.** Add `GROQ_API_KEY` to the Express environment and restart the server. The default `GROQ_MODEL` is `llama-3.1-8b-instant`. An alternative must support forced function calls and JSON output. Keep credentials server-side. Test first with fictional records. Provider quotas and usage charges may apply.
- **HTML conversion.** With Groq enabled, choose **Convert to HTML with Groq** in the brief step. Confirm what will be shared and check the proposed content before choosing **Use this web page**. A linked document must be uploaded as a PDF or pasted as text. You can always paste HTML directly.
- **Project questions.** In the submitted version, drag the CodeSquare icon to position it. Click it and choose **Allow for this submission**. Ask a specific question. For example, ask how the API limits task results. Click a cited path to inspect its contents. **Suggest scores using the rubric** requests a provisional breakdown. A typed scoring request asks for confirmation. Clear the session with the reset icon. Every newly opened review requires fresh permission.
- **Older API clients.** The original Markdown formatter endpoint remains available to clients using `FORMAT_API_KEY` and `FORMAT_MODEL`. The current HTML and review interfaces use Groq.

See [assistant, branch and export behaviour](docs/review-tools.md) for what the service can read, where limits apply and how to test it.

## Application structure

| Area | Responsibility |
| --- | --- |
| `shared/contracts.ts` | Zod schemas, field policies, validation, presets and rubric rules |
| `client/` | React, TypeScript, React Router, Luxon, Prism and a shared CSS theme |
| `server/app.ts` | Express middleware, cookie sessions, owner setup and error handling |
| `server/assignments.ts` | Drafts, reuse, publishing, brief PDFs and deadline changes |
| `server/submissions.ts` | Candidate access, validation, retries, file membership and transactional revisions |
| `server/github.ts` | Public-repository adapter, versioned requests, preview limits and evidence |
| `server/assistant.ts` | Groq integration, requirement extraction, restricted file selection and validation of suggested scores |
| `server/export.ts` | Owner-only Excel workbook generation |
| `server/reviews.ts` | Owner checks, search, version history, manual marks and notes |
| `server/core.ts` | Native MongoDB driver, typed collections, indexes and shared guards |
| `scripts/` and `tests/` | Synthetic sample workspace, database lifecycle, browser flow and API tests |

The server records both a submission ID and immutable numbered revisions. Every review uses the revision ID as its database key. The current submission contains a small projection for the queue. This keeps the list independent of GitHub availability and file downloads.

See [engineering notes](docs/engineering.md) for examples and trade-offs.

## Tests

| Command | What it checks |
| --- | --- |
| `npm run check` | Strict TypeScript checks, including unused symbols |
| `npm run lint` | Prettier formatting checks |
| `npm test` | Node test runner, production Express handlers, a temporary MongoDB replica set and isolated provider fixtures |
| `npm run build` | Production Vite bundle |
| `npx playwright install chromium` | Install the browser once for end-to-end tests |
| `npm run test:browser` | Build and run an isolated Playwright workflow through a published form, private edits, scoring and history |
| `npm run test:github` | Optional external GitHub smoke test, outside deterministic CI |

The automated Groq tests replace the external network response. The assistant screenshot uses a controlled reply. Live GitHub checks require available API quota. The browser test also exercises production mode using a simulated HTTPS site. It signs in as the recruiter, checks the generated public URL and opens the form in a separate signed-out browser context. All of that traffic stays on the test computer.

The browser script accepts `CHROMIUM_PATH` for an existing Chromium executable. Set `SCREENSHOTS=1` to regenerate the documentation screenshots. CI runs checks, tests, the build and the browser scenario.

## Development assistance

OpenAI Codex helped implement this project and run verification. This workspace did not run the Code0 VS Code extension. The [Code0 activity log](docs/code0-usage.md) is a template pending the developer’s own verified work through that extension.

## Known limitations

- One owner per assignment. The edit link is a bearer credential. There is no email verification or lost-link recovery. When an email is omitted the application cannot enforce one submission per person.
- A commit identifies source content observed by the app. It cannot establish authorship or guarantee long-term availability. Deleted, private or unreachable commits may stop loading. External links can change. Inspectors never execute candidate code.
- The source viewer previews text up to 512 KiB. Truncated trees load by folder. Evidence is heuristic. A discovered test file does not mean its tests passed. The queue shows six rows per page on desktop and five on narrow screens. The API allows up to 25.
- An HTML brief supports static markup and embedded CSS. Scripts, external resources, interactive forms and navigation are restricted. AI document conversion is limited to readable PDFs of up to 12 pages and 15,000 extracted characters.
- Files must be labelled PDFs or HTTPS links. Maximum five items, 5 MiB per PDF and 10 MiB combined. Only PDFs and HTTPS links are supported. Uploaded files are checked for type, size and PDF markers, but there is no malware scanner. Add scanning, quotas, verified identity, retention and deletion controls before a real public hiring campaign.
- The server enforces the deadline on reads and saves. A browser can display previously delivered information until it refreshes. Earlier downloads cannot be revoked.
- The demo is an evaluation environment. Review privacy settings, browser compatibility, load and deployment controls before production use.
