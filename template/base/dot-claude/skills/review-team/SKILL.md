---
name: review-team
description: Team of reviewers on a finished change - UX, UI with real screenshots, architecture and security - in parallel, merged into one findings report ranked by severity. Use before asking a human to merge.
disable-model-invocation: true
---
# /review-team [base branch]

**Use when** a change is ready for merge review. **Cost:** four reviewers in parallel. **Needs:** Chrome DevTools MCP for
the UI reviewer, and a running app (the human starts it).

```mermaid
flowchart LR
  D[diff vs base] --> UX[ux-reviewer]
  D --> UI[ui-reviewer<br/>screenshots]
  D --> AR[architecture-reviewer]
  D --> SE[security-reviewer]
  UX & UI & AR & SE --> R[one report,<br/>ranked by severity]
  R --> H[human decides merge]
```

1. Work out the diff against the base branch (default `main`). Skip reviewers that have nothing to look at: no UI
   change → no `ux-reviewer` / `ui-reviewer`.
2. If UI changed, ask the human once for the URL of the running app and pass it to `ui-reviewer`.
3. Spawn the reviewers in parallel. Each reports with the severities in `REVIEW.md`.
4. Merge into `docs/reviews/<YYYY-MM-DD>-<branch>.md`: Important first, then Nits (capped as `REVIEW.md` says),
   duplicates merged, each finding with its source reviewer and evidence.
5. Hand the report to the human. Findings inform the merge decision; they never approve or block it on their own.
   Fixing findings is a new `/build-verify` run, after the human says which ones to fix.
