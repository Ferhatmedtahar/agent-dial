#!/usr/bin/env node
// Stop hook. When the agent builds on its own, "done" means the check command passes.
// Runs only if files changed, so read-only turns stay fast.
import { spawnSync } from "node:child_process";
import { projectDir, readDial, readInput } from "./lib.mjs";

const input = readInput();
if (input.stop_hook_active) process.exit(0); // already sent back once this turn: let it stop

const dial = readDial();
if (!dial.check || dial.stages.build === "manual") process.exit(0);

const status = spawnSync("git", ["status", "--porcelain"], { cwd: projectDir, encoding: "utf8" });
if (status.status !== 0 || !status.stdout.trim()) process.exit(0); // not a git repo, or nothing changed

const run = spawnSync(dial.check, { cwd: projectDir, shell: true, encoding: "utf8", timeout: 840_000 });
if (run.status === 0) process.exit(0);

const tail = `${run.stdout ?? ""}${run.stderr ?? ""}`.trim().split("\n").slice(-40).join("\n");
process.stdout.write(
  JSON.stringify({
    decision: "block",
    reason: `The check failed, so the task is not done.\n$ ${dial.check}\n${tail}\nFix the code, not the check. Never weaken a test or lint rule to get green.`,
  }),
);
