# Working as a team

With several people, hooks on one laptop are not enough: the rules have to hold for everyone, and no single agent may
approve its own work. Three settings outside this repo finish the job.

1. **Branch protection on `main`** (GitHub → Settings → Branches): require a pull request, at least one approval,
   review from Code Owners, and the CI check (your check command `{{CHECK}}`) passing. No direct pushes.
2. **Code owners**: replace `@your-org/leads` in `.github/CODEOWNERS`. Changes to `AGENTS.md`, `.agents/`, `.claude/`
   and ADRs then need a lead's approval, so nobody can quietly raise their own dial.
3. **Shared settings**: `.claude/settings.json` is committed, so everyone's agent runs the same hooks. Personal tweaks go
   in `.claude/settings.local.json` (git-ignored).

```mermaid
flowchart LR
  A[agent on a branch] --> PR[pull request]
  PR --> CI[CI: check command]
  PR --> RT["/review-team report"]
  CI & RT --> CO[code owner approves]
  CO --> M[merge]
  M --> REL[release manager deploys]
```

**Larger teams** (10+): pin a different dial per area by keeping no-go zones per team, and consider managed settings
from your Claude admin console so the hooks cannot be switched off locally.
