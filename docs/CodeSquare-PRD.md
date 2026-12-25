# CodeSquare

**Product requirements document**

Version 1.0, 24 December 2026. Frigga Cloud Labs internship challenge.

**Due Saturday, 26 December 2026 at 10:24 AM IST.**

**One link for the assignment. One editable submission per candidate. One review tied to the exact version submitted.**

A recruiter can use an existing brief or publish a structured assignment page. A student can update their submission until the deadline. A reviewer can open a specific revision, inspect its repository and record a decision with evidence.

The written requirements govern behaviour. Screen illustrations use fictional data. Limits, technical choices and release priorities below are proposed defaults for this build. No installation, implementation or test completion is implied.

## 01. Set up Code0 on your Mac

Do this in VS Code before feature work. The Frigga assignment requires 3–5 real Code0 activities. You need access to the extension, a Frigga account and a working chat provider. [1–3]

### Choose the provider

| Route | What to do | Who supplies the model |
| --- | --- | --- |
| Codex CLI · preferred | Install and sign in locally. Choose Codex in a CodeZero conversation. | Your eligible ChatGPT subscription or separately billed OpenAI API usage. |
| OpenRouter · alternative | In CodeZero Settings, connect OpenRouter. Select a model explicitly marked free. | OpenRouter free models have availability and usage limits. Check the selection. |

**Code0 is a VS Code extension.** Its listing documents these provider routes. Do not assume an unlimited Frigga LLM allowance, or access for a deployed web application.

### First-time setup

