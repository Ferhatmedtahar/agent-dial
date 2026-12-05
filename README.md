<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
  <img src="docs/images/logo-light.svg" width="360" alt="agent-dial">
</picture>

**Set up your project for AI agents in one command. You decide how much they do on their own.**

[![npm](https://img.shields.io/npm/v/create-agentdial)](https://www.npmjs.com/package/create-agentdial)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

</div>

```sh
npx create-agentdial
```

Run it once in your project. It asks 6 questions, adds some files, and exits. Nothing stays installed.
Made for [Claude Code](https://claude.com/claude-code). Works for one developer or a team.

## The dial

You pick how much the AI does. You can change it any time by editing one line.

| Level | The AI | You |
|---|---|---|
| **0 · Docs only** | writes plans and docs | write all the code |
| **1 · Pair** | writes code, asks before every edit | approve every edit |
| **2 · Delegate** | builds and tests from a plan you approved | approve the plan and the merge |
| **3 · Autonomous** | plans, builds, tests, reviews | approve the merge |

Always, at every level:
- **Deploys are human only.** The AI can prepare a release, never ship it.
- **No-go folders ask first.** List folders like `payments/` and the AI must ask before touching them.
- **Docs first.** The AI writes the intent, spec and plan to `docs/` so you can read it before it codes.

## What you get

| Added | What it is |
|---|---|
| `AGENTS.md`, `CLAUDE.md` | the rules the AI follows |
| `.agents/dial.json` | your dial setting (the AI can't edit it) |
| `.claude/hooks/` | 4 small scripts that enforce the rules |
| `.claude/agents/` | 7 helper agents: builder, verifier, planner, 4 reviewers |
| `.claude/skills/` | 5 ways to work, as `/commands` (below) |
| `docs/` | plans, decisions and templates; start with `docs/START-HERE.md` |
| `.mcp.json` | the MCP servers you picked (GitHub, Supabase, Figma) |

It also downloads the skill packs you pick, straight from their own repos.

## The 5 commands

| Command | What it does |
|---|---|
| `/build-verify` | one agent builds, a fresh one checks it, repeat until it passes |
| `/lanes` | frontend, backend and docs work in parallel and talk in one shared file |
| `/best-of-n` | several tries at the same task, keep the best |
| `/council` | Claude, Codex and Gemini plan separately, then vote |
| `/review-team` | UX, UI (with screenshots), architecture and security reviews |

## The 4 hooks

Rules in a text file are only suggestions. Hooks are checked every time.

| Hook | What it does |
|---|---|
| `session-start` | tells the AI your dial setting |
| `guard-paths` | blocks secrets and policy files, asks about no-go folders |
| `guard-bash` | blocks force-push, `--no-verify`, deploys and publishes |
| `stop-check` | runs your tests before the AI can say "done" |

## Which languages?

Any. The setup is just rules, docs and hooks, not tied to a language.

- It finds your test command for **Node, Python, Rust and Go** (and `justfile` / `Makefile`).
- For anything else (Java, C#, PHP, Ruby...), type your own command when it asks, like `./gradlew test`.
- You need **Node 20+** installed, because the hooks are small Node scripts.

## Options

```sh
npx create-agentdial --yes          # no questions, use defaults
npx create-agentdial --no-install   # write files only, skip skill downloads
npx create-agentdial --force        # overwrite files that already exist
```

Existing files are kept. `settings.json` and `.mcp.json` are merged, not replaced.

## Skill packs

You choose these when you run it. They come from their own repos.

- **Core:** [superpowers](https://github.com/obra/superpowers), [Matt Pocock skills](https://github.com/mattpocock/skills), [Karpathy guidelines](https://github.com/multica-ai/andrej-karpathy-skills), [agent-skills](https://github.com/addyosmani/agent-skills), [ECC](https://github.com/affaan-m/everything-claude-code), [ponytail](https://github.com/DietrichGebert/ponytail)
- **Understanding:** [graphify](https://github.com/Graphify-Labs/graphify), [Understand-Anything](https://github.com/Egonex-AI/Understand-Anything), [Agent Reach](https://github.com/Panniantong/Agent-Reach), [last30days](https://github.com/mvanhorn/last30days-skill)
- **Big projects** (pick one): [gstack](https://github.com/garrytan/gstack), [GSD](https://github.com/gsd-build/get-shit-done), [BMAD](https://github.com/bmad-code-org/BMAD-METHOD)
- **Saving tokens:** [caveman](https://github.com/JuliusBrussee/caveman), [claude-mem](https://github.com/thedotmack/claude-mem), [headroom](https://github.com/headroomlabs-ai/headroom)
- **Design:** [taste](https://github.com/Leonxlnx/taste-skill), [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), [impeccable](https://github.com/pbakaus/impeccable), [hallmark](https://github.com/Nutlope/hallmark), [archify](https://github.com/tt-a1i/archify), [logo design](https://github.com/kaankiziltug/logo-design-skill), [brand identity](https://github.com/fatihaydost/brand-identity-skill), [unslop](https://github.com/heydamir/unslop)

## Other AI tools

`AGENTS.md` and `docs/` work with Codex, Cursor and Gemini CLI. Hooks and `/commands` only work in Claude Code.

## Develop

```sh
npm install
npm test
node dist/cli.js --dir /tmp/try-it
```

## License

MIT. Each skill keeps its own license.
