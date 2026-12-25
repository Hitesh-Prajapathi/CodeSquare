# CodeSquare interface

## Reviewer

Use the sun or moon in the header to choose a theme. Until you choose one, CodeSquare follows the device setting. Theme preference is the only app setting stored in local storage. The account menu contains Sign out.

The assignment list opens in grid view. A segmented bar on a draft shows the last saved builder step. A continuous bar on a published assignment shows the reviewed share of all submissions. Use the link icon to open the sharing dialog, or the duplicate icon to create an independent draft. A copy needs its own deadline.

Press `/` outside an input to focus the main search field. Search, status, sorting and page are reflected in the URL. The queue lists totals for the assignment, while pagination counts matching results. The back arrow from a revision returns to the selected queue. Candidate and assignment names in the demo are fictional.

## Builder

Choose a starting mode and set the cutoff in the selected time zone. The desktop sidebar previews the visible field list and lets you check a narrower presentation. **Preview** opens the complete candidate form. The public page never shows the rubric. Drafts can be saved before completion. Publishing locks the brief and scoring rules. A deadline can still be edited from the queue.

## Candidate

Check a repository to see its commit before submitting. If you skip the button, the app checks it when you submit. The server verifies the commit again on save. A failed check can be retried without resetting the rest of the form. Keep your private receipt. An edit preserves the submitted commit unless you explicitly refresh it or replace the repository.

## Review workspace

Open a source file. Select the first line number, then Shift-click the last. Choose **Note**, enter a private observation, add it to the draft and save. Select a note’s path to jump back to those lines. The Score tab shows assessed points and remaining criteria. A completed score can be reopened on the current revision. Earlier revisions stay read-only.

Only a requested source file is fetched. The open workspace retains up to twelve previews in memory for one immutable revision. The cache is discarded on revision change or exit. UI transitions respect reduced motion. Slow queue fetches show placeholder rows after 150 ms. The front end loads the builder, submission portal and repository reader as separate chunks.

## Visual assets and checks

The six assignment illustrations share one local WebP derived from the approved, AI-generated concept art. Inter is bundled through Fontsource. DM Mono is bundled with its license in `public/`. Icons come from Lucide. No runtime image or font service is required.

Run `SCREENSHOTS=1 npm run test:browser` on macOS or Linux to regenerate the screenshots from a fresh temporary demo. This workflow uses test records and a sample repository. It does not publish a public site or contact candidates.
