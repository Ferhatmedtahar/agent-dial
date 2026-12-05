---
name: lanes
description: Split one approved plan into lanes (frontend, backend, docs, ...) that build in parallel, each in its own worktree, talking through one shared channel file. Use for plans that touch independent areas.
disable-model-invocation: true
---
# /lanes <plan file>

**Use when** a plan touches areas that can be built independently. **Cost:** one builder per lane plus a verifier.
**Needs:** build stage `ai`. Below that, say so and use `/build-verify` instead.

```mermaid
sequenceDiagram
  participant L as Lead (you)
  participant BE as backend lane
  participant FE as frontend lane
  participant D as docs lane
  participant CH as channel.md
  L->>CH: lanes, file ownership, contracts
  BE->>CH: CONTRACT: API shape published
  FE->>CH: ACK contract, building against it
  D->>CH: QUESTION @backend: error codes?
  BE->>CH: ANSWER: 400/404/409
  BE-->>L: done + check output
  FE-->>L: done + check output
  D-->>L: done
  L->>L: merge lanes in order, run verifier
```

1. **Split.** From the plan, assign every file to exactly one lane. Files two lanes need are owned by one of them; the
   other asks through the channel. Typical lanes: `backend`, `frontend`, `docs`. Two to four lanes, no more.
2. **Contracts first.** Write the shared shapes (API, events, types) into the channel before any lane starts. A lane that
   consumes a contract builds against it, not against the other lane's code.
3. **Channel.** Create `docs/plans/<plan-name>/channel.md`. Lanes only append, one line each:
   `[lane] TYPE: message` with TYPE one of `CONTRACT`, `QUESTION @lane`, `ANSWER`, `BLOCKED`, `DONE`.
4. **Run.** Spawn one `builder` per lane, each in its own git worktree, each told: its lane, the files it owns, the
   channel path. Lanes that depend on a contract change wait for its `ANSWER`.
5. **Merge.** Merge lanes in dependency order (usually backend, frontend, docs). Run the check after each.
6. **Verify.** Spawn the `verifier` on the merged result with the original plan.

Report per lane: files, check output, channel log summary. Any `BLOCKED` line goes to the human.
