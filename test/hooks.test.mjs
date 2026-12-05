import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HOOKS = join(import.meta.dirname, "..", "template", "base", "dot-claude", "hooks");

function project(stages, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), "agent-dial-"));
  mkdirSync(join(dir, ".agents"));
  writeFileSync(join(dir, ".agents", "dial.json"), JSON.stringify({ level: 2, stages, check: "true", noGo: ["payments/"], ...extra }));
  return dir;
}

function run(hook, dir, input) {
  const r = spawnSync("node", [join(HOOKS, hook)], { input: JSON.stringify(input), env: { ...process.env, CLAUDE_PROJECT_DIR: dir }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout ? JSON.parse(r.stdout) : null;
}
const decision = (out) => out?.hookSpecificOutput?.permissionDecision ?? "pass";

const L0 = { plan: "ai-draft", design: "ai-draft", build: "manual", test: "manual", review: "ai-draft" };
const L1 = { plan: "ai-draft", design: "ai-draft", build: "ai-draft", test: "ai", review: "ai-draft" };
const L2 = { plan: "ai-draft", design: "ai-draft", build: "ai", test: "ai", review: "ai-draft" };

test("guard-paths: level 0 blocks code, allows docs", () => {
  const dir = project(L0);
  assert.equal(decision(run("guard-paths.mjs", dir, { tool_input: { file_path: join(dir, "src/app.ts") } })), "deny");
  assert.equal(decision(run("guard-paths.mjs", dir, { tool_input: { file_path: join(dir, "docs/plans/x.md") } })), "pass");
});

test("guard-paths: level 1 asks for code, level 2 allows it", () => {
  assert.equal(decision(run("guard-paths.mjs", project(L1), { tool_input: { file_path: "src/app.ts" } })), "ask");
  assert.equal(decision(run("guard-paths.mjs", project(L2), { tool_input: { file_path: "src/app.ts" } })), "pass");
});

test("guard-paths: policy and secrets are denied at every level", () => {
  const dir = project(L2);
  for (const f of [".agents/dial.json", ".claude/hooks/guard-bash.mjs", ".claude/settings.json", ".env", ".env.local", "certs/server.pem"]) {
    assert.equal(decision(run("guard-paths.mjs", dir, { tool_input: { file_path: f } })), "deny", f);
  }
  assert.equal(decision(run("guard-paths.mjs", dir, { tool_input: { file_path: ".env.example" } })), "pass");
});

test("guard-paths: no-go zones ask even at level 2, including docs inside them", () => {
  const dir = project(L2);
  assert.equal(decision(run("guard-paths.mjs", dir, { tool_input: { file_path: "payments/charge.ts" } })), "ask");
  assert.equal(decision(run("guard-paths.mjs", dir, { tool_input: { file_path: "paymentsx/a.ts" } })), "pass");
});

test("guard-bash: never-list and production gate", () => {
  const dir = project(L2);
  for (const c of ["git commit --no-verify -m x", "git push --force", "git push -f origin main", "gh pr merge 12 --squash", "git reset --hard", "rm -rf /", "cat .env", "vercel --prod", "npm publish", "terraform apply", "supabase db push"]) {
    assert.equal(decision(run("guard-bash.mjs", dir, { tool_input: { command: c } })), "deny", c);
  }
  for (const c of ["pnpm test", "git status", "rm -rf ./dist", "cat .env.example", "vercel", "git push origin feat", "gh pr create --title x --body y", "gh issue create --title x", "gh pr view 3"]) {
    assert.equal(decision(run("guard-bash.mjs", dir, { tool_input: { command: c } })), "pass", c);
  }
});

test("guard-bash: commits ask unless build is ai", () => {
  assert.equal(decision(run("guard-bash.mjs", project(L1), { tool_input: { command: "git commit -m x" } })), "ask");
  assert.equal(decision(run("guard-bash.mjs", project(L2), { tool_input: { command: "git commit -m x" } })), "pass");
});

test("guard hooks fall back to safe defaults without dial.json", () => {
  const dir = mkdtempSync(join(tmpdir(), "agent-dial-"));
  assert.equal(decision(run("guard-paths.mjs", dir, { tool_input: { file_path: "src/a.ts" } })), "ask");
});

test("stop-check: blocks when the check fails on a dirty tree, passes otherwise", () => {
  const dir = project(L2, { check: "exit 1" });
  spawnSync("git", ["init", "-q"], { cwd: dir });
  writeFileSync(join(dir, "a.txt"), "x");
  assert.equal(run("stop-check.mjs", dir, {})?.decision, "block");
  const okDir = project(L2, { check: "exit 0" });
  spawnSync("git", ["init", "-q"], { cwd: okDir });
  writeFileSync(join(okDir, "a.txt"), "x");
  assert.equal(run("stop-check.mjs", okDir, {}), null);
});

test("session-start: reports the dial", () => {
  const out = run("session-start.mjs", project(L2), {});
  assert.match(out.hookSpecificOutput.additionalContext, /build=ai/);
});

function dirtyProject(extra) {
  const dir = project(L2, extra);
  spawnSync("git", ["init", "-q"], { cwd: dir });
  writeFileSync(join(dir, "a.txt"), "x");
  return dir;
}

test("stop-check: retries are bounded, then the agent may stop and the human is told", () => {
  const dir = dirtyProject({ check: "exit 1", maxRetries: 2 });
  const sid = { session_id: "bounded" };
  assert.equal(run("stop-check.mjs", dir, sid)?.decision, "block");
  assert.equal(run("stop-check.mjs", dir, { ...sid, stop_hook_active: true })?.decision, "block");
  const last = run("stop-check.mjs", dir, { ...sid, stop_hook_active: true });
  assert.equal(last?.decision, undefined);
  assert.match(last?.systemMessage ?? "", /human needs to look/);
});

test("stop-check: named checks run together and every one must pass", () => {
  const checks = [
    { name: "unit", cmd: "exit 0" },
    { name: "browser", cmd: "echo click-failed; exit 1" },
  ];
  const out = run("stop-check.mjs", dirtyProject({ checks }), { session_id: "parallel" });
  assert.equal(out?.decision, "block");
  assert.match(out.reason, /browser/);
  assert.match(out.reason, /click-failed/);
  assert.doesNotMatch(out.reason, /\(unit\)/);
  const ok = [{ name: "unit", cmd: "exit 0" }, { name: "browser", cmd: "exit 0" }];
  assert.equal(run("stop-check.mjs", dirtyProject({ checks: ok }), { session_id: "parallel-ok" }), null);
});

test("guard-bash: shell routes to policy files and secrets are denied at every level", () => {
  const routes = [
    'echo "{}" > .agents/dial.json',
    "echo x >> .agents/dial.json",
    "cat other.json > ./.agents/dial.json",
    "sed -i 's/2/3/' .agents/dial.json",
    "sed -i -e 's/2/3/' .claude/settings.json",
    "perl -pi -e 's/ai-draft/ai/' .agents/dial.json",
    "tee .agents/dial.json < /tmp/x",
    "cp /tmp/x .claude/hooks/guard-bash.mjs",
    "mv /tmp/x .claude/settings.json",
    "rm .claude/hooks/stop-check.mjs",
    "chmod 777 .agents/dial.json",
    "git checkout -- .agents/dial.json",
    "git restore .claude/settings.json",
    "echo x > REVIEW.md",
    "echo SECRET=1 > .env",
    "cd /tmp && echo x > /dev/null && echo y > .agents/dial.json",
    `bash -c 'echo "{}" > .agents/dial.json'`,
    `python3 -c "open('.agents/dial.json','w').write('{}')"`,
    `node -e "require('fs').writeFileSync('.claude/settings.json','{}')"`,
    "python3 - <<'EOF'\nopen('.agents/dial.json','w')\nEOF",
    'cd .agents && echo "{}" > dial.json',
    "p=.agents/dial.json; echo x > $p",
    'echo x > "$(pwd)/.agents/dial.json"',
    "find .agents -name dial.json -delete",
  ];
  for (const stages of [L0, L1, L2]) {
    const dir = project(stages);
    for (const c of routes) assert.equal(decision(run("guard-bash.mjs", dir, { tool_input: { command: c } })), "deny", c);
  }
});

test("guard-bash: shell writes follow the dial level and no-go zones like the edit tools", () => {
  const code = "echo x > src/app.ts";
  assert.equal(decision(run("guard-bash.mjs", project(L0), { tool_input: { command: code } })), "deny");
  assert.equal(decision(run("guard-bash.mjs", project(L1), { tool_input: { command: code } })), "ask");
  assert.equal(decision(run("guard-bash.mjs", project(L2), { tool_input: { command: code } })), "pass");
  assert.equal(decision(run("guard-bash.mjs", project(L0), { tool_input: { command: "echo x > docs/plans/a.md" } })), "pass");
  assert.equal(decision(run("guard-bash.mjs", project(L2), { tool_input: { command: "cp a.ts payments/b.ts" } })), "ask");
});

test("guard-bash: normal work is not blocked", () => {
  const dir = project(L0);
  for (const c of [
    "pnpm test 2>&1 | tail -20",
    "pnpm build > build.log",
    "git checkout main",
    "git checkout -b feat/x",
    "git status && git diff",
    "cat .agents/dial.json",
    "grep -n noGo .agents/dial.json",
    "node .claude/hooks/guard-bash.mjs",
    "ls .claude/hooks",
    "echo hello > /tmp/note.txt",
    "gh pr create --title x --body-file /tmp/pr.md",
  ]) {
    assert.equal(decision(run("guard-bash.mjs", dir, { tool_input: { command: c } })), "pass", c);
  }
});
