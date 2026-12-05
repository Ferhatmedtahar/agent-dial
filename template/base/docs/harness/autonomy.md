# The autonomy dial

One setting decides how much the AI does on its own: `.agents/dial.json`. Hooks read it on every action, so a change
takes effect at once. Only humans edit it; the hooks block agents from touching it.

Current level: **{{LEVEL}}**

{{STAGE_TABLE}}

## The levels

| Level | The AI | You approve | Good for |
|---|---|---|---|
| **0 · Docs only** | writes intent, specs, plans, ADRs, diagrams; reviews | all code is yours | regulated code, learning a codebase, teams new to AI |
| **1 · Pair** | builds, but every edit asks you first | every edit | getting to know how the AI works |
| **2 · Delegate** | builds and verifies on its own from an approved plan | intent, spec, plan, merge | most product work |
| **3 · Autonomous** | plans, builds, verifies; runs lanes, best-of-N, review team | the merge | well-tested code with a small blast radius |
| **Custom** | each stage set on its own | depends | e.g. AI tests, humans design |

Two things hold at every level:
- **Deploy is always manual.** The AI may prepare a release up to the production gate and never past it.
- **No-go zones always ask.** Paths listed in `noGo` need a human's yes for every edit, even at level 3.

```mermaid
flowchart LR
  subgraph L0["0 · Docs only"]
    a0[intent] --> b0[spec] --> c0[plan] --> d0["code: human"]
  end
  subgraph L2["2 · Delegate"]
    a2[intent ✋] --> b2[spec ✋] --> c2[plan ✋] --> d2[build + verify 🤖] --> e2[merge ✋]
  end
  subgraph L3["3 · Autonomous"]
    a3[intent ✋] --> b3[spec 🤖] --> c3[plan 🤖] --> d3[lanes / best-of-N 🤖] --> e3[review team 🤖] --> f3[merge ✋]
  end
```
✋ = a human approves · 🤖 = the gates approve (check command + verifier) · deploy is ✋ at every level.

## What each stage mode means in practice

| Mode | Hooks do | Example |
|---|---|---|
| `manual` | block code edits; the AI writes a proposal in `docs/plans/` instead | build = manual at level 0 |
| `ai-draft` | ask you before each edit | build = ai-draft at level 1 |
| `ai` | allow edits; the stop hook runs the check before the AI may say "done" | build = ai at level 2 |

Docs (`*.md`, `docs/`) can always be written: they are how the AI proposes things at any level.

## Changing the dial
Edit `.agents/dial.json`:

```json
{
  "level": 2,
  "stages": { "plan": "ai-draft", "design": "ai-draft", "build": "ai", "test": "ai", "review": "ai-draft" },
  "check": "pnpm lint && pnpm test",
  "noGo": ["payments/", "auth/"],
  "bestOfN": 2,
  "council": { "codex": false, "gemini": false }
}
```

`stages` is what the hooks enforce; `level` is a label. One more knob lives in `.claude/settings.json`:
`permissions.defaultMode` (`acceptEdits` when build is `ai`, otherwise `default`). Change it with the level.

**Raise the dial** when the AI's plans in `docs/plans/` keep matching what you would have done and `/review-team` finds
little. **Lower it** after a bad merge, in a new area of the code, or for anything legal, financial or security-critical.
