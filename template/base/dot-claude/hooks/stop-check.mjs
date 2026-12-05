#!/usr/bin/env node
// Stop hook. When the agent builds on its own, "done" means every check passes.
// - Runs only if files changed, so read-only turns stay fast.
// - dial.json "checks" ([{name, cmd}]) run in parallel (for example unit tests and a browser test);
//   without it, the single "check" command runs.
// - Retries are bounded: after maxRetries failed attempts (default 3) the agent may stop and the human is told.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { projectDir, readDial, readInput } from "./lib.mjs";

const input = readInput();
const dial = readDial();

const checks = Array.isArray(dial.checks) && dial.checks.length ? dial.checks : dial.check ? [{ name: "check", cmd: dial.check }] : [];
if (!checks.length || dial.stages.build === "manual") process.exit(0);

const status = spawnSync("git", ["status", "--porcelain"], { cwd: projectDir, encoding: "utf8" });
if (status.status !== 0 || !status.stdout.trim()) process.exit(0); // not a git repo, or nothing changed

// Failed-attempt counter, one per session, kept outside the repo.
const counter = join(tmpdir(), `agent-dial-${createHash("sha1").update(`${projectDir}:${input.session_id ?? ""}`).digest("hex").slice(0, 12)}.json`);
const readFails = () => {
  try {
    return existsSync(counter) ? JSON.parse(readFileSync(counter, "utf8")).fails : 0;
  } catch {
    return 0;
  }
};

function runCheck({ name, cmd }) {
  return new Promise((resolve) => {
    const child = spawn(cmd, { cwd: projectDir, shell: true });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    const timer = setTimeout(() => child.kill("SIGKILL"), 840_000);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ name, cmd, ok: code === 0, out });
    });
  });
}

const results = await Promise.all(checks.map(runCheck));
const failed = results.filter((r) => !r.ok);

if (!failed.length) {
  rmSync(counter, { force: true });
  process.exit(0);
}

const maxRetries = Number.isInteger(dial.maxRetries) ? dial.maxRetries : 3;
const fails = readFails() + 1;
let canCount = true;
try {
  writeFileSync(counter, JSON.stringify({ fails }));
} catch {
  canCount = false;
}
// If the counter cannot be kept, fall back to one retry per turn so the loop can never run forever.
if (!canCount && input.stop_hook_active) process.exit(0);

const report = failed
  .map((r) => `$ ${r.cmd}  (${r.name})\n${r.out.trim().split("\n").slice(-40).join("\n")}`)
  .join("\n\n");

if (canCount && fails > maxRetries) {
  rmSync(counter, { force: true });
  process.stdout.write(
    JSON.stringify({
      systemMessage: `agent-dial: the checks still fail after ${maxRetries} attempts, so the agent stopped. A human needs to look: ${failed.map((r) => r.name).join(", ")}.`,
    }),
  );
  process.exit(0);
}

process.stdout.write(
  JSON.stringify({
    decision: "block",
    reason: `The checks failed, so the task is not done (attempt ${fails} of ${maxRetries}).\n${report}\nFix the code, not the check. Never weaken a test or lint rule to get green. If you are stuck, say so and stop.`,
  }),
);
