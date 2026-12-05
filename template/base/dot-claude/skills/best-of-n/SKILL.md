---
name: best-of-n
description: Build the same plan N times in separate worktrees, verify each, keep the best and roll back the rest. Use for risky or taste-heavy changes where the first attempt is often not the best.
disable-model-invocation: true
---
# /best-of-n <plan file> [n]

**Use when** a change is risky, ambiguous or about taste (UI, an algorithm, a refactor). **Cost:** N× a build.
`n` defaults to `bestOfN` in `.agents/dial.json` (2). Never above 4. **Needs:** build stage `ai`.

```mermaid
flowchart TD
  P[plan.md] --> A1[attempt 1<br/>worktree]
  P --> A2[attempt 2<br/>worktree]
  P --> A3[attempt N<br/>worktree]
  A1 --> V1{verifier}
  A2 --> V2{verifier}
  A3 --> V3{verifier}
  V1 & V2 & V3 --> S[score: PASS first,<br/>then fewer findings,<br/>then smaller diff]
  S --> K[keep the winner]
  S --> R[remove the other worktrees]
  K --> H{level 3?}
  H -- yes --> M[ready for merge review]
  H -- no --> Q[human picks from the summary]
```

1. Spawn N `builder` agents, each in its own git worktree, same plan. Give each a different nudge so they do not
   converge: "simplest that works", "most robust", "closest to existing patterns".
2. Spawn a `verifier` for each finished attempt.
3. Score: any `FAIL` loses to any `PASS`; then fewer findings; then the smaller diff.
4. If the dial's build stage is `ai` and the level is 3, keep the winner. Otherwise show the human a table (attempt,
   verdict, findings, diff size, one-line approach) and let them pick.
5. Roll back the losers: remove their worktrees and branches. Nothing from a losing attempt reaches the main branch.

If every attempt fails, do not try again: report the shared failure. It usually means the plan needs changing.
