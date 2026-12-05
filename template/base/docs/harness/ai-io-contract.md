# AI input / output contract

An agent is only as safe as what goes **in** and what it must pass on the way **out**.

```mermaid
flowchart LR
  subgraph IN["IN: what the agent is given"]
    A["AGENTS.md + CLAUDE.md"]
    D[".agents/dial.json<br/>(via session-start hook)"]
    T["intent / spec / plan<br/>for this change"]
    ADR["docs/adr/ +<br/>docs/architecture/"]
    P["decisions-pending.md<br/>= stop and ask"]
  end
  AG(["agent"])
  subgraph OUT["OUT: what it must pass"]
    G1["guard hooks<br/>paths + commands"]
    G2["stop hook<br/>check command"]
    V["verifier<br/>fresh context"]
    RT["/review-team"]
    H["human merge"]
    HD["human deploy"]
  end
  IN --> AG --> G1 --> G2 --> V --> RT --> H --> HD
```

## In: the agent never has to guess
| Input | Purpose |
|---|---|
| `AGENTS.md` | the rules, the definition of done, the map. Under 200 lines. |
| `.agents/dial.json` | what the agent may do on its own, per stage. Human-edit only. |
| intent, spec, plan | what this change is for, what it must do, how it gets built |
| `docs/adr/`, `docs/architecture/` | why things are the way they are |
| `docs/decisions-pending.md` | questions the agent must not answer itself |

## Out: every layer is a gate
| Layer | Checks |
|---|---|
| guard hooks | the agent stays inside its stage modes, no-go zones and the never-list |
| stop hook | the check command passes before "done" |
| verifier | the change does what the plan says, shown with evidence |
| review team | UX, UI, architecture, security, ranked by `REVIEW.md` |
| human merge | intent and risk |
| human deploy | the production gate |
