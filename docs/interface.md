# CodeSquare interface

## Reviewer

Use the sun or moon in the header to choose a theme. Until you choose one, CodeSquare follows the device setting. Theme preference is the only app setting stored in local storage. The account menu contains Sign out.

The assignment list opens in grid view. Progress rings show the saved builder step or the reviewed share of all submissions. Use the three-dot menu to share a link, edit a deadline or reuse an assignment. The review queue shows open work across assignments. Select a row to view the candidate’s answers and revision history. Choose Review code to request the Git tree. The Export XLSX button exports the full assignment regardless of filters. A copy needs its own deadline. Leaving through the header prompts you to confirm if you have unsaved builder changes, line notes or marks.

Press `/` outside an input to focus the main search field. Search, status, sorting and page are reflected in the URL. The queue lists totals for the assignment, while pagination counts matching results. The back arrow from a revision returns to the selected queue. Candidate and assignment names in the demo are fictional.

## Builder

Document accepts a PDF or HTTPS link. Web page previews static HTML with embedded CSS. Form only omits the brief. Where enabled, Groq can draft HTML from these sources for the recruiter to check. Later steps stay locked until the current inputs are valid. Choose a starting mode and set the cutoff in the selected time zone. The desktop sidebar previews the visible field list and lets you check a narrower presentation. **Preview** opens the complete candidate form. The public page never shows the rubric. Drafts can be saved before completion. Publishing locks the brief and scoring rules. A deadline can still be edited from the queue.

## Candidate

Check a repository to see its commit before submitting. A complete URL triggers verification after a short pause. A pending check also runs before submission. The server verifies the commit again on save. A failed check can be retried without resetting the rest of the form. Keep your private receipt. An edit preserves the submitted commit unless you explicitly refresh it or replace the repository.

## Review workspace

Select text in source view and post a private comment in the floating editor. Numbered badges show where each comment starts. The Notes list reopens that path, selects the saved lines and highlights the original selection in supporting browsers. Other branches allow general notes only.

Alternatively, open a source file. Select the first line number, then Shift-click the last. Choose **Note**, enter a private observation, and choose **Comment**. CodeSquare saves the review draft immediately when its fields are valid. Select a note’s path to jump back to those lines. The Score tab shows the running total and how many criteria have been scored. Compare revisions shows differences against the immediately preceding revision. A completed score can be reopened on the current revision. Earlier revisions stay read-only. Next review steps through unfinished work across assignments in newest-first order and wraps to the beginning.

Only a requested source file is fetched. The open workspace retains up to twelve previews in memory for one immutable revision. The cache is discarded on revision change or exit. UI transitions respect reduced motion. Slow queue fetches show placeholder rows. Standard sign-in shows one branded loading cycle. Reduced-motion mode skips the delay. The front end loads the builder, submission portal and repository reader as separate chunks.

## Visual assets and checks

The six assignment illustrations, dimensional logo and animated loaders use local SVGs. The sign-in mark animates the projection of stacked vector faces. Major navigation uses an expanding circle from the click position. Theme changes reuse this transition. Reduced motion and browsers without view transitions use immediate navigation. Inter is bundled through Fontsource. DM Mono is bundled with its license in `public/`. Icons come from Lucide. No runtime image or font service is required.

Run `SCREENSHOTS=1 npm run test:browser` on macOS or Linux to regenerate the screenshots from a fresh temporary demo. This workflow uses test records and a sample repository. It does not publish a public site or contact candidates.
