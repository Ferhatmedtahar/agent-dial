---
name: build-verify
description: Builder + verifier loop. One agent builds an approved plan, a fresh agent checks it, repeat until PASS (max 3 rounds). Cuts coordination - you review a verified result instead of steering each step.
disable-model-invocation: true
---
# /build-verify <plan file>

**Use when** there is an approved `docs/plans/*.md`. **Cost:** about 2× a plain build. **Needs:** build stage `ai` or `ai-draft`.

```mermaid
flowchart LR
  P[approved plan.md] --> B[builder]
  B --> C{check passes?}
  C -- no --> B
  C -- yes --> V[verifier, fresh context]
  V -- FAIL + evidence --> B
  V -- PASS --> H[hand over to human]
```

1. Read `.agents/dial.json`. If build is `manual`, stop: say so and offer to refine the plan instead.
2. Spawn the `builder` agent with the plan path. Wait for its report.
3. Spawn the `verifier` agent with the plan path. It has not seen the build conversation; keep it that way.
4. On `FAIL`, give the builder the verifier's findings verbatim and repeat from step 2. Stop after 3 rounds and hand
   the open findings to the human: a loop that does not converge means the plan is wrong, not the code.
5. On `PASS`, report: what changed, the verifier's evidence, and the manual test steps
   (`docs/_templates/manual-test.md`) the human should run.

Never mark the work done on the builder's word alone.
