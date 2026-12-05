# ADR-0001: Adopt agent-dial and set the autonomy dial

- **Status:** Accepted
- **Date:** {{DATE}}

## Context
AI agents write code faster than people can review it line by line. Without written rules, each session guesses how
much it may do, and the guess differs between people and between days.

## Decision
- Rules for agents live in `AGENTS.md`; enforcement lives in `.claude/hooks/`; the autonomy setting lives in
  `.agents/dial.json`, which only humans edit.
- Starting level: **{{LEVEL}}**.
- Definition of done: `{{CHECK}}`.
- Deploy stays manual at every level. No-go zones always need a human's yes.
- Every change leaves its intent, spec, plan and review in `docs/`, so humans can read and approve before relying on AI.

## Consequences
- Raising or lowering the dial is a one-line change, recorded in git history.
- Hooks are short Node files with no dependencies; anyone can read and change them.
- Agents other than Claude Code read `AGENTS.md` but do not run the hooks: there the rules are advisory.
