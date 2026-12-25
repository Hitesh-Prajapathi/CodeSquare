# Review tools

## Opening a submission

Select a name in the assignment list or the review queue. The dialog shows the answers, contact fields, documents and timestamps the applicant supplied. The edits count excludes the first submission. Select a revision to see what changed. This request reads MongoDB. Opening a profile or exporting a workbook makes no repository requests.

Choose **Review code** to open the saved Git commit. CodeSquare calls the repository’s default branch the primary branch, even when its name differs from `main`. The commit ID captured at submission time stays fixed. A later push cannot change the reviewed files. GitHub still needs to make that commit available. A submission with no repository can be reviewed using the form and attachments.

## Inspecting branches

- Choose **Commits** and then **Expand graph** to see parent relationships, merge lanes and matching branch labels. History pages have 20 entries. Branch labels refer to current heads and can differ from historical branch names. A partial history can have parents outside the visible page.
- Choose the branch name above the file tree to browse up to 100 heads per page. Only the requested branch is explored. Opening a branch does not edit the candidate’s submission. If a branch moves while you read it, refresh the picker and select the branch again.
- Use **Return to submitted code** to continue the review. The commit graph shows the history of the selected version. It does not download the full history of every branch.
- A text preview stops at the file size limit of 512 KiB. Open an excluded file on GitHub to inspect it. Browser previews never execute the project.

## Commenting on code

In the current submission, open **Source** if you are reading a rendered README. Drag across a passage and choose **Comment**. You can also click the first line number and Shift-click the last. Enter the observation in the floating editor, pick its category and post it. A numbered marker and a matching note appear immediately.

Select the note to open its file and line range. Browsers with text highlighting support also highlight the selected characters. A general note made from **Notes → New note** has no source location. When browsing a different branch, this is the only available note type. Its branch label is for context. Clicking it makes no branch request.

Posting or removing a note saves the current review draft, including pending valid marks and feedback. If a field is invalid or a save fails, correct the field or retry the draft save before leaving. A completed current review must be reopened before editing. Old revisions remain read-only.

## Exporting the workbook

**Export XLSX** includes the entire assignment across pages and filters. Treat it as private because it contains candidate data and reviewer notes.

| Worksheet | Contents |
| --- | --- |
| Submissions | Latest responses, contact fields, repository, revision, status, marks and feedback |
| Revision history | All accepted revisions and their individual reviews |
| Documents | Labels, original links or authenticated attachment references by revision |
| Comments | Number, category, branch, path, line range and reviewer text |

Times use UTC. Configure `APP_ORIGIN` for absolute attachment links. Without a configured origin a stored file can appear as an attachment ID. PDF bytes, session credentials and private edit links are excluded. Workbooks are built in memory, so benchmark large assignments before increasing the intake size.

## Optional Groq features

Set `GROQ_API_KEY` on the server and restart it. The demo works without a key. Do not put a key into a browser setting or commit it. Test first with the fictional Orbit sample.

### Assignment web page

Paste complete HTML with embedded CSS into **Web page**. The preview uses DOMPurify, a restricted content policy and a sandboxed frame. Scripts, remote assets, navigation and interactive forms are restricted. Keep the candidate response fields in the form builder. Earlier plain Markdown briefs still render.

**Convert to HTML with Groq** asks permission to send the selected brief text and public form configuration for a proposed page. It supports existing text, the form or an uploaded text PDF of up to 12 pages and 15,000 extracted characters. Paste the text of a linked document or upload a local copy. For scanned PDFs supply the text manually. Verify dates, required fields and instructions in the preview before accepting the page. This action is separate from the reviewer’s permission to inspect a submission.

### Project questions

1. Open the floating logo on a submitted commit. Drag the logo or the panel handle to reposition it. Choose **Allow for this submission**. Each new review or revision starts without consent. Closing the panel keeps your session. Reset clears the chat and permission. It cannot recall data already sent.
2. Ask a focused question such as “Does the task query limit results to the current workspace?” Use the file references to inspect the evidence.
3. To request a provisional breakdown choose **Suggest scores using the rubric** or confirm a typed scoring request. Check the reasons and enter any final marks yourself. Suggestions never update the saved evaluation.

The server checks the owner, revision and explicit consent. It supplies the assignment title, form field settings, question labels and up to 2,600 characters of requirements. A private summary under **Assistant requirements** overrides automatic extraction. This is useful for linked documents and form-only assignments. Keep grading instructions in the separate rubric so ordinary requests exclude them.

LangChain supplies the current question, up to three previous questions and a filtered list of repository paths with a budget of roughly 6,500 characters. One read-only tool call can request up to four listed files from the submitted commit. Each excerpt contains up to the first 2,400 characters. The server rejects unlisted paths and omits known secret files and common binary formats. It supplies the rubric only for a scoring request and checks returned criterion IDs and point ranges.

The application does not attach profile records, candidate answers, reviewer notes or stored marks. File names, source, prompts and briefs can still contain private information. Redaction is limited. Use only material you have permission to send to Groq. No chat history is stored in MongoDB. The model cannot execute code, browse the deployed application, change grades or decide whether to hire someone. Treat missing evidence as a reason to inspect the source yourself.

## Verification

Run `npm test` for API and MongoDB checks, `npm run test:browser` for the user flows and `npm run test:github` for a live public repository check. The automated provider tests substitute controlled responses to exercise consent, file selection, branch reads and rubric handling. The browser test uses a controlled assistant reply. The included tour records the running demo with fictional submissions. Live provider access depends on credentials and available quota.
