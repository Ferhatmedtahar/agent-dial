# Gates

A skill or a rule in `AGENTS.md` makes the AI *likely* to behave. A gate makes it *certain*. Every rule that must never
break has a gate behind it.

| Gate | When it runs | What it does |
|---|---|---|
| `.claude/hooks/session-start.mjs` | each session start | tells the agent the dial, the check command, no-go zones and open decisions |
| `.claude/hooks/guard-paths.mjs` | before every file edit | blocks policy files and secrets; asks for no-go zones; applies the build/test stage mode |
| `.claude/hooks/guard-bash.mjs` | before every shell command | blocks `--no-verify`, force-push, `reset --hard`, root deletes, reading `.env`, deploys and publishes; asks before commits unless build is `ai` |
| `.claude/hooks/stop-check.mjs` | when the agent wants to stop | if files changed and build is not `manual`, runs the check command; a failure sends the agent back to fix it |
| `.claude/settings.json` permissions | every tool call | denies reading `.env`, keys and `secrets/`; asks before `git push` |
| check command `{{CHECK}}` | stop hook, CI, you | the definition of done |
| human merge | every pull request | the only way code reaches the main branch |
| human deploy | every release | the production gate; the AI never passes it |

## When a hook blocks
The block message is shown to the agent with the reason and what to do instead. If a block is wrong for your project,
change the hook: it is a short Node file with no dependencies. Agents cannot edit hooks; you can.

## Testing the hooks
Each hook reads JSON on stdin and prints its decision:

```sh
echo '{"tool_input":{"command":"git push --force"}}' | node .claude/hooks/guard-bash.mjs
echo '{"tool_input":{"file_path":".env"}}' | node .claude/hooks/guard-paths.mjs
```
