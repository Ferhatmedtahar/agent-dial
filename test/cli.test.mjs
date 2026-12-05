import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CLI = join(import.meta.dirname, "..", "dist", "cli.js");
const init = (dir, ...flags) => spawnSync("node", [CLI, "--yes", "--no-install", "--dir", dir, ...flags], { encoding: "utf8" });

test("init --yes writes the harness with level 2 defaults", () => {
  const dir = mkdtempSync(join(tmpdir(), "agent-dial-cli-"));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts: { lint: "eslint .", test: "vitest" } }));
  writeFileSync(join(dir, "pnpm-lock.yaml"), "");
  const r = init(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  for (const f of ["AGENTS.md", "CLAUDE.md", "REVIEW.md", "docs/START-HERE.md", "docs/harness/autonomy.md", ".claude/hooks/guard-bash.mjs", ".claude/agents/verifier.md", ".claude/skills/council/SKILL.md", ".mcp.json"]) {
    assert.ok(existsSync(join(dir, f)), f);
  }
  assert.ok(!existsSync(join(dir, ".github/CODEOWNERS")), "team files only when team = yes");

  const dial = JSON.parse(readFileSync(join(dir, ".agents/dial.json"), "utf8"));
  assert.equal(dial.check, "pnpm lint && pnpm test");
  assert.equal(dial.stages.build, "ai");

  const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
  assert.doesNotMatch(agents, /\{\{[A-Z_]+\}\}/, "all placeholders replaced");
  assert.match(agents, /pnpm lint && pnpm test/);

  const settings = JSON.parse(readFileSync(join(dir, ".claude/settings.json"), "utf8"));
  assert.equal(settings.permissions.defaultMode, "acceptEdits");
  assert.ok(settings.enabledPlugins["superpowers@claude-plugins-official"]);
});

test("init never overwrites files and merges existing settings", () => {
  const dir = mkdtempSync(join(tmpdir(), "agent-dial-cli-"));
  writeFileSync(join(dir, "AGENTS.md"), "mine");
  mkdirSync(join(dir, ".claude"));
  writeFileSync(join(dir, ".claude/settings.json"), JSON.stringify({ permissions: { allow: ["Bash(make)"], defaultMode: "plan" }, model: "opus" }));
  assert.equal(init(dir).status, 0);
  assert.equal(readFileSync(join(dir, "AGENTS.md"), "utf8"), "mine");
  const s = JSON.parse(readFileSync(join(dir, ".claude/settings.json"), "utf8"));
  assert.equal(s.model, "opus");
  assert.equal(s.permissions.defaultMode, "plan", "user's value wins");
  assert.ok(s.permissions.allow.includes("Bash(make)"));
  assert.ok(s.hooks.PreToolUse.length >= 2);
  assert.equal(init(dir).status, 0);
  const again = JSON.parse(readFileSync(join(dir, ".claude/settings.json"), "utf8"));
  assert.equal(again.hooks.PreToolUse.length, s.hooks.PreToolUse.length, "re-running does not duplicate hooks");
});
