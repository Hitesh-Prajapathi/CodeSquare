# Code0 development activity log

**Status: awaiting hands-on use.** The project was built with Codex in ChatGPT. This file contains no claim that Code0 has already been used. Complete three to five actual activities in CodeZero and summarise those results in the README before submitting.

## Connect the project

1. Open only this project in VS Code and initialise a Git repository if needed. Make an initial commit after reviewing the files. Never stage .env, private edit links or real applicant data.
2. Install [CodeZero by Frigga](https://marketplace.visualstudio.com/items?itemName=frigga.code0). Verify the identifier `frigga.code0`. Sign in to Frigga, check the selected organisation and add only this checkout for indexing.
3. Choose an available provider in CodeZero. For an existing Codex CLI, verify `codex --version` and `codex login status` in the integrated terminal. Use `codex login` if needed. A standalone Codex session is separate from CodeZero.
4. Check indexing status. Start a conversation from the CodeZero panel. Ask it to find the current submission pointer in this repository, then verify the answer against the code.

## Guided exercises

Each exercise needs your own inspection or change and verification. Record failed suggestions too.

| Ask inside CodeZero | Independent check |
| --- | --- |
| Find the two write operations that coordinate deadline changes and final acceptance. What happens if GitHub responds after the owner closes the form? | Open the implementation and run the deadline race test in `npm test`. Explain the role of the guarded assignment update. |
| Review submission retries for request IDs used with changed data. Suggest one missing regression test. | Add or refine a test. Check the persisted revision count and HTTP status. |
| Trace how a GitHub commit follows an edited submission into the source reader. | Run the mock adapter test. If network access is available, run the live smoke check and compare the pinned version on GitHub. |
| Check whether an incomplete rubric treats an explicit zero as missing. | Verify a pending score and zero in the UI, then run the review integration test. |
| Inspect the file tree’s keyboard navigation and propose one accessibility improvement. | Test with keyboard and a small viewport. Verify the change using a browser test and the syntax/build checks. |

## Copy this entry for each completed activity

- Date, CodeZero provider and actual task
- Prompt and relevant files
- Recommendation received
- What I accepted, modified or rejected, with reasoning
- Command or manual check I performed
- Actual observed outcome and remaining issue
- Commit or redacted evidence
