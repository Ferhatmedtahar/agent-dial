# {{PROJECT}}: rules for AI agents

This file is for every agent (Claude Code, Codex, Cursor, Gemini, ...). Claude-only extras live in `CLAUDE.md`.
It is short on purpose: details live in the files it points to. Read those before you work in their area.

## 1. The dial
How much you may do on your own is set in `.agents/dial.json`, which only a human edits. Current level: **{{LEVEL}}**.

{{STAGE_TABLE}}

- **manual**: the human does it. You read, explain, and write proposals in `docs/`, never the code itself.
- **AI drafts, you approve**: you do it, a human approves before it counts.
- **AI does it, the gates approve**: you do it; the check command and the verifier decide if it is done.
- Full explanation: `docs/harness/autonomy.md`.

## 2. Definition of done
- **`{{CHECK}}`** is the only definition of done. A task is not finished while it fails. Paste its output; never claim
  "done" without it.
- Never weaken a test, a lint rule or the check to get green. Fix the code.

## 3. Never
1. Never deploy, publish or run production migrations. You may prepare everything up to the production gate; a human
   runs the last command.
2. Never push, force-push, skip git hooks (`--no-verify`) or rewrite history.
3. Never read or write secrets (`.env`, keys). Variable names belong in `.env.example`.
4. Never edit policy files: `.agents/dial.json`, `.claude/settings.json`, `.claude/hooks/`, `REVIEW.md`.
5. Never change a no-go zone without a human's yes:
{{NOGO}}
6. Never decide a row marked `OPEN` in `docs/decisions-pending.md`. Stop and ask, quoting the row.
7. Never start the app or a dev server. Ask the human, and give them manual test steps
   (`docs/_templates/manual-test.md`).

## 4. How work flows
Every stage leaves a file in git that the next stage reads. Together they are the audit trail.

```mermaid
flowchart LR
  I["intent.md<br/>what + why"] --> S["spec.md<br/>requirements + design"]
  S --> P["plan.md<br/>files, order, proof"]
  P --> B["diff + tests"]
  B --> R["review findings"]
  R --> M{human merges}
  M --> D{human deploys}
```

1. **Read first.** Read the code and docs your task touches. Never ask what the code can answer.
2. **Size it.** A typo or small obvious fix: just do it. Anything else gets the chain below, scaled to its size: a
   medium change may be a 5-line plan.
3. **Intent** (`docs/intent/`, template `docs/_templates/intent.md`): the problem in the requester's words.
4. **Spec** (`docs/specs/`): requirements, design, flagged concerns. Decisions that are hard to undo become an ADR
   (`docs/adr/`).
5. **Plan** (`docs/plans/`): files that change, order of work, risks, and the proof that it works.
6. **Build** to the plan. When the build departs from the plan, update the plan in the same change.
7. **Prove it**: run the check, then hand over what changed, the check output, manual test steps, and open questions.

Ask the human ONE numbered list of open questions, each with your proposed answer, and wait.

## 5. Patterns (Claude Code slash commands, explained in `docs/harness/patterns.md`)
| Command | What | When |
|---|---|---|
| `/build-verify` | builder builds, a fresh verifier checks, loop until PASS | every approved plan |
| `/lanes` | frontend / backend / docs lanes in parallel, one shared channel | plans that touch independent areas |
| `/best-of-n` | N attempts, verify each, keep the best, roll back the rest | risky or taste-heavy changes |
| `/council` | several models plan the same spec, compare, vote | big or one-way-door decisions |
| `/review-team` | UX, UI (screenshots), architecture, security reviewers | before asking a human to merge |

## 6. Map
| Path | What |
|---|---|
| `docs/START-HERE.md` | read order for humans and agents |
| `docs/harness/` | how the dial, gates and patterns work |
| `docs/adr/` | decisions, numbered; the reason things are the way they are |
| `docs/architecture/` | diagrams of how the system fits together |
| `docs/decisions-pending.md` | open questions nobody may decide alone |
| `docs/_templates/` | intent, spec, plan, ADR, task brief, manual test |
| `.agents/dial.json` | the dial (human-edit only) |
