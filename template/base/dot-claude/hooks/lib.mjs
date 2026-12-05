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

// ---- one set of path rules, used by guard-paths (edit tools) and guard-bash (shell writes) ----

const PROTECTED = [".agents/dial.json", ".claude/settings.json", ".claude/hooks/", "REVIEW.md"];
const NOISE = /(^|\/)(node_modules|dist|build|\.next|coverage|tmp|\.cache)\/|\.log$/; // build output, not code

/**
 * What may the agent do to this project file? Returns ["deny" | "ask", reason], or null when it may.
 * policyOnly: check only policy files and secrets (used when a shell command merely *mentions* a path).
 */
export function pathVerdict(file, dial, { policyOnly = false } = {}) {
  // 1. Policy files: only a human changes the rules the agent works under.
  if (PROTECTED.some((z) => inZone(file, z))) {
    return ["deny", `${file} is policy and human-edit only. Propose the change in your reply instead.`];
  }
  // 2. Secrets never pass through the agent.
  if (/(^|\/)\.env(?!\.example$)(\.|$)/.test(file) || /\.(pem|key)$/.test(file) || inZone(file, "secrets")) {
    return ["deny", `${file} holds secrets. Never read or write it; variable names belong in .env.example.`];
  }
  if (policyOnly) return null;

  const isDoc = file.endsWith(".md") || file.endsWith(".mdx") || inZone(file, "docs");
  const isTest = /(^|\/)(__tests__|tests?|spec)\//.test(file) || /\.(test|spec)\.[a-z]+$/.test(file);

  // 3. No-go zones: always a human decision, whatever the level.
  const zone = (dial.noGo ?? []).find((z) => inZone(file, z));
  if (zone) return ["ask", `${file} is in the no-go zone "${zone}" (.agents/dial.json). A human must approve this edit.`];

  // 4. Stage modes.
  if (isDoc || NOISE.test(file)) return null; // docs are how the AI proposes things; build output is not code
  const stage = isTest ? dial.stages.test : dial.stages.build;
  const what = isTest ? "test" : "build";
  if (stage === "manual") {
    return ["deny", `The dial says ${what} is manual: humans write this code. Write what you would change as a plan in docs/plans/ instead.`];
  }
  if (stage === "ai-draft") return ["ask", `The dial says ${what} is "AI drafts, human approves".`];
  return null;
}

// ---- shell writes: a guardrail for the common routes, not a sandbox ----

const POLICY_MENTION = /\.agents\/dial\.json|\.claude\/(settings\.json|hooks\/)|\bREVIEW\.md\b|\bdial\.json\b|\b(guard-bash|guard-paths|stop-check|session-start)\.mjs\b/;
const POLICY_FILES = /^(dial\.json|REVIEW\.md|guard-bash\.mjs|guard-paths\.mjs|stop-check\.mjs|session-start\.mjs)$/;
const WRITERS = new Set(["tee", "cp", "mv", "rm", "install", "truncate", "touch", "chmod", "chown", "ln", "dd", "patch", "rsync", "unlink", "shred"]);
const GIT_WRITERS = new Set(["checkout", "restore", "stash", "apply", "reset", "clean", "rm", "mv"]);
const INTERPRETERS = /^(python[\d.]*|node|deno|bun|ruby|perl|php)$/;
const SHELLS = /^(sh|bash|zsh|dash)$/;

const unquote = (t) => t.replace(/^["']|["']$/g, "");

/**
 * Files a shell command writes to. `strong` targets get the full rules (policy, secrets, no-go, dial level);
 * `weak` ones (git checkout/reset, inline interpreters) only the policy and secrets rules.
 */
export function shellWrites(cmd, depth = 0) {
  const strong = new Set();
  const weak = new Set();
  const segments = String(cmd).split(/\n|;|&&|\|\|?|(?<!>)&(?!>)/);
  for (const seg of segments) {
    const tokens = (seg.match(/"[^"]*"|'[^']*'|[^\s]+/g) ?? []).map(unquote);
    // redirections: > file, >> file, 2> file
    for (const m of seg.matchAll(/(?:^|[\s\d])>{1,2}\s*(?!&)("[^"]+"|'[^']+'|[^\s;&|<>]+)/g)) strong.add(unquote(m[1]));
    while (tokens[0] && (/^\w+=/.test(tokens[0]) || ["sudo", "command", "env", "time", "nohup"].includes(tokens[0]))) tokens.shift();
    const [first = "", ...args] = tokens;
    const plain = args.filter((a) => !a.startsWith("-"));
    if (WRITERS.has(first)) {
      if (first === "dd") for (const a of args) a.startsWith("of=") && strong.add(a.slice(3));
      else for (const a of plain) strong.add(a);
    } else if (first === "sed" || first === "perl") {
      if (args.some((a) => /^-[a-z]*i/.test(a) || a === "--in-place")) {
        const hasScriptFlag = args.some((a) => a === "-e" || a === "-f" || /^-[a-z]*e$/.test(a));
        const files = hasScriptFlag ? plain.slice(plain.length > 1 ? 1 : 0) : plain.slice(1);
        for (const a of files) strong.add(a);
      }
    } else if (first === "git" && GIT_WRITERS.has(args.find((a) => !a.startsWith("-")) ?? "")) {
      for (const a of plain.slice(1)) weak.add(a);
    } else if (first === "find" && /\s(-delete|-exec)\b/.test(seg) && POLICY_MENTION.test(seg)) {
      weak.add(".agents/dial.json");
    } else if (SHELLS.test(first) && depth < 2) {
      const i = args.indexOf("-c");
      if (i >= 0 && args[i + 1]) {
        const inner = shellWrites(args[i + 1], depth + 1);
        inner.strong.forEach((x) => strong.add(x));
        inner.weak.forEach((x) => weak.add(x));
      }
    } else if (INTERPRETERS.test(first) && (POLICY_MENTION.test(seg) || (/<<-?\s*["']?\w+/.test(seg) && POLICY_MENTION.test(String(cmd))))) {
      // a script or inline code that mentions a policy file: assume it writes it, unless it only runs a hook
      if (!/^\s*(node)\s+["']?[^\s"']*\.claude\/hooks\/[\w.-]+\.mjs/.test(seg.replace(/^\s*(\w+=\S+\s+)*/, ""))) weak.add(".agents/dial.json");
    }
  }
  // A target we cannot resolve ($VAR, $(pwd)) in a command that names a policy file: assume the worst.
  const all = [...strong, ...weak];
  if (all.some((t) => /[$`]/.test(t)) && POLICY_MENTION.test(String(cmd))) weak.add(".agents/dial.json");
  // The same file name in another folder (cd .agents && echo > dial.json).
  for (const t of all) if (POLICY_FILES.test(t.split("/").pop() ?? "")) weak.add(".agents/dial.json");
  return { strong: [...strong], weak: [...weak] };
}
