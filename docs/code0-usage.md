# Code0 development activity log

This repository was developed using the **CodeZero (`frigga.code0`)** VS Code extension with **Planned mode** (plan approval gates before edits), task tracking (`.code0/tasks/`), and the dependency **Graph** view. Below are five completed CodeZero activities, what each produced, and how the output was independently verified.

## Summary of 5 Code0 activities

| # | Plan ID | Scope / Branch | Focus |
| --- | --- | --- | --- |
| 1 | `6b2e1f811e966c2ba1d7f004` | Phase 1 foundation | Workspace layout, `CodeSquare` Docker dev container, dependency inventory, runbook |
| 2 | `6b2e2a281e966c2ba1d7f278` | Phase 2 core app | Visual system, publish/intake API, candidate portal, private edit link, queue |
| 3 | `6b2eca8b18b0984e771687d0` | `chore/v4-deps-and-deploy` | Dependencies, `.env.example`, `configure-vercel`, `check-github` |
| 4 | `6b2ececa1e966c2ba1d81b5d` | `feat/v4-contracts-and-core` | Shared contracts, step validation, origin/limit guards, GitHub branch metadata |
| 5 | `6b2ed3ee18b0984e77168922` | `feat/motion-and-vectors` | 14 original SVGs, motion/vector reveals, removing raster `shapes.webp`, client shell |

---

### 1. Phase 1 foundation & Docker environment
- **Plan:** `6b2e1f811e966c2ba1d7f004`
- **How Code0 helped:** Scoped the initial JavaScript workspace layout, Docker development container (`CodeSquare`), dependency inventory, and Phase 1 runbook through an approved plan before writing files.
- **Independent verification:** Confirmed container startup, MongoDB replica-set connectivity, and dev server reachability via Docker Compose (`localhost:3000` API and `localhost:5173` Vite frontend).
- **Outcome:** Established a reproducible containerized environment used for all subsequent lint, syntax, build, and integration-test checks.

### 2. Phase 2 core workflow & visual system
- **Plan:** `6b2e2a281e966c2ba1d7f278`
- **How Code0 helped:** Structured the recruiter screens, publish and intake API, candidate submission flow, private edit receipt link, review queue, and motion/UI alignment in sequential gated tasks.
- **Independent verification:** Exercised the end-to-end flow locally (create/publish assignment → candidate submit → private edit → review queue status reset → deadline enforcement) and split the work into clean sequential branches with a backup safety branch before moving forward.
- **Outcome:** Core MERN workflow (MongoDB transactions, immutable revisions, manual scoring, queue filtering) functioning end to end.

### 3. Deployment helpers & dependency preparation (`chore/v4-deps-and-deploy`)
- **Plan:** `6b2eca8b18b0984e771687d0`
- **How Code0 helped:** Updated dependency declarations and `.env.example`, implemented `scripts/configure-vercel.js` (origin validation, rewrites, security headers, overwrite protection), and extended `scripts/check-github.js` while leaving all changes unstaged for review.
- **What went wrong / independent verification:** Host `npm install --ignore-scripts` failed on macOS (`SecItemCopyMatching failed -50`). Rather than forcing edits to the lockfile, Code0 stopped cleanly; dependency installation, lockfile updates, unit checks (10 invalid origins rejected, 8 rewrites / 4 security headers, 8 simulated GitHub cases), and full tests were run inside the `CodeSquare` Docker container.
- **Outcome:** Verified deployment/smoke scripts and clean dependency state with no unintended files touched.

### 4. Shared contracts, origin guards & GitHub branch core (`feat/v4-contracts-and-core`)
- **Plan:** `6b2ececa1e966c2ba1d81b5d`
- **How Code0 helped:** Updated `shared/contracts` (review brief, brief length limit, Developer preset, shared step validation, branch/commit/comparison schemas), server origin validation and request limits, and GitHub branch exploration with commit parent metadata.
- **What went wrong / independent verification:** Host checks hit missing `tsc` (command not found) and `/var/run/docker.sock` permission denial. Verified `git diff --check` and then executed full lint, checks, build, `npm test`, and `npm run test:github` inside the `CodeSquare` container.
- **Outcome:** Clean shared contract layer and branch-exploration backend ready for the UI graph and reader.

### 5. Motion, vector artwork & client shell (`feat/motion-and-vectors`)
- **Plan:** `6b2ed3ee18b0984e77168922`
- **How Code0 helped:** Updated the brand mark, added the pointer asset and 12 original SVGs (14 SVGs validated), removed the legacy raster `shapes.webp`, and wired screen transitions, theme reveals, reduced-motion support, `Screens`, `linkFor`, and `useUnsavedDraft`.
- **Independent verification:** Validated all 14 SVGs, checked `git diff --check` to ensure all 23 file changes stayed in scope, and verified the production Vite bundle and container runtime.
- **Outcome:** Lightweight vector-first UI with consistent light/dark theme reveals and reduced-motion accessibility.

---

## CodeZero Graph inspection

Inspecting the repository in CodeZero's **Graph** view (`Files` mode, `77 nodes · 175 edges · 1 unconnected hidden`) confirmed the codebase structure after the JavaScript migration:

- **`client/` (blue cluster):** `main.jsx`, `workspace.jsx`, `builder.jsx`, `portal.jsx`, `reader.jsx`, `source.jsx`, `ui.jsx`, and `visual.jsx`, anchored around `react` and `lucide-react`.
- **`shared/contracts.js` (purple bridge node):** Serves as the sole bridge between `client/` and `server/`—no direct cross-layer imports exist between frontend and backend modules.
- **`server/` (orange) & `scripts/` (green):** `app.js`, `core.js`, and `assistant.js` act as the central backend hubs fanning out to route handlers and scripts.

This highlighted `shared/contracts.js`, `server/core.js`, `server/app.js`, and `client/ui.jsx` as the main high-degree blast-radius modules where changes require re-testing both sides of the stack.

## Additional verification notes

Subsequent work—including the JavaScript migration (`refactor/javascript`), Vite automatic JSX fix (`vite.config.js`), Groq `openai/gpt-oss-20b` fallback handling, assistant Markdown/resizable chat UI, editable/deletable review notes, Render Docker deployment (`Dockerfile.prod`, `render.yaml`), and optional masked Langfuse telemetry—was verified with `npm run lint`, `npm run check`, `npm run build`, `npm test` (20/20 passing), Docker smoke testing, and GitHub Actions CI (`verify` including Playwright `test:browser` + `docker-build` + Render deploy hook).
