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

![agent-dial setup demo](docs/images/demo.gif)

Run it once in your project. It asks 6 questions, adds some files, and exits. Nothing stays installed.
Made for [Claude Code](https://claude.com/claude-code). Works for one developer or a team.

## The dial

You pick how much the AI does, **one dial for the whole project**. You can change it any time by editing one line.
For folders that need extra care, list them as no-go folders (like `payments/`): the AI always asks first there, at every level.

| Level | The AI | You |
|---|---|---|
| **0 · Docs only** | writes plans and docs | write all the code |
| **1 · Pair** | writes code, asks before every edit | approve every edit |
| **2 · Delegate** | builds and tests from a plan you approved | approve the plan and the merge |
| **3 · Autonomous** | plans, builds, tests, reviews | approve the merge |

Always, at every level:
- **Deploys are human only.** The AI can prepare a release, never ship it.
- **No-go folders ask first.** They are the only per-folder control: the AI must ask before touching `payments/` or any folder you list.
- **Docs first.** The AI writes the intent, spec and plan to `docs/` so you can read it before it codes.

## What you get

| Added | What it is |
|---|---|
| `AGENTS.md`, `CLAUDE.md` | the rules the AI follows |
| `.agents/dial.json` | your dial setting (hooks stop the AI from editing it) |
| `.claude/hooks/` | 4 small scripts that enforce the rules |
| `.claude/agents/` | 7 helper agents: builder, verifier, planner, 4 reviewers |
| `.claude/skills/` | 5 ways to work plus `/open-pr` and `/file-issue`, as `/commands` (below) |
| `docs/` | plans, decisions and templates; start with `docs/START-HERE.md` |
| `.mcp.json` | the MCP servers you picked (Context7, GitHub, Supabase, Figma) |

It also downloads the skill packs you pick, straight from their own repos.

## The 5 commands

| Command | What it does |
|---|---|
| `/build-verify` | one agent builds, a fresh one checks it, repeat until it passes |
| `/lanes` | frontend, backend and docs work in parallel and talk in one shared file |
| `/best-of-n` | several tries at the same task, keep the best |
| `/council` | several planners plan separately, then vote: Claude helpers with different viewpoints, plus Codex and Gemini if you have them installed (not required) |
| `/review-team` | UX, UI (with screenshots), architecture and security reviews |

## The 4 hooks

Rules in a text file are only suggestions. Hooks are checked every time.

| Hook | What it does |
|---|---|
| `session-start` | tells the AI your dial setting |
| `guard-paths` | blocks secrets and policy files, asks about no-go folders |
| `guard-bash` | blocks force-push, `--no-verify`, deploys, publishes and `gh pr merge` |
| `stop-check` | runs your checks before the AI can say "done"; if they keep failing, it stops and tells you |

## Tools the AI picks by itself

`AGENTS.md` tells the AI when to reach for them, so you don't have to ask:

- **Context7:** looks up current library docs before writing code that calls an API.
- **claude-mem:** searches past sessions before re-deciding something.
- **graphify / Understand-Anything:** maps a big or unfamiliar codebase first.
- **caveman:** only when you ask for short replies.

Hooks stop the AI's edit tools and the common shell routes to your policy files (`> file`, `tee`, `cp`, `mv`, `rm`,
`sed -i`, `git checkout`, inline `python -c`/`node -e`). **It's a guardrail, not a sandbox:** a script the AI writes and
runs, or a clever shell trick, can still get around it. For hard protection, make the policy files read-only
(`chmod a-w .agents/dial.json`) or use your OS or CI permissions. Review the AI's diffs.

## Prove it works

"Done" means shown, not claimed. The AI uses the lowest step that really proves the change:

1. **Checks:** format, lint and types.
2. **Tests:** unit and integration tests.
3. **Run it:** a script or `curl` on the real code.
4. **Use it:** for anything a user sees, a fresh verifier agent opens the running app with the Chrome DevTools MCP,
   clicks through it, takes a screenshot, and reads the console and failed requests.
5. **You:** a person tries what's risky.

Tests and the browser check run side by side, and **both** must pass. In `.agents/dial.json`:

```json
"checks": [
  { "name": "unit", "cmd": "pnpm test" },
  { "name": "browser", "cmd": "pnpm test:e2e" }
],
"maxRetries": 3
```

If they still fail after `maxRetries` tries, the AI stops and tells you. Details: `docs/harness/verification.md`.

## Pull requests and issues

- `/open-pr` pushes a branch and opens a pull request with a plain summary, a colour-coded diagram and the test
  evidence. It never merges: a hook blocks `gh pr merge`, so you do.
- `/file-issue` writes a GitHub issue another agent or person can pick up.

Below level 3, Claude Code asks you before it creates either one. Needs the [`gh`](https://cli.github.com) CLI or the
GitHub MCP.

## Where the ideas come from

- Anthropic's *AI-Native SDLC Playbook*: every stage leaves a document the next one reads,
  and hooks enforce the rules.
- [software-factory](https://github.com/cbeeswax/software-factory): issues in, reviewed pull requests out. It's a
  runner that works through your GitHub issues. agent-dial is the opposite: a one-time setup for the session you
  already use, with a dial instead of a pipeline.
- Google Cloud's AI Harness Crash Course: context and memory, tools, safety, and three layers of evaluation
  (code checks, an AI judge, a human).

## Which languages?

Any. The setup is just rules, docs and hooks, not tied to a language.

- It finds your test command for **Node, Python, Rust and Go** (and `justfile` / `Makefile`).
- For anything else (Java, C#, PHP, Ruby...), type your own command when it asks, like `./gradlew test`.
- You need **Node 20+** installed, because the hooks are small Node scripts.

## Options

```sh
npx create-agentdial --yes          # no questions: level 2, Core + Understanding + Memory, GitHub + Context7
npx create-agentdial --no-install   # write files only, skip skill downloads
npx create-agentdial --force        # overwrite files that already exist
```

Existing files are kept. `settings.json` and `.mcp.json` are merged, not replaced.

## Skill packs

You choose these when you run it (Core, Understanding and Memory are pre-ticked; `--no-install` skips every download).
They come from each repo's **latest version**, not a pinned one, and agent-dial has not audited their contents. Skills
run with the AI's permissions, so read what a pack added (it all lands in git) before you commit it.

- **Core:** [superpowers](https://github.com/obra/superpowers), [Matt Pocock skills](https://github.com/mattpocock/skills), [Karpathy guidelines](https://github.com/multica-ai/andrej-karpathy-skills), [agent-skills](https://github.com/addyosmani/agent-skills), [ECC](https://github.com/affaan-m/everything-claude-code), [ponytail](https://github.com/DietrichGebert/ponytail)
- **Understanding:** [graphify](https://github.com/Graphify-Labs/graphify), [Understand-Anything](https://github.com/Egonex-AI/Understand-Anything), [Agent Reach](https://github.com/Panniantong/Agent-Reach), [last30days](https://github.com/mvanhorn/last30days-skill)
- **Big projects** (pick one): [gstack](https://github.com/garrytan/gstack), [GSD](https://github.com/gsd-build/get-shit-done), [BMAD](https://github.com/bmad-code-org/BMAD-METHOD)
- **Memory:** [claude-mem](https://github.com/thedotmack/claude-mem) (remembers past sessions)
- **Saving tokens:** [caveman](https://github.com/JuliusBrussee/caveman), [headroom](https://github.com/headroomlabs-ai/headroom)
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
