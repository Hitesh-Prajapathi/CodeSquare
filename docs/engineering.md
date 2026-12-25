# Engineering notes

## What the app guarantees

A submission is a stream of accepted changes under one candidate entry. The current row is updated with each successful save. A review always points to one immutable revision, even when the underlying Git commit is unchanged.

| Event | Code reference | Review shown in the queue |
| --- | --- | --- |
| Submit project at commit A | A, revision 1 | Unreviewed |
| Save draft feedback | A, revision 1 | In review |
| Correct a deployment URL | A, revision 2 | Unreviewed |
| Push a new commit B to GitHub | A, revision 2 | Unchanged |
| Confirm Update to latest commit before closing | B, revision 3 | Unreviewed |
| Complete all rubric fields including explicit zeros | B, revision 3 | Reviewed |

## Record layout

- **users** and **sessions** hold owner authentication. Passwords use salted scrypt. Session cookies contain a random identifier. A digest and expiry are checked against MongoDB on every protected request.
- **assignments** embed a bounded form and rubric. Draft configuration changes check the expected version. Publishing creates a unique public slug and locks the configuration except for its deadline.
- **submissions** enforce unique normalised email per assignment when supplied, plus a separate unique creation request ID. Only summary fields are needed for the review list.
- **revisions** have two unique compound keys. The pairs are submission plus revision number, and submission plus request ID. An identical authenticated retry returns the same saved revision. Reusing a request ID with a different body is rejected.
- **reviews** use the revision ID as their primary key. Saving checks that the revision is still current and the expected review version matches. Notes reference the source path and lines. The parent revision identifies the SHA.
- **assets** hold one PDF per BSON binary record. A reference retained by an earlier revision remains valid for the reviewer. A candidate must also prove current membership to fetch an asset.
- **auditEvents** record publication, deadline edits and reopened reviews.

### Write order

1. Validate fields, sizes, source and edit credential. Resolve a GitHub commit before entering a transaction. Keep network calls outside the database transaction.
2. Increment the assignment write sequence inside the transaction only if the database clock is earlier than the deadline. Deadline updates write the same record. A conflicting transaction retries against the new value.
3. Insert or conditionally advance the entry, store the PDFs and insert the new revision. A failure rolls all these changes back. A metadata-only edit retains the existing SHA. No-op saves keep their existing revision.
4. Complete review updates against both the stored review version and current entry pointer. An obsolete editor cannot mark the replacement submission as reviewed.

This design briefly serialises submissions for one assignment. It prioritises a clear deadline over very high intake throughput. Benchmark contention and storage volume before scaling. Transactional MongoDB reads are sufficient for this workload. No analytical export service is required.

## API guide

Routes are relative to `/api/v1`. Browser writes send `X-CodeSquare: 1` and use the configured origin. Private candidate operations include `X-Edit-Key`. Submission writes also carry `Idempotency-Key`, a UUID for the logical request. Keep those headers private. Do not log browser links with fragments.

| Purpose | Method and route |
| --- | --- |
| Owner session | POST, GET or DELETE `/session` |
| Create or list | POST or GET `/assignments` |
| Get, save or discard draft | GET, PATCH or DELETE `/assignments/:id` |
| Publish or reuse | POST `/assignments/:id/publish` or `/assignments/:id/reuse` |
| Adjust cutoff | PATCH `/assignments/:id/deadline` |
| Optional brief format | POST `/format` |
| Candidate page | GET `/public/:slug` |
| GitHub preflight | POST `/public/:slug/repository` |
| Submit | POST `/public/:slug/submissions` |
| Private read or revision | GET or PUT `/entries/:id` |
| Queue | GET `/assignments/:id/submissions?q=…&state=…&page=1&limit=6&order=newest` |
| Owner’s unfinished reviews | GET `/review-queue?q=…&page=1&limit=6&order=newest` |
| Next open review | GET `/review-queue/next/:submissionId` |
| Candidate details | GET `/submissions/:id/profile` |
| Complete workbook | GET `/assignments/:id/submissions.xlsx` |
| Branch metadata | GET `/revisions/:id/branches?page=1` |
| Read-only alternate branch | GET `/revisions/:id/explore/:page/:sha/tree` or file, evidence or commits |
| Optional project questions | POST `/revisions/:id/assistant` |
| Generate HTML proposal | POST `/webpage` |
| Versions | GET `/submissions/:id/revisions` |
| Review context | GET `/revisions/:id` |
| Source | GET `/revisions/:id/tree`, `/file?path=…`, `/commits` or `/evidence` under the same revision |
| Save draft | PUT `/revisions/:id/review` |
| Complete or reopen | POST `/revisions/:id/review/complete` or `/revisions/:id/review/reopen` |

The submission queue returns a page of rows, a total for the current filters, assignment-wide counts by review state and an overall count. Sorting uses the updated time and the entry ID to break ties. Use `newest` or `oldest` and a page size of 1–25. Assignment cards read the saved draft step separately from the public configuration.

The global queue uses only assignments owned by the signed-in recruiter. Next review follows descending update time and ID, wraps after the final open item, and returns to the queue if no other item is available. Only the ID and current revision number of the next item are returned.

Submission requests accept a JSON body or multipart form with a JSON string in the manifest field and PDF parts named file0 through file4. Example for the Quick preset follows.

```json
{
  "fields": {
    "name": "Sample Candidate",
    "email": "candidate@example.test",
    "repository": "https://github.com/octocat/Hello-World"
  },
  "documents": [],
  "answers": {},
  "pinPolicy": "resolve"
}
```

Use keep for the same source, refresh with the confirmed expectedSha for a new head, resolve for a replacement repository and remove for an optional source removal. Edits require expectedNo. The server enforces these policies again even if the browser preflight passed.

### Errors and failure handling

Errors use an error object with a message and optional field errors. A missing owner session returns 401. A wrong owner receives 404. Invalid input returns 422, stale versions and duplicates return 409, closed intake returns 410, and upload failures use 413 or 415. Temporary provider failures return 429 or 503. A failed GitHub request never silently substitutes a different snapshot.

## Walkthrough for an engineering review

1. Start at the candidate form in client/portal.tsx. Trace the request through shared/contracts.ts, server/submissions.ts and the four transaction writes.
2. Open server/github.ts and show why the server constructs its own GitHub API path. The browser cannot choose an arbitrary server-side fetch destination.
3. Compare one user's review with a replacement submission using server/reviews.ts. Distinguish pending marks from an explicit zero.
4. Run the tests in tests/codesquare.test.ts. Explain why an ordinary pre-insert find cannot replace the unique index.
5. In the browser, switch a published deadline into the past, demonstrate the closed route, then reopen it. Point out the link possession and lost-link limitations.
