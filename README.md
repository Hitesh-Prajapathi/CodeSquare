# CodeSquare

A MERN application for collecting technical assignments and reviewing the exact version a candidate submitted.

A recruiter can publish an existing brief or a form, a candidate can correct an entry before its deadline, and the reviewer can annotate source lines and score one specific revision. A later push to GitHub never silently changes the code under review.

[Captioned UI tour](docs/CodeSquare-UI-Tour.mp4) · [Light workspace](docs/screenshots/assignments.png) · [Dark workspace](docs/screenshots/dark.png) · [Interface guide](docs/interface.md)

## Features

- Reuse earlier assignments, attach a PDF or HTTPS brief, publish Markdown instructions, or collect just a form. Choose required fields, custom questions and a scoring rubric.
- Review a live preview while editing. Draft progress, delivery deadlines and review counts come from MongoDB.
- Share an assignment link. Candidates can submit a public GitHub project and supporting documents, download a receipt and make corrections with a private edit link.
- Browse a pinned repository, read a README, follow commits, inspect stack indicators, leave notes on selected lines and score a revision manually.
- Switch between light and dark themes, filter queues and return to the last candidate. The narrow layout switches between Files, Code and Review.

![CodeSquare review workspace showing a note attached to a source range](docs/screenshots/note.png)

## Run the local demo

Use Node.js 24 LTS with npm. From the directory containing this README, run the following commands.

```sh
npm ci
npm run demo
```

