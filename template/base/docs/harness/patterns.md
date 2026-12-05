# Patterns: five ways to run agents

Each pattern is a Claude Code slash command in `.claude/skills/<name>/SKILL.md`, with a diagram and the exact steps.
They only run when you type them, because they cost more than a plain session.

| Pattern | Problem it solves | Cost | Lowest build mode |
|---|---|---|---|
| `/build-verify` | You keep checking the AI's work by hand | ~2× | `ai-draft` |
| `/lanes` | One agent is slow on a plan that spans frontend, backend and docs | 1 builder per lane | `ai` |
| `/best-of-n` | The first attempt at a risky or taste-heavy change is often not the best | N× | `ai` |
| `/council` | One model's blind spots decide a big architecture choice | 1 plan per member | any (writes docs only) |
| `/review-team` | Review misses UX, visual, architecture or security issues | 4 reviewers | any (report only) |

## Three flow shapes
Every pattern is one of three shapes. Pick the shape your task needs.

| Shape | Meaning | Examples here |
|---|---|---|
| Model choice | the agent decides the next step | a plain session, `/council` (the model weighs plans) |
| Fixed sequence | step A, then B, then C, every time | `/build-verify`, `/open-pr` |
| Parallel work | start independent steps together, join when all finish | `/lanes`, `/best-of-n`, `/review-team`, the `checks` list |

Also in the box with them: `/open-pr` and `/file-issue` take work out of the session (a pull request, an issue) so others
can pick it up.

## Which one when

```mermaid
flowchart TD
  Q{What are you doing?}
  Q -- "a big or one-way decision" --> C["/council"]
  Q -- "building an approved plan" --> R{plan spans independent areas?}
  R -- yes --> L["/lanes"]
  R -- no --> K{risky or about taste?}
  K -- yes --> N["/best-of-n"]
  K -- no --> B["/build-verify"]
  L & N & B --> T["/review-team"]
  C --> R
  T --> H[human merges]
```

## Why they are built this way
- **The builder never grades its own work.** The verifier and reviewers start with a fresh context, so their verdict is
  not colored by the assumptions that produced the code.
- **Evidence, not claims.** Every report pastes command output or screenshots.
- **Loops are capped.** Three build-verify rounds, at most four best-of-N attempts. Not converging means the plan is
  wrong, and that is a human question.
- **Lanes talk through one file.** `docs/plans/<name>/channel.md` is append-only, so you can read the whole conversation
  afterwards.
- **The council never sees each other's plans.** Independent answers make agreement meaningful.

## Base skills each agent should have
The agent files mention these by name and use them when installed (agent-dial's skill packs install most of them).

| Agent | Base skills |
|---|---|
| `builder` | test-driven-development, executing-plans, karpathy-guidelines, code-simplification |
| `verifier` | verification-before-completion, diagnosing-bugs |
| `planner` | grill-me, to-spec, brainstorming, architecture-patterns |
| `ux-reviewer` | accessibility-compliance, ux-copy, ui-ux-pro-max |
| `ui-reviewer` | impeccable, design-taste-frontend, hallmark, ui-ux-pro-max + Chrome DevTools MCP |
| `architecture-reviewer` | improve-codebase-architecture, codebase-design, graphify, understand-anything |
| `security-reviewer` | security-and-hardening, security-review |
