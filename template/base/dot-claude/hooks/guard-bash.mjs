#!/usr/bin/env node
// PreToolUse on Bash. Blocks what no level may do, asks for what needs a human.
import { decide, readDial, readInput } from "./lib.mjs";

const cmd = String(readInput().tool_input?.command ?? "");
const dial = readDial();
const has = (re) => re.test(cmd);

// Never, at any level.
if (has(/--no-verify\b/)) decide("deny", "Never skip git hooks (--no-verify). Fix what the hook reports.");
if (has(/\bgit\s+push\b[^\n]*(\s-f\b|--force)/)) decide("deny", "Never force-push. Ask the human.");
if (has(/\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f)/)) decide("deny", "This throws away work. Ask the human to run it.");
if (has(/\brm\s+-[a-z]*r[a-z]*f?\s+(\/|~|\.|\*)(\s|$)/)) decide("deny", "Refusing a recursive delete of a root, home or whole-project path.");
if (has(/(^|[\s;&|])(cat|less|more|head|tail|source|grep)\s+[^\n|;&]*\.env(?!\.example)(\.|\s|$)/)) {
  decide("deny", "Never read .env files: they hold secrets. Variable names belong in .env.example.");
}

// Production gate: the agent may act up to it and never past it (deploy is manual at every level).
const DEPLOY = [
  /\bvercel\b[^\n]*--prod\b/,
  /\bnetlify\s+deploy\b[^\n]*--prod\b/,
  /\bfly(ctl)?\s+deploy\b/,
  /\bkubectl\s+(apply|delete|rollout)\b/,
  /\bterraform\s+(apply|destroy)\b/,
  /\bpulumi\s+up\b/,
  /\b(npm|pnpm|yarn)\s+publish\b/,
  /\bcargo\s+publish\b/,
  /\bsupabase\s+db\s+push\b/,
  /\bprisma\s+migrate\s+deploy\b/,
  /\bgh\s+release\s+create\b/,
];
if (DEPLOY.some((re) => re.test(cmd))) {
  decide("deny", "Production gate: deploys, publishes and production migrations are human-only. Prepare it and hand over the exact command.");
}

// The agent may open pull requests and issues (gh pr create, gh issue create). It never merges: a human does.
if (has(/\bgh\s+pr\s+merge\b/) || has(/\bgh\s+api\b[^\n]*\/merge\b/)) {
  decide("deny", "Merging is human-only. Open the pull request with /open-pr and hand over the link.");
}

// Committing is a human decision unless the agent builds on its own.
if (has(/\bgit\s+commit\b/) && dial.stages.build !== "ai") {
  decide("ask", "The dial does not let the agent commit on its own at this level.");
}
process.exit(0);
