---
name: council
description: Council of models. Several planners (other CLIs like codex and gemini when enabled, Claude subagents with different lenses otherwise) plan the same spec independently, then compare and vote. Use for big or one-way-door decisions.
disable-model-invocation: true
---
# /council <spec file>

**Use when** a decision is expensive to undo: architecture, data model, a new service, a vendor. **Cost:** one plan per
member plus the comparison; external CLIs bill their own accounts.

```mermaid
flowchart LR
  S[spec.md] --> C1[codex CLI]
  S --> C2[gemini CLI]
  S --> C3[planner: simplicity]
  S --> C4[planner: scale]
  S --> C5[planner: security]
  C1 & C2 & C3 & C4 & C5 --> T[comparison table]
  T --> V[vote with rubric]
  V --> A[ADR draft + chosen plan]
  A --> H{plan stage = ai?}
  H -- no --> HU[human approves]
  H -- yes --> B["/build-verify"]
```

1. Read `.agents/dial.json` → `council`. Members, 3 to 5 in total:
   - `codex: true` and `codex` on PATH → run `codex exec "<prompt>"` with Bash.
   - `gemini: true` and `gemini` on PATH → run `gemini -p "<prompt>"` with Bash.
   - Fill the remaining seats with `planner` subagents, each with a different lens: `simplicity`, `scale`, `security`,
     `cost`, `user`.
   The prompt for every member is the same: the spec path, "write an implementation plan using
   docs/_templates/plan.md", and the output path `docs/plans/<spec-name>/council/<member>.md`.
   External CLIs print to stdout: save their output to that path yourself.
2. Do not let members see each other's plans.
3. Compare in `docs/plans/<spec-name>/council/compare.md`: one row per member with approach, files touched, biggest
   risk, cost to build, cost to undo. Note where members agree: agreement across different models is the strongest signal.
4. Vote. Score each plan 1–5 on: solves the spec, risk, simplicity, fits existing ADRs, reversibility. Highest total
   wins; on a tie, prefer the more reversible plan. Merge in good ideas from losing plans only if they do not conflict.
5. Write the winner to `docs/plans/<spec-name>.md` and draft an ADR (`docs/_templates/adr.md`) recording the options
   and why the winner won.
6. If the plan stage is not `ai`, stop here for human approval.