Open [localhost:3000](http://localhost:3000) and choose **Enter demo workspace**. The demo uses a real temporary single-member MongoDB replica set. On first launch it downloads a platform-specific MongoDB binary, so allow time and network access for setup. No Atlas account, GitHub token or AI key is required for the sample workflow. The records disappear when you stop the process with Control+C.

If a download is blocked and you already have MongoDB installed, point the runner at your local executable. The test suite accepts the same environment setting.

```sh
MONGOMS_SYSTEM_BINARY="$(command -v mongod)" npm run demo
```

Use fictional records only. The demo listens on loopback. Links created on localhost work on the same machine. A shared deployment needs a reachable HTTPS origin and persistent database.

## Try one complete review

1. Open **Full-stack engineering** and select **Asha Rao**. The built-in Orbit repository is fictional and available only in demo mode.
2. Open **server → routes → tasks.ts**. Click line 6, then Shift-click line 10. Use the Note action, enter an observation and choose **Add note to draft**, then **Save draft**. Reopen the note to return to that range.
3. Return to **Assignments** and select **New assignment**. Enter a title and future deadline, select the Quick preset and turn on Project title, Live site and Additional documents. Choose Single score, preview the page and publish it.
4. Open the public link. Submit sample details using **Use sample repository**, or enter a public GitHub repository URL. Supply a document title with a PDF or an HTTPS link. Save the private receipt before closing the tab.
5. As the owner, score the entry and mark it Reviewed. Use the private link to change the live site. The queue now shows one entry with a new revision marked Unreviewed. Choose the previous revision to see the original score in read-only mode.
6. Use **Edit deadline** in the queue to move the cutoff into the past. Check that public and private student routes close. Set a future cutoff to reopen the same links.

[Assignment cards](docs/screenshots/assignments.png) · [Form builder](docs/screenshots/builder.png) · [Candidate page](docs/screenshots/candidate.png) · [Queue](docs/screenshots/queue.png) · [Reader](docs/screenshots/review.png) · [Mobile](docs/screenshots/mobile.png)

## Run with persistent data

1. Use an Atlas deployment or a local MongoDB replica set supporting transactions. Include the intended database name in the connection string. A standalone MongoDB process lacks the transaction support used here.
2. Run `npm ci` and `cp .env.example .env`. Set `MONGODB_URI`, `OWNER_EMAIL` and a unique `OWNER_PASSWORD` of at least 12 characters. The owner is created on first run. Changing the environment password later does not reset an existing account.
3. Use `npm run build` followed by `npm start`. Visit [localhost:3000](http://localhost:3000). Normal mode never inserts demo candidates. For development, `npm run dev` starts the API on 3000 and Vite on 5173. Open the Vite address. The dev proxy defaults to port 3000.
4. To serve behind HTTPS, configure `APP_ORIGIN` as the exact browser origin without a trailing slash. The backend defaults to 127.0.0.1. Set `HOST` explicitly if your deployment requires a different bind address. Use TLS, protect secrets, and review the limitations below before any real intake.

### Sharing after deployment

Serve the production build at the root of one public HTTPS domain. React uses relative API URLs under `/api/v1`. Express already serves the compiled frontend and falls back to the React router for public and private deep links. A reverse proxy should forward these paths to the application.

The share dialog constructs `/a/<slug>` on the current browser origin. Set the server environment variable `APP_ORIGIN` to that exact origin, for example `https://codesquare.example` without a trailing slash. Redirect alternate domains to that address. On hosts that require it, set `HOST=0.0.0.0` and use their assigned `PORT`. Publish with persistent data and verify the copied link on a second device while signed out. A local demo link only works on the same computer.

The private receipt uses `/edit/<submissionId>#<secret>`. A candidate must retain the whole link. CodeSquare removes the fragment from the address bar after opening it. Reopen the complete original link after a refresh. Never publish the receipt or commit a live edit link in a screenshot.

### Optional integrations

- **GitHub.** The server reads public repositories at github.com. Without authentication, requests share the public IP’s GitHub allowance. For larger demos set a public-read-only `GITHUB_TOKEN` on the server and restart. Use `npm run test:github` to check metadata, a branch commit, tree, README and history against GitHub. The sample integration tests use controlled responses so they can run when the network is unavailable.
- **Brief formatter.** Set `FORMAT_API_KEY` and `FORMAT_MODEL` for an OpenAI Chat Completions model supporting JSON mode. The owner explicitly confirms sending the brief to the provider and reviews the draft before applying it. Usage may incur charges. Manual Markdown works without credentials. The formatter cannot evaluate candidates or run interviews.

## Application structure

| Area | Responsibility |
| --- | --- |
| `shared/contracts.ts` | Zod schemas, field policies, validation, presets and rubric rules |
| `client/` | React, TypeScript, React Router, Luxon, Prism and a shared CSS theme |
| `server/app.ts` | Express middleware, cookie sessions, owner setup and error handling |
| `server/assignments.ts` | Drafts, reuse, publishing, brief PDFs and deadline changes |
| `server/submissions.ts` | Candidate access, validation, retries, file membership and transactional revisions |
| `server/github.ts` | Public-repository adapter, versioned requests, preview limits and evidence |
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

The browser test also exercises production mode using a simulated HTTPS site. It signs in as the recruiter, checks the generated public URL and opens the form in a separate signed-out browser context. All of that traffic stays on the test computer.

The browser script accepts `CHROMIUM_PATH` for an existing Chromium executable. Set `SCREENSHOTS=1` to regenerate the documentation screenshots. CI runs checks, tests, the build and the browser scenario.

## Development assistance

OpenAI Codex helped implement this project and run verification. This workspace did not run the Code0 VS Code extension. The [Code0 activity log](docs/code0-usage.md) is a template pending the developer’s own verified work through that extension.

## Known limitations

- One owner per assignment. The edit link is a bearer credential. There is no email verification or lost-link recovery. When an email is omitted the application cannot enforce one submission per person.
- A commit identifies source content observed by the app. It cannot establish authorship or guarantee long-term availability. Deleted, private or unreachable commits may stop loading. External links can change. Inspectors never execute candidate code.
- The source viewer previews text up to 512 KiB. Truncated trees load by folder. Evidence is heuristic. A discovered test file does not mean its tests passed. The queue shows six rows per page on desktop and five on narrow screens. The API allows up to 25.
- Files must be labelled PDFs or HTTPS links. Maximum five items, 5 MiB per PDF and 10 MiB combined. ZIP is disabled. Uploaded files are checked for type, size and PDF markers, but there is no malware scanner. Add scanning, quotas, verified identity, retention and deletion controls before a real public hiring campaign.
- The server enforces the deadline on reads and saves. A browser can display previously delivered information until it refreshes. Earlier downloads cannot be revoked.
- The demo is an evaluation environment. Review privacy settings, browser compatibility, load and deployment controls before production use.
