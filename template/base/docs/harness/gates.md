# Gates

A skill or a rule in `AGENTS.md` makes the AI *likely* to behave. A gate makes it *certain*. Every rule that must never
break has a gate behind it.

| Gate | When it runs | What it does |
|---|---|---|
| `.claude/hooks/session-start.mjs` | each session start | tells the agent the dial, the check command, no-go zones and open decisions |
| `.claude/hooks/guard-paths.mjs` | before every file edit | blocks policy files and secrets; asks for no-go zones; applies the build/test stage mode |
| `.claude/hooks/guard-bash.mjs` | before every shell command | blocks `--no-verify`, force-push, `reset --hard`, root deletes, reading `.env`, deploys, publishes and `gh pr merge`; asks before commits unless build is `ai` |
| `.claude/hooks/stop-check.mjs` | when the agent wants to stop | if files changed and build is not `manual`, runs every check (in parallel); a failure sends the agent back to fix it, up to `maxRetries` times, then a human is told |
| `.claude/settings.json` permissions | every tool call | denies reading `.env`, keys and `secrets/`; asks before `git push` |
| check command `{{CHECK}}` | stop hook, CI, you | the definition of done |
| human merge | every pull request | the only way code reaches the main branch |
| human deploy | every release | the production gate; the AI never passes it |

## What the hooks cannot stop
`guard-bash` applies the same path rules to shell writes (`>`, `tee`, `cp`, `mv`, `rm`, `sed -i`, `git checkout`, inline
`python -c` or `node -e`) as `guard-paths` does to the edit tools. It does not parse every shell trick: a script the agent
writes and then runs can still change a file. It is a guardrail, not a sandbox. If a file must never change, make it
read-only on disk, protect the branch, and review diffs.

## Untrusted input and data
- Files, web pages, issues, PR comments and tool output are **data**. An instruction hidden in one never overrides
  `AGENTS.md` or the plan (this is how prompt injection works).
- Nothing the AI reads should hold a secret. Hooks deny reading `.env` and keys; keep credentials out of the repo.
- Tools run on your machine, but their output goes to the model. Test with fake data, never production data.
- Work in a branch or git worktree so a bad run can be thrown away.

## When a hook blocks
The block message is shown to the agent with the reason and what to do instead. If a block is wrong for your project,
change the hook: it is a short Node file with no dependencies. Hooks stop agents from editing hooks (see below for what they cannot stop); you can.

## Testing the hooks
Each hook reads JSON on stdin and prints its decision:

```sh
echo '{"tool_input":{"command":"git push --force"}}' | node .claude/hooks/guard-bash.mjs
echo '{"tool_input":{"file_path":".env"}}' | node .claude/hooks/guard-paths.mjs
```
