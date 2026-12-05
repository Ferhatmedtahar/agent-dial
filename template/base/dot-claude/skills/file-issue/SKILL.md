---
name: file-issue
description: File a GitHub issue from a bug, an idea or an unfinished spec, written so another agent or person can pick it up. Use only when the human asks.
---
# /file-issue <what it is about>

**Use when** the human wants work captured for later: a bug you found, a follow-up the plan left out, a spec to build.

1. Read the code and `docs/` first. Check `gh issue list --search "<keywords>"` so you do not file a duplicate.
2. Write the issue:
   - **Title:** the problem or outcome in one line.
   - **Problem:** what is wrong or missing, in the requester's words. For a bug: steps, expected, actual, evidence.
   - **Acceptance criteria:** a checklist someone could test.
   - **Context:** links to `docs/intent`, `docs/specs`, the file and line involved.
   - **Out of scope:** what this issue deliberately does not cover.
3. Show the draft first. Below level 3 Claude Code also asks the human to approve the `gh issue create` call; at
   level 3 you may create it directly.
4. Create it with `gh issue create --title ... --body-file ...` (or the GitHub MCP). Add labels only if they exist.
5. Reply with the issue link.

Never put secrets, customer data or private URLs in an issue.