1. **Isolate the project.** Open only the CodeSquare folder in a fresh VS Code window. Confirm Git, Node and npm are installed. Initialise Git if needed. Create a README and .gitignore, exclude real .env files and commit the clean scaffold. Keep employer and client repositories outside this window.
2. **Install the extension.** Open Extensions with Shift+Command+X. Search for `@id:frigga.code0`. Check the ID against the [Marketplace listing](https://marketplace.visualstudio.com/items?itemName=frigga.code0), install CodeZero and open its Activity Bar icon.
3. **Sign in to Frigga.** Complete the email verification if prompted. Select a workspace you control. Check who can access the resulting repository graph before sharing anything.
4. **Connect the provider.** For Codex, use the integrated terminal. Skip installation if the CLI already works. If you prefer OpenRouter, use its connection flow above and skip these commands.

```sh
npm install -g @openai/codex
codex --version
codex login
codex login status
```

5. **Finish in CodeZero.** Complete the browser sign-in if needed. In the Files view use + to add only CodeSquare. Check “Code Zero: Show Indexing Status”. Start a chat, choose the provider and verify the header. Run the smoke test in §02.

> **Keep source access narrow.** The listing describes local indexing and an organisation-visible graph. Inspect `code0.repoScanRoots` if other checkouts appear. Never add work repositories, credentials or real applicant records.

## 02. Verify access and record real use

Ask Code0 to explain a file you know. Compare its answer with the actual file before allowing an edit. A separate Codex chat does not demonstrate Code0 usage.

### Smoke test inside CodeZero

```text
Read the committed README for CodeSquare. Identify the project goal and
quote the heading that supports it. Which files did you inspect? Distinguish
the committed version from local edits. Do not change anything.
```

| If this happens | Recovery |
| --- | --- |
| Codex missing | Run `command -v codex` and `codex login status` inside VS Code. Reopen VS Code after a PATH change. Confirm the chat header or switch to OpenRouter. |
| Wrong or empty index | Check the selected organisation, Git root and first commit. Check indexing status. Verify the active branch and ask about one known path. |
| Frigga sign-in blocked | Record the error privately and seek access from Frigga. Continue independent work. Do not present another assistant’s output as Code0 work. |

### Five candidate activities for the README

These are prompts to use during implementation. Select 3–5 completed activities and record what actually happened.

| Ask Code0 to… | Independently verify with… |
| --- | --- |
| Trace which form fields reach MongoDB. | A direct API request containing a hidden field and a missing required field. |
| Find races between an edit and a deadline change. | A controlled clock, two concurrent requests and a database read after both settle. |
| Review commit selection after a candidate edits a link. | Two commits and one metadata-only save. Inspect every stored SHA. |
| Find unsafe paths in the repository viewer. | A huge file, a binary file, raw HTML in Markdown and an inaccessible commit. |
| Check whether a changed submission can inherit marks. | A completed review on revision 1 followed by a new revision and a stale save attempt. |

### Capture evidence while working

For each entry in `docs/code0-usage.md`, record date, provider, problem, actual prompt, suggestion, what you accepted or rejected and why, verification command or manual steps, observed result and the relevant commit. Link the log and summarise the activities in the README. Redact identifiers, tokens and private links from screenshots.

> **Development and runtime are separate.** The recruiter’s optional AI formatter needs its own server-side integration. CodeSquare must still publish assignments when that provider is absent.

## Contents

**Setup**

- [01. Set up Code0 on your Mac](#01-set-up-code0-on-your-mac)
- [02. Verify access and record real use](#02-verify-access-and-record-real-use)

**Product**

- [03. Product promise and scope](#03-product-promise-and-scope)
- [04. Routes, ownership and states](#04-routes-ownership-and-states)

**Recruiter**

- [05. My assignments and reuse](#05-my-assignments-and-reuse)
- [06. Publish without retyping the brief](#06-publish-without-retyping-the-brief)
- [07. A consistent assignment page](#07-a-consistent-assignment-page)
- [08. Build the submission form](#08-build-the-submission-form)

**Candidate**

- [09. Submit a project](#09-submit-a-project)
- [10. Supporting documents and links](#10-supporting-documents-and-links)
- [11. Return and edit privately](#11-return-and-edit-privately)
- [12. Deadline and repository version](#12-deadline-and-repository-version)

**Review**

- [13. A queue for human review](#13-a-queue-for-human-review)
- [14. Inspect the submitted code](#14-inspect-the-submitted-code)
- [15. Evidence, commits and notes](#15-evidence-commits-and-notes)
- [16. Score the current revision](#16-score-the-current-revision)

**Design**

- [17. One design system for every route](#17-one-design-system-for-every-route)
- [18. Layout and interaction details](#18-layout-and-interaction-details)

**Engineering**

- [19. System architecture](#19-system-architecture)

**Data**

- [20. MongoDB record design](#20-mongodb-record-design)
- [21. Query paths and worked records](#21-query-paths-and-worked-records)
- [22. Safe writes under concurrency](#22-safe-writes-under-concurrency)

**API**

- [23. Owner API contract](#23-owner-api-contract)
- [24. Public and candidate API contract](#24-public-and-candidate-api-contract)
- [25. Reviewer API and failure contract](#25-reviewer-api-and-failure-contract)

**Integration**

- [26. GitHub integration and limits](#26-github-integration-and-limits)

**Quality**

- [27. Privacy, reliability and performance](#27-privacy-reliability-and-performance)
- [28. Acceptance tests for intake](#28-acceptance-tests-for-intake)
- [29. Acceptance tests for review](#29-acceptance-tests-for-review)

**Delivery**

- [30. Build order and fallback decisions](#30-build-order-and-fallback-decisions)
- [31. Demonstration and release checklist](#31-demonstration-and-release-checklist)
- [32. Decision and coverage register](#32-decision-and-coverage-register)

**Examples**

- [33. One configuration, three surfaces](#33-one-configuration-three-surfaces)
- [34. Walk through one edited submission](#34-walk-through-one-edited-submission)

**Sources**

- [35. Primary references](#35-primary-references)

## 03. Product promise and scope

A reviewer should be able to open a submission, find its technical evidence and leave a review without copying links between a spreadsheet, GitHub and a second scoring tool.

### What success looks like

| Person | Job | Acceptance signal |
| --- | --- | --- |
| Recruiter | Share an existing assignment without retyping it. | Publish a form with only a title, deadline and preset. The same link opens for every student. |
| Candidate | Correct an accidental submission before time runs out. | Save an edit, see a new revision and timestamp, then lose access at the stated cutoff. |
| Reviewer | Explain a mark using the submitted code. | Return from a saved note to the same commit, path and lines after the branch changes. |

### Release priorities

**P0 · submission build.** Sign-in for the assignment owner, history cards, reuse, three brief modes, a configurable form, a preview, share link, server-checked public GitHub access, labelled PDF or link attachments, private edits, editable deadline, a revision-aware queue, repository browser, evidence, notes and manual scoring. Tests and documentation ship with these workflows.

**P1 · enhancements after the core path passes.** AI-assisted brief formatting, printable export refinements, richer file search, commit categories and a comparison link to the current branch. A static structured page and browser print must already work in P0.

**Outside this release.** No AI interview, generated interview questions, candidate answer summaries, AI scoring, ranking, chat or voice. No applicant tracking pipeline, ZIP ingestion, private repositories, candidate code execution, deployment crawling, plagiarism detection or automated mail delivery. No “Attention Required” queue.

### Product constraints

- The assignment owner acts as both recruiter and reviewer. Separate reviewer invitations and team permissions can follow a later product decision.
- Public submission links are distributed by the owner. Candidates need no account. A private edit link proves possession, without verifying identity or repository authorship.
- A published brief can stand alone. Published content that collects submissions requires a deadline. Existing documents and form-only links are first-class routes.

> **Release test.** Give an evaluator the public GitHub repository, local run instructions and synthetic demo data. They should be able to submit CodeSquare to itself and inspect the exact submitted version.

## 04. Routes, ownership and states

Three different access paths keep a shareable assignment separate from a private submission and from a reviewer’s assessment.

| Surface | URL pattern | Access and primary action |
| --- | --- | --- |
| Sign-in | `/login` | Owner starts an authenticated session. |
| My assignments | `/assignments` | Owner opens, creates or reuses a card. |
| Builder | `/assignments/:id/edit` | Owner edits a draft or changes a live deadline. |
| Public page | `/a/:slug` | Anyone with the link can see the permitted brief or start a submission while open. |
| Private return | `/edit/:id#key` | Holder of the private link opens only their own saved entry while open. |
| Review queue | `/assignments/:id/submissions` | Owner searches and filters current submissions. |
| Review workspace | `/review/:id/r/:n` | Owner reads revision n. Only the latest revision accepts review writes. |

### Three small state machines

| Record | States | Transitions |
| --- | --- | --- |
| Assignment | Draft, Published, Open, Closed | Publish a brief alone to Published. A collecting assignment is Open while server time is before its cutoff and Closed thereafter. A future extension reopens it. |
| Candidate entry | No submission, Saved, Locked | First success creates revision 1. Changes create later revisions under the same ID. Locked is derived from the assignment. |
| Current review | Unreviewed, In review, Reviewed | Opening is read-only. Saving notes or marks starts a review. Completing it marks it Reviewed. Every new candidate revision starts Unreviewed. |

### Rules used by every module

1. No public or candidate response includes reviewer notes, scores, owner credentials, other students or internal file identifiers unrelated to that response.
2. Every saved revision is immutable. Changes to deadline or review state do not create a submission revision. A successful candidate change does.
3. Server time determines access. Neither a browser countdown nor Git timestamps control eligibility. An expired assignment returns only a closed notice on candidate routes.
4. Every private operation resolves ownership through the assignment or edit credential. Knowing a database ID alone grants no access.

> **Single source of truth.** The published form determines accepted keys. The current revision determines what is reviewed. The assignment deadline determines whether a student may read or write.

## 05. My assignments and reuse

**HOME-01.** Start on a compact grid of assignment cards. Each card gives the owner a useful next action. An empty workspace offers “Use an existing brief” and “Create submission link”.

> **Screen detail.** The top row contains the page title and New assignment. Cards below each show one state, assignment title, count or last save, cutoff, primary action and Reuse.

### Card behaviour

| State | Primary action | Secondary actions |
| --- | --- | --- |
| Draft | Continue setup | Preview, duplicate or discard draft with confirmation. |
| Open | View submissions | Copy link, change deadline, preview, reuse. |
| Closed | View submissions | Reopen with a future cutoff, reuse. |
| Published brief | View page | Copy link, print, reuse with collection enabled. |

**HOME-02 · Reuse.** Duplicate title with a “Copy” suffix, brief content, active questions, field policies, evidence rules and rubric. Clone any uploaded brief into the new owner-scoped draft. Clear the slug, deadline, candidates, edit credentials, reviews, notes and counts. Require a new publish action.

**HOME-03 · Find.** Search title, filter by state, then sort by last activity with a stable ID tie-breaker. A failed card load offers Retry. Empty search results offer Clear filters. A duplicate action shows progress and disables repeated clicks.

> **Acceptance.** Reusing a closed assignment with 38 submissions must give the owner a new private draft with zero submissions. Editing that draft leaves every original record intact.

## 06. Publish without retyping the brief

**PUB-01.** Start with “What do you already have?” Choose one presentation mode. Independently choose whether this link accepts submissions.

| Mode | Owner supplies | Student receives |
| --- | --- | --- |
| Form only | Short title, deadline and form preset. Skip the brief step. | Direct link to the configured form. Use this when the brief was shared elsewhere. |
| Existing document | Title and one PDF or external HTTPS document link. | A labelled download or external link and, if enabled, the form below it. |
| Structured page | Paste prepared text, use the format action or edit sections. | A consistent HTML brief with optional form and print stylesheet. |

**PUB-02 · Delivery.** With collection off, publish a shareable read-only brief. The original PDF stays downloadable. “Print / Save PDF” uses the browser print dialog and omits form controls. A form-only page with collection off is invalid. A printable structured page may accompany a collecting link.

### Builder sequence

1. **Content.** Select a route, enter a title and supply content only if applicable. Preserve unsaved text when switching tabs. Ask before clearing a previously attached file.
2. **Submissions.** Choose a preset, adjust visible and required fields, edit questions, select supporting documents and set the deadline with timezone. Skip this step for brief-only links.
3. **Review settings.** Choose a rubric and any evidence checks. These settings are private unless the owner explicitly includes criteria in the brief.
4. **Preview and publish.** Render the real candidate component on desktop and mobile. Show deadline, required fields, links and collection status. Preview never writes a submission. Publish once, generate a random public slug and show Copy link and Open page. The recruiter decides where to share it.

### PUB-03 · What stays editable

Save draft changes explicitly with an unsaved-change warning. Freeze form shape, brief and rubric at publication for this first version. Allow deadline changes at any time. Use Reuse for a changed prompt or field set. Explain this before Publish. Publishing retries must return the existing link.

> **Acceptance.** A recruiter with instructions already in an email can publish a submission link without retyping the brief or adding questions. A recruiter with a PDF can publish that PDF alone.

## 07. A consistent assignment page

**BRIEF-01 · P0.** Treat the brief as data. The React renderer owns typography, spacing, print behaviour and the position of the submission action. A recruiter can paste instructions, preview and publish without a model call.

### What the formatter may change

| Element | Behaviour |
| --- | --- |
| Header | Use the owner-confirmed title, organisation label if provided, and authoritative deadline from settings. |
| Sections | Offer Overview, Tasks, Deliverables, Evaluation and Resources. Keep unknown material under Additional instructions. Allow rename, reorder and remove. |
| Dates and scoring | Highlight conflicting dates, amounts or percentages for resolution. The saved cutoff and rubric can only change in their settings. |
| Links and prose | Render paragraphs, bullet lists and validated links. Treat text as untrusted. Block scripts, raw HTML, embeds and remote image loads. |

### BRIEF-02 · Optional AI formatting

Offer **Format with AI** only when a server provider is configured. Explain that only the pasted brief text goes to the selected provider and require a deliberate click. Exclude repository files, scores, applicant details and tokens. A PDF can stay attached as supplied. Paste its text to reformat it.

```json
{
  "sections": [
    {"heading": "Deliverables", "items": ["Public GitHub URL", "README"]},
    {"heading": "Resources", "items": ["Use the supplied starter project."]}
  ],
  "warnings": []
}
```

Constrain output to a validated structure, up to 12 sections and 20,000 input characters. Use a fixed instruction to preserve requirements and avoid new facts. Never accept executable markup. Show source and proposed sections side by side. Confirm the result explicitly before applying. Allow undo to original text.

**BRIEF-03 · Failure.** On missing provider, rejection, malformed data or a 15-second timeout, retain the source and offer manual formatting. Never auto-publish. A failed AI call must not block the plain-text or existing-document path.

> **Acceptance.** Paste a brief containing “Saturday 10:24 AM” while settings show 11:00 AM. Preview displays the configured cutoff and asks the owner to resolve the discrepancy. The formatter cannot silently extend submissions.

## 08. Build the submission form

**FORM-01.** See §33 for the saved configuration. Each field has a visibility switch and a Required checkbox. Turning a field off also clears Required and removes it from the preview and request schema. Re-enabling starts it as optional. Store stable field IDs independently of labels.

| Field group | Developer preset | Validation when present |
| --- | --- | --- |
| Full name, email | Both required | Trim name to 1–100 characters. Validate email. Trim and lowercase it for lookup. |
| College, contact, GitHub profile | Off | College up to 150 characters. Contact up to 30. GitHub profile must identify a user URL. |
| Project title and summary | Title required, summary optional | 1–120 and 1–2,000 characters respectively. No whitespace-only values. |
| Public GitHub repository | Required | Validate the URL, public visibility and a resolvable commit. See §12. |
| Live site, demo video | Optional | Absolute HTTPS links without embedded credentials. Up to 2,048 characters each. |
| Technology stack | Optional | Up to 15 tags of 40 characters. Trim and deduplicate. |
| Additional documents | Optional | Up to five titled items, each with a PDF or one HTTPS link. |
| AI development disclosure | Off | Optional configurable text question about tools, tasks and verification. No model analysis. |

**FORM-02 · Presets.** The quick preset requires name, email and repository. The document preset requires name, email and a labelled document. Allow changes to every field. Require at least one mandatory deliverable among repository, live site, demo or documents. Warn when email is optional or off because duplicate detection then has limited coverage.

### FORM-03 · Questions are suggestions

Display three unselected suggestions. “What was technically hardest?”, “Which design decision mattered most, and why?” and “What would you improve with another 48 hours?” Let the owner insert, edit, reorder, mark required, write new questions or remove all. Cap at ten, 250 characters per prompt and 2,000 per answer. Answers use question IDs.

> **Acceptance.** Disable GitHub and remove every question. A document-only submission succeeds with the required labelled file or link. A hidden repository value sent directly to the API is rejected. A required upload group cannot be satisfied by a blank row.

## 09. Submit a project

**SUB-01.** The shared link opens the chosen brief and form. Place the exact cutoff and time remaining near the title. Offer “Go to submission” on long briefs. Keep the primary action visible at the end of the form.

> **Screen detail.** Place the verified status inside the repository field. Keep the disabled ZIP option and explanation visible. Display the titled document and Replace action below it. End with Submit project and an edit-until reminder.

### The validation sequence

1. Render the published configuration. Show only enabled fields, required indicators, a short privacy notice and a labelled external-link destination where appropriate.
2. On repository blur or “Check”, validate its format locally before asking the server. Show Checking, Public, Unavailable or Retry. Invalidate a result if the URL changes. Ignore late results for a previous input.
3. On Submit, keep the form in memory while the server rechecks active fields, repository and deadline. Disable repeat clicks. Move focus to a linked error summary if something fails.
4. A committed response shows a receipt ID, revision, time, short SHA where applicable and a private edit link. Explain how to refresh a submission after a new push and when access ends.

**SUB-02 · Error copy.** “We couldn’t verify a public repository at that address. Check the URL and visibility.” For a GitHub outage, use “GitHub didn’t respond. Your changes haven’t been saved. Retry before the deadline.” Avoid calling an inaccessible repository definitively private. [4, 9]

> **ZIP policy.** In the project-source group show a disabled grey “Upload ZIP” control with the visible hint “Unavailable in this release. Use a public GitHub link.” When the source group is hidden, show the disabled ZIP option only in builder settings.

## 10. Supporting documents and links

**DOC-01.** An attachment is a named resource. A student chooses the heading a reviewer will see, then selects either Upload PDF or Add link. The heading belongs to the item even if its source changes.

| Interaction | Required outcome |
| --- | --- |
| Add document | Start a blank row with Title and a choice of source. Example titles include Architecture, Test report and Code0 log. |
| Choose a file | Show filename, size, validation state and Remove. Accept one PDF up to 5 MiB per row. |
| Choose a URL | Show the destination hostname and an editable HTTPS field. Never fetch arbitrary user-supplied links on the server. |
| Change type | Confirm before clearing a populated source. Preserve the title. Reject both a file and a URL in the same item. |
| Edit an existing item | Rename, reorder, replace or remove. A required group retains at least one valid item. Earlier revisions retain their references. |
| Review | Show the candidate’s title, type and size or hostname. Use a protected download action for files and an external-link indicator for links. |

### DOC-02 · Proposed first-release limits

Up to five items per submission. Titles are 1–80 trimmed characters. Require the source for every submitted row. Limit combined PDF bytes to 10 MiB per revision, including retained files. A recruiter’s existing brief permits one PDF up to 5 MiB or one link. DOCX, ZIP and executable files are unsupported. Offer a link for other formats.

### DOC-03 · Safe handling

Accept multipart submissions with a JSON manifest and numbered file parts. Match every part exactly once. Reject extra parts, unsupported extensions, wrong MIME types, inconsistent signatures and oversized payloads. Enforce bounds while streaming. Use generated asset IDs and sanitised download names. Do not render arbitrary uploaded documents inline. [14]

Only an authorised reader can fetch an asset through its owning record. Public brief files and private student files have separate routes. Serve downloads with attachment disposition and `nosniff`. Files remain untrusted. Before opening a public production intake, add malware scanning, retention controls and storage quotas.

> **Acceptance.** Replace “Architecture” PDF with a link on revision 2. The current review opens the link. Revision 1 still resolves to the original PDF for the owner. Another candidate cannot fetch either private record by guessing an ID.

## 11. Return and edit privately

**EDIT-01.** After a successful submission, provide a private return link. The common assignment link never lists entries or retrieves a student’s work by name, email or public receipt ID.

### A practical access model for the demo

1. The browser creates a high-entropy random edit secret with Web Crypto for the first submission. Hold it only in memory until success. Send it over HTTPS in a dedicated redacted header. The server stores only its digest. The submission ID and secret are different values.
2. After success, show “Copy private edit link” and “Save receipt”. The link embeds the secret in a URL fragment. A return page reads it, removes the fragment from browser history and supplies it in the private request header. Never send it as a query string.
3. Validate the secret, assignment and cutoff on every candidate read, file download and update. Keep the proof in memory for that page. Use `no-store`, a restrictive referrer policy and no third-party scripts. Explain that refresh may require reopening the saved link.
4. Return the candidate’s latest allowed values. Offer Cancel, Save changes and, if applicable, Update to latest commit. Saving unchanged data is a no-op. Show revision and server time after an actual change.

### EDIT-02 · Conflicts and recovery

| Condition | Response |
| --- | --- |
| Same email submits again | One entry per assignment and normalised non-empty email. Return a generic conflict. Suggest the saved private link without revealing any submitted details. |
| Email hidden or omitted | Use the issued private link as the only identity mechanism. A different browser can create a second entry. Disclose this limitation in the builder. |
| Email corrected | Require the existing secret and recheck uniqueness. Editing contact information does not rotate the private key. |
| Two tabs open | Require the revision the student started from. Reject a stale write with 409 and offer Reload. Never silently overwrite a later save. |
| Lost or leaked link | Anyone holding the link can edit until close. No email-only recovery, reset flow or identity verification in v1. Use test records for the public demo. |

> **Receipt copy.** “Save this private link now. It lets anyone who has it view and change your submission until the deadline. Pushing to GitHub alone won’t update your submitted code.”

## 12. Deadline and repository version

**TIME-01.** Store the deadline as a UTC instant and retain the IANA timezone used for display. Use an explicit date, time and zone in the builder. The displayed countdown is derived from server time. The authoritative check occurs at admission to the final database write after validation.

| Example in Asia/Kolkata | Expected result |
| --- | --- |
| 26 Dec 2026, 10:23:59 IST | Eligible if validation has finished and the server admits the write before close. |
| 26 Dec 2026, 10:24:00 IST | Closed. UTC equivalent is 04:54:00Z. Reject new submissions, edits and subsequent candidate reads. |
| Owner extends to 11:00 AM | The same public link and valid private links reopen. Old reviews remain intact until a candidate actually changes the entry. |

**TIME-02.** Shortening a deadline requires a confirmation with old and new local times, affected entry count and immediate-close warning when applicable. Record owner, server time and both instants. Never delete entries accepted under an earlier cutoff. Refresh time on focus and at least every 30 seconds. Clear candidate data from the screen on expiry. Already delivered copies cannot be revoked.

### PIN-01 · What counts as submitted

| Candidate action | Stored reference |
| --- | --- |
| First submit or new repository | Resolve the public default branch at final validation. Save the full commit SHA, tree SHA, repository ID, owner/name, branch and observation time. |
| Edit text, links or documents | Keep the existing commit. Revalidate any included repository and pinned reference. Show the SHA before Save. |
| Push to GitHub only | No change in CodeSquare. The candidate must return and choose Update to latest commit. See §34. |
| Update to latest commit | Display the proposed SHA. Require confirmation. If the branch moves again, return 409 and show the new choice before saving. |
| Remove an optional repository | Confirm removal. The new revision has no repository. Keep all prior revisions unchanged. |

> **Backdating does not change the selected version.** Git author and committer dates can be set by the contributor. Use CodeSquare’s server acceptance time and observed SHA. This establishes what was selected at submission, without proving when work was written. If a commit disappears, show Unavailable and never switch to latest. [5–7, 10]

## 13. A queue for human review

**QUEUE-01.** Display one row per submitted project, anchored to the current revision. The status column answers only “Has this version been reviewed?” No attention filter or hiring-stage pipeline is needed.

> **Screen detail.** Place the assignment name and Copy link above project search and the review filter. Table columns are Candidate, Project, Revision, Last saved, Review status and Open.

| State | Meaning and allowed action |
| --- | --- |
| Unreviewed | The current revision has no saved review. Open the submission. Reading alone leaves it unchanged. |
| In review | The owner saved a draft, annotation or score. Resume work. |
| Reviewed | The owner explicitly completed the rubric. View or reopen the current review. |

**QUEUE-02.** Filter by those three states. Search by candidate, project or email only if collected. Default to latest change first, 25 entries per page. Preserve the filter, search and page when navigating back. Display an anonymous short receipt ID and “Untitled project” if identity or title fields are absent.

**QUEUE-03.** Show last saved time and revision separately from review status. A repository failure is an inline source message. A document-only project opens on its supporting material. Provide contextual links to a submitted site, video and public repository when present.

> **Acceptance.** A student updates their deployment URL after an early review. The same row now displays revision 2 and Unreviewed. The reviewer can open the completed revision 1 review in history without applying its marks to revision 2.

## 14. Inspect the submitted code

**VIEW-01.** Open the README at the recorded commit. If absent, show the project summary and let the reviewer select a file. Always show the revision and short SHA above the workspace. Provide the full value on copy.

> **Screen detail.** Keep the candidate and revision in the header with the submitted SHA. Left pane shows the file tree and exclusion count. Centre pane shows source with a line range selected. Right pane shows the anchored note and Save draft.

### Three panels, one selected file

- **Explorer.** Expand folders, find files by path, collapse the tree and reveal the selected path. Sort folders first. Show a label for every known file the preview cannot display.
- **Reader.** Use a read-only syntax viewer with line numbers, tab switching, find, breadcrumbs, copy and Open on GitHub. Render safe Markdown with a Source toggle. Preserve the active file and scroll position within a revision.
- **Inspector.** Switch between Evidence, Commits, Notes and Review. Show candidate answers and labelled documents with the submission summary. A narrow screen uses one panel at a time.

**VIEW-02 · Visibility of exclusions.** Offer “Excluded from preview (n)” showing every known omitted path, size if known, reason and the original GitHub link at the pinned commit. Use 512 KiB as the proposed per-file preview ceiling. Keep large and binary files visible in the tree.

> **Example.** “fixtures/events.json is 1.8 MiB. Preview supports files up to 512 KiB. Open this file on GitHub.” If GitHub returns a partial tree, label counts as partial and offer folder-by-folder loading. Unknown entries cannot be listed yet.

## 15. Evidence, commits and notes

**EVID-01.** Each check has a plain-language finding, the inspected revision and the smallest supporting evidence the reviewer can open. No heuristic awards marks or proves implementation quality.

| Check | Evidence path | Claim the UI may make |
| --- | --- | --- |
| Technology | Inspect up to four likely package manifests, beginning at root, client and server. | “Mongoose declared in server/package.json.” Usage and correctness need review. |
| Documentation | Root README, setup headings and named Code0 sections. | “README found.” A matching heading only indicates a possible section. |
| Tests | Paths matching test conventions and declared test scripts. | “Four test files found.” CodeSquare never runs applicant code. |
| Architecture | Group known folders such as routes, models, components and tests. | “Possible API routes” with a directory link. Avoid unsupported data-flow claims. |
| Declared links | Typed candidate URL fields. | “Provided” with destination hostname. A link’s presence does not verify uptime. |

Use **Detected**, **Not found in inspected files**, **Partial** or **Unavailable**. A missing manifest in a partial scan cannot establish that a dependency is absent. Keep the inspected-path list visible.

### HIST-01 · Commit context

Start the history query at the pinned commit. Load the first 20 records and offer Load more. Show abbreviated SHA, subject, recorded date, author display name and external commit link. Distinguish Git dates from server acceptance. Optional conventional-prefix labels are descriptive. Do not infer effort, originality or skill from message counts.

### NOTE-01 · File-linked observations

Select a line or contiguous range in the source view. Save a Strength, Concern or General note of up to 1,000 characters. Persist revision ID, full SHA, exact path, line bounds, author and timestamp. Support submission-level notes without file anchors. Clicking an anchored note reopens its original lines. If unavailable, preserve the note and show why the file cannot load.

> **Acceptance.** Reviewers can follow an evidence link to a manifest, add a note and reload that selection. A later candidate save leaves the old note reachable only from its original revision. The inspector never generates questions or candidate evaluations.

## 16. Score the current revision

**SCORE-01.** Provide a configurable manual rubric. A new assignment can use a simple Technical review / 100 default. Offer the template below for the self-demonstration. The owner may edit labels and maximums before publication.

| Example criterion | Maximum | Illustrative score | What to inspect |
| --- | --- | --- | --- |
| Technical implementation | 25 | 22 | Working end-to-end operations. |
| Code quality | 20 | 17 | Boundaries and readable code. |
| Problem-solving | 15 | 13 | Version and deadline behaviour. |
| AI development tool use | 15 | 12 | Real usage log and verification. |
| Functionality and testing | 10 | 8 | Reproducible test results. |
| GitHub and documentation | 10 | 9 | Clean installation and demo. |
| Independent understanding | 5 | Pending | Reviewer’s own assessment. |
| Draft total | 100 | 81 / 95 assessed | Five points remain unassessed. |

### SCORE-02 · Arithmetic and saving

- One to ten unique criteria. Use stable IDs with positive integer maximums totalling 100. Scores are whole numbers from zero through each maximum. Missing is distinct from zero.
- Recompute sums on the server. Return earned, assessed maximum, total possible and pending criteria. Reject unknown keys, invalid ranges and any client-supplied computed total.
- Save draft preserves incomplete scores, feedback and notes. Mark reviewed requires every criterion to have a score. Show a confirmation with the final total. Reopen explicitly before amending a completed review.
- A second reviewer tab must supply the current review version. If the version or candidate revision changed, return a conflict, preserve unsaved text in the tab and offer a comparison with the saved state.

### SCORE-03 · Permissions

Only the owning reviewer sees marks or feedback. No assessment is returned to the public form or private student receipt. A reviewer may complete work after the student deadline. Past revisions remain read-only.

> **Acceptance.** With the illustration above, completion fails while the last item is pending. Entering zero completes the rubric at 81/100. Entering five produces 86/100. A direct request awarding six out of five is rejected.

## 17. One design system for every route

**UI-01.** Use CodeSquare in text, URLs, accessibility labels and documentation. The visual wordmark is “Code” followed by an outlined square, read aloud as “CodeSquare”. Keep the mark decorative when the name appears beside it.

**Colour tokens** — Ink `#14243D`, Action `#234FD3`, Success `#11725C`, Pending `#895000`, Error `#B12937`, Canvas `#F5F8FC`. Use white cards and `#D7E0ED` borders.

### Shared visual rules

| Token or component | Specification |
| --- | --- |
| Typography | Inter or system sans. Page 28/36 bold, section 20/28 semibold, body 16/24, table and field labels 14/20, metadata 12/18. System mono 14/22 for code and SHA values. |
| Spacing | Use 4, 8, 12, 16, 24, 32 and 48 px. Cards use 20–24 px padding. Forms use 16 px between controls and 32 px between groups. |
| Surfaces | White canvas areas over a pale neutral background. One-pixel borders, 8 px controls and 12 px cards. Use shadows only for floating menus or dialogs. |
| Actions | One filled blue primary action per context. Secondary actions use a border, navigation uses text links, destructive changes require clear labels and confirmation. |
| Controls | Minimum 44 px action target by design. Use a 2 px visible focus ring with offset. Checkbox for Required, switch for visibility, radio group for mutually exclusive sources. |
| States | Grey for unavailable controls, amber for draft or in-progress, green for completed, red for errors. Pair colour with text. Keep review status and access state separate. |

### UI-02 · Consistency contract

Keep shared colour, spacing and type values in one theme file. Export shared Button, FormField, Deadline, StatusBadge, FileRow, Panel, ErrorSummary, EmptyState and ConfirmDialog components. Candidate preview and the live page share the same renderer. Feature modules consume these components rather than defining local copies.

> **Visual QA.** Compare the same deadline, controls and labels across builder preview, public page, private edit and reviewer view. Verify contrast on both regular and highlighted surfaces. Target WCAG 2.2 AA. [16]

## 18. Layout and interaction details

**UI-03.** Keep the recruiter workspace dense enough for comparison and the candidate form calm enough to complete on a phone. Provide a single keyboard-reachable route to every action.

| View | Wide screens | Small screens |
| --- | --- | --- |
| Assignment cards | Centred 1,200 px shell, three cards per row. Header includes New assignment. | Two cards at tablet widths, one below 640 px. Keep Copy link visible. |
| Builder | Step list, editable sections and candidate preview. | Step label and progress count. Preview opens full width with Back to edit. |
| Submission | Single 720 px column. Brief followed by the form. | Single column with 16 px side padding. Inputs remain readable without zoom. |
| Queue | Table with project, receipt or name, revision, updated time, status and Open. | Stacked rows preserve identity, date, status and action. Filters wrap above. |
| Review | From 1,200 px use roughly 22/53/25%. Adjustable explorer and inspector, minimum 220 and 280 px. | 768–1,199 px uses a drawer for the inspector. Below 768 px use Files, Code and Review tabs. Preserve location. |

### UI-04 · State language

- **Loading.** Reserve stable dimensions for panels. Show a short message for slow network operations. A candidate should never mistake validation in progress for a completed submission.
- **Validation.** Label the affected field, explain the correction, link the error summary and move focus once after Submit. Keep the remaining entered values while access remains valid.
- **Closed.** “Submissions closed on 26 Dec 2026 at 10:24 AM IST.” Remove the form and private content. Provide Refresh to check an extension.
- **Failure.** Keep independent panels usable. Example “Commit history is unavailable. Retry.” Do not clear a reviewer’s draft when GitHub fails.

### UI-05 · Accessibility checks

Use native labels, groups and buttons. In the file tree support arrow keys, Enter, Home and End. Restore focus after drawers close. Announce successful saves with a polite live region. Announce deadline milestones instead of every second. Support reduced motion, keyboard-only use and 200% zoom.

> **Acceptance.** At 390, 768 and 1,440 px, a reviewer can navigate to a note and a student can edit a document. Only the source reader may scroll horizontally. No sticky action hides an input or error.

## 19. System architecture

**ARCH-01.** Use a TypeScript MERN application with one React client, one Express service on Node.js and one MongoDB deployment. Keep a single repository and a single same-origin production entry point. Avoid separate infrastructure until a measured need appears.

```mermaid
flowchart TD
  React["React client"] --> API["Express on Node.js"]
  API --> DB[("MongoDB")]
  API --> GH["GitHub REST API"]
  API --> F["Optional brief formatter"]
```

### Module ownership

| Module | Responsibility |
| --- | --- |
| client/features | Auth, assignments, builder, submission, queue and review. React Router owns navigation. One query cache handles remote state by record and revision. |
| shared/contracts | Zod request schemas, field definitions, enums and public response types. Map database records to explicit response shapes. |
| server/modules | Express routes, controllers and services for auth, assignments, submissions, assets and reviews. Domain services own checks and transitions. |
| server/integrations | GitHub adapter with bounded calls, timeout and test fixtures. Optional text formatter with a separate interface and feature flag. |
| persistence | Mongoose models and indexes. Use a transaction-capable Atlas deployment or local replica set for the write sequence in §22. |
| tests and docs | Service tests, integration tests with a real test database, browser scenarios, setup guide, Code0 log and demonstration assets. |

**ARCH-02 · Boundaries.** No repository download, shell execution, preview iframe or supplied URL crawling. Only Express contacts GitHub. A formatter can see the recruiter’s explicitly sent text, never candidate code. The browser receives only permitted metadata and requested files.

> **Failure isolation.** Keep candidate intake independent of repository analytics. Resolve the public commit on submission. Load trees, manifests and history on review. An analysis timeout cannot erase a valid receipt or block a saved score.

## 20. MongoDB record design

**DATA-01.** Embed the small pieces that are read and changed together. Reference records that grow independently, carry private data or belong to one historical version. Use ObjectIds for internal references, UTC dates for instants and explicit projections for every audience. [11–13]

| Collection | Main fields | Rules |
| --- | --- | --- |
| users | emailNorm, displayName, passwordHash, createdAt | Owner accounts only. Seed a local demo owner through setup. Never ship a real password. |
| assignments | ownerId, slug, title, mode, brief, collects, publishedAt, deadlineAt, zone, form, rubric, version, writeSeq | Embed bounded field specs, questions and rubric. Derive Open or Closed. Record deadline changes in the audit log. |
| submissions | assignmentId, emailNorm?, editDigest, currentNo, listSummary, reviewState, firstSavedAt, updatedAt | Also store createRequestId. Keep a small list projection. No full histories, file bytes or scores in list results. |
| revisions | submissionId, no, acceptedAt, candidate, project, answers, documents, repo?, requestId, payloadDigest | Immutable success record. Retain stable field IDs, attachment references and repository pin. |
| reviews | revisionId, ownerId, state, scores, feedback, notes, version, updatedAt | At most one review per revision. Embed up to 100 bounded notes for v1. Every file anchor includes its SHA and path. |
| assets | assignmentId, submissionId?, purpose, safeName, mime, bytes, data | One validated PDF per document as BSON binary. Select bytes only on authorised download. |
| auditEvents | assignmentId, actorId, kind, when, previousDeadline?, newDeadline? | Record publication, changes to the cutoff and review reopening. Exclude candidate answers and secrets. |

### Operational records

Use the session store’s own collection with expiry. Set createdAt and updatedAt on mutable records. An optional small analysis cache contains derived evidence keyed by repository ID, SHA and analyser version. It is safe to discard. Keep raw trees, commit lists and file bytes out of the permanent submission documents.

> **Why separate assets?** A capped 5 MiB PDF fits well inside the 16 MiB BSON document limit. Storing each separately avoids fetching bytes on every queue request. Beyond this small demo, measure storage and move files to private object storage if volume warrants it. [13]

## 21. Query paths and worked records

**DATA-02.** Store a current pointer for fast list reads and append immutable revisions for history. The example uses short names for IDs. Store full Git identifiers in production.

```json
{
  "submission": {
    "_id": "s1", "assignmentId": "a1", "currentNo": 2,
    "emailNorm": "asha@example.test", "reviewState": "unreviewed"
  },
  "revision": {
    "submissionId": "s1", "no": 2, "acceptedAt": "2026-12-26T04:50:00Z",
    "documents": [{"title": "Test report", "assetId": "f2"}],
    "repo": {"repoId": 42, "branch": "main", "sha": "a47c92e..."}
  },
  "priorReview": {"revisionId": "r1", "state": "reviewed", "version": 3}
}
```

| Access pattern | Index design |
| --- | --- |
| Owner sign-in and share link | Unique users(emailNorm). Unique assignments(slug) only for stored strings. Draft slugs are absent. |
| Assignment cards | assignments(ownerId, updatedAt descending, _id descending). |
| One entry per supplied email | Unique submissions(assignmentId, emailNorm) with a partial filter for string emailNorm. Omit the field when absent. Never store an empty string. |
| Queue and filters | submissions(assignmentId, updatedAt descending, _id descending). Add a second with reviewState after assignmentId for filtered pages. |
| History and retries | Unique revisions(submissionId, no). Unique revisions(submissionId, requestId). Unique submissions(assignmentId, createRequestId) for first-create retries. |
| Reviews and housekeeping | Unique reviews(revisionId). Index auditEvents(assignmentId, when). Expiry indexes only for disposable cache and session documents. |

**DATA-03 · Retrieval.** Use cursor pagination over the stable sort pair, small projections and an assignment-scoped count grouped by current review state. Start with escaped, bounded, assignment-scoped search and test query plans on realistic fixtures. Name and email searches do not need a second datastore.

> **No Parquet pipeline.** The hot path reads small records and writes edits. A columnar file export would add a second copy to synchronise. Consider de-identified periodic Parquet exports only for measured cross-cohort analytics. No ETL job is needed for v1. [18]

## 22. Safe writes under concurrency

**DATA-04.** Keep all external calls outside the database transaction. Use a short transaction for each accepted revision. MongoDB single-document atomicity alone does not coordinate assignment closure, history and the current pointer. [11–12]

### Candidate create or edit

1. **Identify and validate.** Check the active assignment and candidate credential. Read the expected revision. Normalise fields, validate staged PDF parts, confirm any retained assets belong to this submission and resolve the GitHub pin. Reject malformed requests before a database transaction.
2. **Recognise an authorised retry.** Require a random request ID per logical save. Match the original proof, resource and sanitised payload digest. An identical retry while open returns the existing receipt. Reuse with different input returns 409. Check this before rejecting stale data. If a duplicate key suggests a concurrent retry, recheck the stored proof before responding.
3. **Acquire the assignment write.** Inside a transaction, conditionally increment assignment.writeSeq only when published, collecting and server time is strictly before deadlineAt. Use database time for the condition. A deadline update writes this same assignment record. Retry a write conflict with fresh state and time.
4. **Append atomically.** Create the submission or match its currentNo and editDigest. Insert new assets and an immutable revision. Update currentNo, normalised email, list projection, acceptance timestamp and current review state together. Reject duplicate emails or a stale pointer. Abort rolls back all writes.
5. **Respond after commit.** Return only the receipt and revision metadata. Never include the stored credential digest. Clear temporary bytes. A failed save leaves the last successful revision intact. Unchanged content returns that revision without resetting its review.

### Reviewer save

Verify owner, revision is current and expected review version. In one transaction update the review and the matching submission’s reviewState. If a student wins the race, the reviewer sees 409 and the original notes remain on the prior revision. If the reviewer wins, the next student edit starts a fresh Unreviewed row.

### Why this design is proportionate

The assignment write serialises deadline changes with acceptance. For a small hiring exercise this trades some throughput for a clear cutoff. Keep transaction work short, bound retry counts and measure contention before adding a queue. Validate transaction rollback against a replica set.

> **Cutoff rule.** A request that begins before close but reaches the guarded write after close fails. A write admitted before close may finish returning its receipt after close. No new candidate reads are allowed once closed.

## 23. Owner API contract

**API-01.** Prefix all routes with `/api/v1`. Use same-origin JSON except multipart file writes and downloads. Dates use ISO 8601 UTC. Map public and owner outputs separately. A random request ID is safe to return for support.

| Method and path | Behaviour |
| --- | --- |
| POST /session | Validate owner credentials, rotate the session and return the public user profile. Generic 401 on failure. |
| GET /session · DELETE /session | Restore the signed-in profile or end the session and invalidate the server record. |
| GET /assignments | Owner-only cards. Accept search, state and cursor. Return nextCursor plus counts computed from current records. |
| POST /assignments | Create private draft from chosen mode and preset. Return 201 with ID and version. |
| GET /assignments/:a | Fetch editor configuration for this owner. No edit credentials or applicant contents. |
| PATCH /assignments/:a | Validate a draft, including optional multipart brief PDF. Require expectedVersion. Reject published configuration changes. |
| DELETE /assignments/:a | Discard an owner’s draft only. Remove its draft asset. Return 204. |
| POST /assignments/:a/reuse | Create independent draft with a copied configuration. Do not copy student data or credentials. |
| POST /assignments/:a/publish | Check the selected mode, required deliverable, future deadline when collecting and valid rubric. Return stable public URL. |
| PATCH /assignments/:a/deadline | Accept new UTC instant, zone, confirmation when shortening and expectedVersion. Return updated state and audit timestamp. |
| POST /assignments/:a/format | P1, draft only. Return validated proposed sections for owner approval. Keep the draft unchanged. |

### Response convention

```json
{
  "error": {
    "code": "INVALID_FIELD",
    "message": "Add a public repository URL.",
    "fields": {"repository": "Required"}, "requestId": "req_73e"
  }
}
```

> **Authorisation.** Use 401 for a missing owner session and 404 for another owner’s protected resource. A successful login alone never authorises a supplied assignment, asset or revision ID.

## 24. Public and candidate API contract

**API-02.** Resolve the public slug to an assignment on the server. Candidate credentials travel in a redacted `X-Edit-Key` header. Use a random `Idempotency-Key` for each logical submission write. Do not persist these credentials in logs or analytics.

| Method and path | Contract |
| --- | --- |
| GET /public/:slug | Return allowed brief, form, cutoff, zone and serverNow. A brief-only publication omits the form. Closed collecting links return 410 with cutoff only. |
| GET /public/:slug/brief | Download the published brief PDF only if public access is active. Never resolve a candidate file through this endpoint. |
| POST /public/:slug/repository | Validate one GitHub repository for an active form. Return canonical owner/name, public result, branch and current SHA. No arbitrary proxy URL. |
| POST /public/:slug/submissions | Multipart manifest plus optional PDFs. Check both headers and final server validations. Return 201 with receipt ID, number, acceptedAt and SHA if applicable. |
| GET /entries/:s | Validate private key and open window. Return the student’s latest editable projection, field definitions, time and revision. |
| PUT /entries/:s | Replace editable values under expectedNo. Accept existing owned assets, new files and an explicit pin policy. Return 200 with updated receipt. |
| GET /entries/:s/assets/:f | Require private key and current revision membership. Fetch via the app, never a permanent public file URL. Apply the cutoff again. |

### Example manifest for an edit

```json
{
  "expectedNo": 1,
  "fields": {"email": "asha@example.test", "title": "CodeSquare",
             "repository": "https://github.com/example/codesquare"},
  "answers": {"q1": "I preserved the commit during metadata edits."},
  "documents": [{"title": "Test report", "part": "file0"}],
  "pinPolicy": "keep"
}
```

Include all active required fields for the actual preset. A document source is exactly one of part, assetId or url. The keep policy requires the same repository. A refresh includes the confirmed expected SHA. A new repository uses resolve. The server verifies every choice.

> **Privacy.** Never return data just because an entered email already exists. Use generic invalid-link errors for unknown IDs or bad keys. An expired valid link returns the same closure notice as the public page.

## 25. Reviewer API and failure contract

**API-03.** All routes below require a reviewer session with ownership of the assignment. In paired paths, the final segment changes and the revision prefix stays the same. A revision lookup resolves its submission and assignment before any data leaves the server.

| Method and path | Contract |
| --- | --- |
| GET /assignments/:a/submissions | Search, reviewState, cursor and limit. Return projected rows and totals. No file bytes or private edit credentials. |
| GET /submissions/:s/revisions | List revision numbers, IDs, accepted times and abbreviated SHAs. Identify currentNo. |
| GET /revisions/:r | Return full owner projection including answers, current flag, allowed links, asset titles and pinned repository reference. |
| GET /revisions/:r/assets/:f | Stream a PDF after checking membership in this exact revision. |
| GET /revisions/:r/tree or /file | Accept an optional directory or a known path respectively. Resolve the SHA server-side. Respond with a preview or explicit exclusion details. |
| GET /revisions/:r/evidence or /commits | Label analysis coverage. Paginate history with a bounded page size. Keep the selected revision in every cache key. |
| GET or PUT /revisions/:r/review | Read or save a draft with stable criterion IDs, scores and bounded notes. Require expectedVersion and current revision on writes. |
| POST /revisions/:r/review/complete | Check all criteria and the expected review version. Recalculate totals and save Reviewed. |
| POST /revisions/:r/review/reopen | Explicitly return the current completed review to In review and log the action. |

### Common failure mapping

| HTTP | Stable error examples | UI response |
| --- | --- | --- |
| 400 / 422 | INVALID_BODY, INVALID_FIELD, REPO_UNAVAILABLE | Explain the field and retain allowed values. |
| 409 | DUPLICATE, STALE_REVISION, HEAD_MOVED | Return to existing link, reload or reconfirm the commit. |
| 410 | SUBMISSIONS_CLOSED | Clear private fields and display the exact cutoff. |
| 413 / 415 | SIZE_LIMIT, UNSUPPORTED_FILE | Show the limit and offer an HTTPS link. |
| 429 / 503 | RATE_LIMITED, UPSTREAM_UNAVAILABLE | Show retry timing if known. Never report successful persistence. |

## 26. GitHub integration and limits

**GH-01.** Use one server-side adapter with public-only read access. Accept HTTPS repository roots on github.com with exactly owner and repository components. Normalise a trailing slash or .git suffix. Reject credentials, custom ports, lookalike hosts, file paths and redirects to arbitrary hosts. Construct API paths from validated components. [4–9]

| When | GitHub request under /repos/{owner}/{repo} | Use |
| --- | --- | --- |
| Preflight and save | Repository metadata, then /commits/{defaultBranch} | Verify public visibility, stable repository ID and a real commit. Read the full commit SHA and its tree SHA. |
| Review opens | /git/trees/{treeSha}?recursive=1 | Build a path hierarchy. Detect truncated responses. Expand subtrees by tree SHA when needed. |
| Open file | /contents/{path}?ref={sha} | Validate path membership and size before decoding. Handle non-text content and enforce the byte ceiling while reading. |
| Show history | /commits?sha={sha}&per_page=20 | Fetch on selection. Show pagination and the latest recorded commit in that history. |
| Open original | github.com/{owner}/{repo}/blob/{sha}/{path} | Encode path segments and append a line anchor when possible. This link remains at the reviewed version. |

### GH-02 · Cache and call budget

Preflight only on a completed input, never each keystroke. Resolve the submitted SHA afresh before acceptance. On review fetch the tree once, then only requested documents. Reuse identical in-flight requests. Bound concurrent file reads and clear the client cache on sign-out or revision change.

Cache short-lived repository metadata separately from immutable-version results. Key derived evidence by repository ID, SHA and analyser version. Recheck public visibility before serving cached code. Monitor GitHub rate headers, honour retry timing and use finite timeouts. Never send the GitHub token to the browser.

### GH-03 · Partial and unavailable results

An empty branch cannot be submitted as a repository. On 404, explain that public access could not be verified. On rate exhaustion show retry timing if supplied. An unavailable pinned commit after acceptance leaves the submission and prior review usable. Do not substitute a branch head or a similarly named replacement repository.

> **External links remain mutable.** The pin covers Git source. Deployment, video and document URLs may change later. Show them as external resources, separate from the recorded SHA and uploaded PDFs.

## 27. Privacy, reliability and performance

**NFR-01.** Use synthetic candidates and repositories you control for the take-home demonstration. Public GitHub code, real applicant data and private reviewer records have different access requirements.

| Boundary | First-release safeguards |
| --- | --- |
| Owner session | Use an established password hashing library, an expiring server session and secure HttpOnly, SameSite cookies over HTTPS. Rotate at login. Check origin and CSRF protections on writes. |
| Candidate | Limit requests by assignment and source. Compare edit credentials safely. Check expiry on every access. Never use a TTL cleanup job as authorisation. |
| Browser | Escape all submitted text. Disable raw Markdown HTML, remote images and scripts. Restrict links to safe destinations and open external sites with opener isolation. |
| Data | Store secrets in server configuration. Redact keys, cookies, private URLs, emails and answers from logs. Set no-store on sensitive responses. |
| Storage | Limit body size, multipart count and total per-assignment storage. Reject excess cleanly. Restrict access by purpose and parent record. |
| Public repository | Commit only .env.example placeholders, fake fixtures and redacted evidence. Inspect staged changes and any screenshots before publishing. |

### NFR-02 · Proposed measurable targets

These are goals for a reproducible local benchmark, not observed results. Seed 200 synthetic submissions, 25 per page and a 1,000-path fixture. Run a warm-up followed by 30 requests on one recorded machine.

- Aim for p95 under 500 ms for queue reads and under 800 ms for ordinary review saves, excluding GitHub and file transfers. Record timings and indexes used.
- Show visible progress immediately for external calls. Give the GitHub adapter a bounded timeout and one deliberate retry action. Preserve independent panels.
- Verify the queue works with no GitHub access. The only mandatory online source check is for a submission supplying a repository. Test document-only intake with GitHub disabled.

### NFR-03 · Before a real recruitment pilot

Obtain a retention policy, applicant notice, deletion process, verified identity and recovery mechanism, operational storage monitoring and file scanning. Run accessibility and load tests. The demo private-link model does not verify email ownership. Screenshots and previously downloaded files cannot be recalled. [14–17]

## 28. Acceptance tests for intake

**QA-01.** Use a controllable clock, a transaction-capable test database, mock GitHub responses and synthetic PDFs. For each write, assert the HTTP result and persisted state. These are test specifications, not claims of execution.

| ID | Scenario | Pass condition |
| --- | --- | --- |
| A01 | Publish form only with quick preset. | Stable public link. No brief or questions required. Repeat publish returns the same URL. |
| A02 | Publish a PDF alone, then a structured page with a form. | The first has no submission endpoint access. The second uses the same renderer as preview. |
| A03 | Reuse a closed assignment. | New private draft, copied settings and brief, zero submissions, no old deadline, unique link after publication. |
| A04 | Change visibility, remove questions and submit an unexpected hidden key. | Preview removes the field and Required flag. Direct invalid payload returns 422. |
| A05 | Check malformed, inaccessible, empty and valid GitHub URLs. | Only a verified public repository with a resolved commit passes. Outage shows Retry. |
| A06 | Submit a PDF and titled HTTPS link, then replace the PDF. | Both revisions retain correct source references. No public student asset URL. |
| A07 | Attempt ZIP, spoofed MIME, too many files and missing title. | UI explains disabled ZIP. Server rejects bad inputs. No orphan file or submission record. |
| A08 | Two simultaneous creates share the same normalised email. | One successful insert and one conflict with different request IDs. Exactly one current row. |
| A09 | Retry identical create with the same request ID and proof. | Same receipt and revision. A changed payload or different proof cannot retrieve it. |
| A10 | Use another candidate’s ID with the wrong key. | No disclosed entry, download, edit or existence detail. Email lookup cannot bypass the key. |
| A11 | Submit one second before, exactly at and one second after cutoff. | First guarded write passes. Other two fail with 410. Changing the browser clock has no effect. |
| A12 | Keep a tab open through close. Extend deadline and reload. | Closed page clears data. Old valid key works again only during the reopened window. |
| A13 | Two editor tabs save from the same revision. | One new revision. Other tab receives 409. A failed transaction leaves the original state intact. |
| A14 | Disable GitHub and email. Submit required titled document. | Form works without a GitHub call. No blank email unique-index collision. |

## 29. Acceptance tests for review

**QA-02.** Create a test repository with commits A and B, one large fixture, a binary file, nested folders, a manifest, a README and a test file. Include a second owner to verify isolation.

| ID | Scenario | Pass condition |
| --- | --- | --- |
| R01 | Submit A, push B with an older Git date. | Tree, file, README, history and GitHub links still target A. Server acceptance time is unchanged. |
| R02 | Edit only the demo link. Then explicitly refresh the code to B. | First edit retains A. Explicit update stores B. Both earlier revisions remain selectable. |
| R03 | Submit a replacement while the branch moves again. | The refresh conflict shows the new reference for confirmation. No unintended commit is stored. |
| R04 | Make the pinned version inaccessible. | Show Unavailable. Keep notes and marks. No automatic fallback to the latest branch. |
| R05 | Load a partial tree, binary file and 513 KiB text file. | Indicate partial coverage. Each known skipped file has a reason and pinned GitHub action. |
| R06 | Inspect manifests and add a note to a selected line. | Evidence opens the correct source. Reloading the note selects the same revision and range. |
| R07 | Save 81/95 with one unanswered item, then enter zero. | Completion blocked while pending. Explicit zero yields 81/100. Excess or unknown criteria fail. |
| R08 | Candidate edits after an early completed review. | One current row becomes Unreviewed. Prior review is read-only. No inherited marks. |
| R09 | Race review save with candidate revision or concurrent reviewer tab. | Stale saves receive 409. Review and queue always refer to the same current revision. |
| R10 | Another owner requests an assignment, file or review. | Every protected handler denies access. Candidate response never contains internal marks. |
| R11 | Display raw HTML in a README and malicious-looking link text. | Rendered text cannot execute scripts or load uncontrolled embedded content. |
| R12 | Navigate with keyboard at 390, 768 and 1,440 px. | Visible focus, correct drawer return, stable scroll and readable closure messages. |
| R13 | Disable or time out the optional formatter. | Text survives. Manual preview and publication work. No candidate data goes to the model. |
| R14 | Shorten a deadline while GitHub validation is pending. | Admission checks the updated deadline. Late save rejected. Earlier accepted work remains available. |

## 30. Build order and fallback decisions

**PLAN-01.** The submission deadline is Saturday, 26 December 2026 at 10:24 AM IST. Work backwards from a personal hand-in target of 9:15 AM. These are checkpoints, not an estimate that every feature will fit.

| Checkpoint in IST | Build in this order | Evidence before moving on |
| --- | --- | --- |
| First working session | Complete §§01–02, create the public-repo scaffold, confirm GitHub access and a transaction-capable database. | Real Code0 smoke test, first clean commit and a read of one pinned source file. |
| Thu 24 Dec | Sign in, publish the quick form, validate a repo, create a receipt, edit once and open the queue. | One end-to-end test with a stored SHA. Verify closed access using a controlled clock. |
| Fri 25 Dec, morning | Finish document and structured routes, reusable cards, configuration, custom questions, label and attachment rules. | Demonstrate both a repository project and a document-only entry. |
| Fri 25 Dec, afternoon | Finish pinned viewer, explicit exclusions, history, notes, rubric and revision conflicts. | Make a newer commit and prove the review remains pinned. Verify stale review protection. |
| Fri 25 Dec, evening | Freeze new features. Run intake and review suites, clean up the UI, prepare screenshots, README and evidence. | Clean clone, build and demo pass. List known gaps plainly. |
| Sat 26 Dec, by 9:15 AM | Verify repository and demonstration access signed out. Submit through the recruiter’s confirmed channel. | Public link and submission confirmation. Leave the remaining 69 minutes as contingency. |

### If time runs short

First cut AI formatting, enriched commit categories and visual refinements. Keep the manual brief renderer. Simplify the viewer to a single active file before sacrificing commit accuracy. Prioritise a working document link over a broken upload, but disclose any omitted file support as an unmet requirement.

Do not cut access checks, cutoff enforcement, GitHub validation, repeat-save safety, genuine Code0 evidence or the basic test and run instructions. A public demo must use only synthetic data. Live hosting is optional if setup and the recorded demonstration are reproducible.

> **Timebox rule.** If a checkpoint has passed, begin at the earliest unverified dependency. Confirm the actual submission channel separately. The supplied email contains a placeholder for that link.

## 31. Demonstration and release checklist

**DEMO-01.** Use CodeSquare to review its own public GitHub repository. Seed example submissions with fictional names. Use a short demo deadline on a separate test assignment so the recording can show closure without touching a real intake.

### A four-minute walkthrough

| Time | Show | Explain |
| --- | --- | --- |
| 0:00–0:35 | Reuse an assignment card. Pick Form only, toggle a field, remove suggested questions and publish. | A prepared brief can remain in the recruiter’s existing communication. |
| 0:35–1:15 | Submit CodeSquare, attach a titled document and show the receipt with the secret obscured. | The API verifies public access and records what it observed. |
| 1:15–1:55 | Open the queue, inspect a file and save a note with draft marks. | A finding can be traced to a specific file and revision. |
| 1:55–2:35 | Return privately and change the demo link. Then update the code explicitly. | Metadata changes preserve the commit. The reviewer keeps earlier notes and a fresh current review. |
| 2:35–3:20 | Show an oversized file, the GitHub fallback and an unchanged source view after a push. | The tool is transparent about coverage and version boundaries. |
| 3:20–4:00 | Show closure, an owner extension, a test result and a genuine Code0 entry. | The server controls access. The developer verified the tool’s output independently. |

### Definition of done

- Public GitHub repository contains the actual source, clean history, .env.example, lockfile, test fixtures and no secrets. Verify in a signed-out browser.
- README includes the problem, roles, features, MERN architecture, runtime requirements, database setup, environment variables, install, seed, dev, test and build commands verified on a clean clone.
- Include screenshots or a short demo, supported file limits, access limitations, setup troubleshooting, relevant API examples and 3–5 real Code0 activities with independent verification.
- Run lint, type checks, unit tests, API integration tests, browser workflow and production build. Record actual outcomes and known failures. Verify the demonstration and any deployment URL.

> **Interview preparation.** Be ready to explain a double submit, a deadline race, the difference between commit time and acceptance time, and why MongoDB stores revisions separately. Show a test for each claim you make.

## 32. Decision and coverage register

Every requested refinement has a home in the implementation. Use this table to locate the requirement and its verification when reviewing a pull request.

| Decision | Specification | Verification |
| --- | --- | --- |
| CodeSquare with outlined square mark | §17 UI-01 | Visible name and accessible label match. |
| Explicit submission portal, public check and validation | §§09, 26 | A04–A05 |
| Existing PDF or link, formatted HTML or skip the brief | §§06–07 | A01–A02, R13 |
| History cards and assignment reuse | §05 HOME-02 | A03 |
| Toggle fields, change required flags and label files or links | §§08–10 | A04, A06–A07, A14 |
| Edit or remove all suggested questions | §08 FORM-03 | A04 |
| Show disabled ZIP action with explanation | §09 SUB-02 | A07 |
| Status means review progress only. No attention queue. | §13 QUEUE-01 | R08 |
| Edit and read until deadline, then lock. Allow extensions. | §§11–12, 22 | A10–A13, R14 |
| No automated interviews, questions, answers or scoring | §§03, 07, 15–16 | R07, R13 and route inspection |
| Commit capture remains correct despite backdated Git dates | §§12, 26 | R01–R04 |
| List every known excluded file with a GitHub fallback | §14 VIEW-02 | R05 |
| Clean MongoDB records, indexes and no Parquet import | §§20–22 | A08–A09, A13, R09 |
| Code0 setup, Codex, free option and actual evidence | §§01–02 | Provider header and redacted usage log |

### Product defaults chosen for implementation

The first release uses one owner per assignment, a private edit link without email recovery, PDF or HTTPS supporting materials and a locked form definition after publication. A deadline extension reopens a previously closed form. A changed submission starts a new review. These choices are explicit so the client, API and tests follow the same rules.

> **Change rule.** When a decision changes, update its requirement, shared schema, API behaviour and corresponding test together. Keep the Markdown document under version control as the master copy.

## 33. One configuration, three surfaces

The recruiter edits this configuration. The candidate form renders its public fields. The API validates the same contract and refuses undeclared fields. The review workspace resolves saved answers by the stable IDs in that contract.

> **Screen detail.** Each row has Show and Required controls. The adjacent panel lists editable questions and a Save draft action. See the JSON below for the matching visible state.

### Example published configuration

```json
{
  "mode": "structured", "collects": true, "zone": "Asia/Kolkata",
  "deadlineAt": "2026-12-26T04:54:00Z",
  "form": {
    "fields": {
      "name": "required", "email": "required", "repository": "required",
      "demo": "optional", "documents": "optional", "college": "off"
    },
    "questions": [
      {"id": "q1", "label": "Which design decision mattered most?",
       "required": false}
    ]
  }
}
```

**Implementation rule.** Persist a single policy per field, off, optional or required. Derive both controls from it. Treat omitted fields as off. Rebuild the validation schema from the published assignment on the server. Never accept the browser’s copy as policy.

> **Round-trip test.** Switch off Demo, save the draft and reload. Its required checkbox stays disabled, the candidate preview omits Demo and the API rejects a supplied demo field after publication. Removing q1 removes its answer input too.

## 34. Walk through one edited submission

Asha submits a project at 9:40 AM. The owner starts early. Asha then changes a link and pushes new code. This example defines the expected behaviour in each surface. All times below are IST on 26 December 2026.

> **Screen detail.** Show the revision, saved time and submitted SHA separately from the newer branch version. Offer Update to latest commit and View submitted version. Always show the deadline.

| Time | Action | Current record and review |
| --- | --- | --- |
| 9:40 | Asha submits commit A. | Revision 1 points to A. One queue row, Unreviewed. |
| 9:50 | Owner saves a note on line 14. | Revision 1 becomes In review. The note points to A. |
| 10:05 | Asha fixes the deployment URL. | Revision 2 still points to A. Current state resets to Unreviewed. The earlier note is preserved. |
| 10:10 | Another commit B is pushed. | No CodeSquare update. The viewer still opens A. Backdating B has no effect. |
| 10:18 | Asha confirms Update to latest commit. | Revision 3 points to B. The owner can open both earlier records. |
| 10:24 | Asha reopens the private link at the cutoff. | Access closed. The owner can review revision 3. |
| 10:32 | Owner extends the deadline to 11:00. | Same link works again. No revision 4 until an actual change is saved. |

**What this example protects.** The code reference answers “Which code?”. The revision answers “Which submitted details?”. The acceptance time answers “Was the change accepted before close?”. Each value serves a different purpose.

> **Edge case.** An owner who left revision 1 open cannot accidentally save old marks against revision 3. Return 409 and keep the local review text available for reference.

## 35. Primary references

Use these primary technical references when implementing provider setup, API calls, storage and safeguards. The release limits and suggested behaviours are CodeSquare design decisions. The Frigga assignment email and the annotated product brief define the requested scope.

### Developer setup

- [1] [Frigga CodeZero extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) · provider choices, setup and indexing.
- [2] [OpenAI Codex repository](https://github.com/openai/codex) · CLI installation.
- [3] [OpenAI Codex authentication](https://developers.openai.com/codex/auth/) · ChatGPT, API keys and login status.

### Repository integration

- [4] [GitHub repository endpoints](https://docs.github.com/en/rest/repos/repos#get-a-repository) · metadata and public visibility.
- [5] [GitHub commit endpoints](https://docs.github.com/en/rest/commits/commits) · resolving references and listing history.
- [6] [GitHub trees](https://docs.github.com/en/rest/git/trees#get-a-tree) · recursive limits and partial results.
- [7] [GitHub repository contents](https://docs.github.com/en/rest/repos/contents#get-repository-content) · commit selection and size behaviour.
- [8] [GitHub REST rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) · authentication, headers and backoff.
- [9] [GitHub REST troubleshooting](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api) · ambiguous 404 responses.
- [10] [Git commit documentation](https://git-scm.com/docs/git-commit) · author and committer dates.

### Storage, privacy and accessibility

- [11] [MongoDB atomicity](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/), [unique indexes](https://www.mongodb.com/docs/manual/core/index-unique/) and [data modelling](https://www.mongodb.com/docs/manual/data-modeling/best-practices/) · records and invariants.
- [12] [MongoDB transactions](https://www.mongodb.com/docs/manual/core/transactions/) and [TTL behaviour](https://www.mongodb.com/docs/manual/core/index-ttl/) · coordinated updates and delayed cleanup.
- [13] [MongoDB GridFS and binary data](https://www.mongodb.com/docs/manual/core/gridfs/) · small files and the BSON size boundary.
- [14] [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) · validation, storage and download controls.
- [15] [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · access credentials and session protection.
- [16] [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) · keyboard operation, focus and contrast.
- [17] [OWASP recovery token guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) · relevant secret handling principles.
- [18] [Apache Parquet overview](https://parquet.apache.org/docs/overview/) · column-oriented files and bulk analytical workloads.

> **Reading guide.** The supplied assessment wording governs what to submit. Confirm version-specific CLI and extension details in the linked sources if the installed interface differs.
