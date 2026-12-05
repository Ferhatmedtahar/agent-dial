# Architecture

Diagrams of how the system fits together, in Mermaid so they render on GitHub and stay diffable.
Ask an agent to fill this in from the code ("draw the architecture of this repo into docs/architecture/README.md"),
then correct it. Keep one diagram per question: what runs where, how data flows, who calls whom.

## System context

```mermaid
flowchart LR
  U[User] --> APP[{{PROJECT}}]
  APP --> DB[(Database)]
  APP --> EXT[External services]
```

## Modules
| Module | Owns | Talks to |
|---|---|---|
| | | |
