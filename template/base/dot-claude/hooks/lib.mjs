// Shared helpers for agent-dial hooks. Node only, no dependencies.
import { readFileSync } from "node:fs";
import { join, relative, isAbsolute } from "node:path";

export const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();

export function readInput() {
  try {
    return JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    return {};
  }
}

/** .agents/dial.json is the single source of truth. Missing or broken file = safest defaults. */
export function readDial() {
  const fallback = {
    level: 1,
    stages: { plan: "ai-draft", design: "ai-draft", build: "ai-draft", test: "ai", review: "ai-draft" },
    check: "",
    noGo: [],
  };
  try {
    return { ...fallback, ...JSON.parse(readFileSync(join(projectDir, ".agents", "dial.json"), "utf8")) };
  } catch {
    return fallback;
  }
}

/** Project-relative path with forward slashes, or null when the file is outside the project. */
export function rel(p) {
  if (!p) return null;
  const r = relative(projectDir, isAbsolute(p) ? p : join(projectDir, p)).split("\\").join("/");
  return r.startsWith("..") ? null : r;
}

/** Answer a PreToolUse call: "deny" blocks, "ask" shows the user a prompt, both explain why. */
export function decide(decision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: decision, permissionDecisionReason: reason },
    }),
  );
  process.exit(0);
}

/** Does a project-relative path fall inside a zone like "payments/" or "src/auth"? */
export function inZone(path, zone) {
  const z = zone.replace(/^\.?\//, "").replace(/\/$/, "");
  return path === z || path.startsWith(z + "/");
}
