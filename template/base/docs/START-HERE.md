# Start here

This project was set up with [agent-dial](https://github.com/Ferhatmedtahar/agent-dial) on {{DATE}}. Everything it added is
plain files you can read, change and commit. Nothing was installed globally.

**Read in this order** (about 15 minutes):

1. [`harness/autonomy.md`](harness/autonomy.md): how much the AI does on its own here, and how to change it.
2. [`../AGENTS.md`](../AGENTS.md): the rules every agent follows.
3. [`harness/gates.md`](harness/gates.md): what is blocked, what asks you, and what checks "done".
4. [`harness/patterns.md`](harness/patterns.md): the five ways to run agents (`/build-verify`, `/lanes`, `/best-of-n`,
   `/council`, `/review-team`), plus `/open-pr` and `/file-issue`.
5. [`harness/verification.md`](harness/verification.md): how the AI proves a change works (tests, scripts, a real browser).
6. [`harness/ai-io-contract.md`](harness/ai-io-contract.md): what goes into the agent and what it must pass on the way out.

**Where things go**

| Folder | Holds | Written by |
|---|---|---|
| `intent/` | the problem, in the requester's words | anyone, AI can draft |
| `specs/` | requirements + design for one change | AI drafts, human approves |
| `plans/` | how one change gets built: files, order, proof | AI drafts, human approves |
| `adr/` | decisions that are hard to undo, and why | AI drafts, human approves |
| `architecture/` | diagrams of how the system fits together | both |
| `reviews/` | `/review-team` reports | AI |
| `decisions-pending.md` | open questions nobody may decide alone | human |
| `_templates/` | starting points for all of the above | human |

**Trust it step by step.** Start at a low level, read what the AI writes in `plans/` and `reviews/`, and raise the dial
in `.agents/dial.json` only when its plans match what you would have done. Lower it the same way.
