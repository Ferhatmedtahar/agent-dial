import type { DialConfig } from "./dial.js";
import type { Item, McpServer } from "./catalog.js";

type Json = Record<string, unknown>;
type HookGroup = { matcher?: string; hooks: { type: "command"; command: string; timeout?: number }[] };

const hook = (file: string, timeout?: number) => ({
  type: "command" as const,
  command: `node "$CLAUDE_PROJECT_DIR/.claude/hooks/${file}"`,
  ...(timeout ? { timeout } : {}),
});

/** The .claude/settings.json agent-dial wants. Merged into an existing file, never replacing it. */
export function buildSettings(dial: DialConfig, plugins: Extract<Item, { kind: "plugin" }>[]): Json {
  const checkParts = dial.check
    .split("&&")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => `Bash(${s})`);

  const publish = ["Bash(gh pr create *)", "Bash(gh issue create *)"];
  const autonomous = dial.level === 3;

  const marketplaces: Json = {};
  const enabled: Json = {};
  for (const p of plugins) {
    // the official marketplace is built into Claude Code; only third-party ones need declaring
    if (p.marketplace !== "claude-plugins-official") {
      marketplaces[p.marketplace] = { source: { source: "github", repo: p.repo } };
    }
    enabled[`${p.plugin}@${p.marketplace}`] = true;
  }

  const hooks: Record<string, HookGroup[]> = {
    SessionStart: [{ hooks: [hook("session-start.mjs", 10)] }],
    PreToolUse: [
      { matcher: "Bash", hooks: [hook("guard-bash.mjs", 10)] },
      { matcher: "Edit|Write|MultiEdit|NotebookEdit", hooks: [hook("guard-paths.mjs", 10)] },
    ],
    Stop: [{ hooks: [hook("stop-check.mjs", 900)] }],
  };

  return {
    $schema: "https://json.schemastore.org/claude-code-settings.json",
    permissions: {
      defaultMode: dial.stages.build === "ai" ? "acceptEdits" : "default",
      allow: [
        "Bash(git status *)",
        "Bash(git diff *)",
        "Bash(git log *)",
        "Bash(gh pr view *)",
        "Bash(gh pr list *)",
        "Bash(gh pr diff *)",
        "Bash(gh pr checks *)",
        "Bash(gh issue view *)",
        "Bash(gh issue list *)",
        ...(dial.stages.build === "manual" ? [] : checkParts),
        ...(autonomous ? publish : []),
      ],
      // Outward-facing: below level 3 the human says yes to each push, pull request and issue.
      ask: ["Bash(git push)", "Bash(git push *)", ...(autonomous ? [] : publish)],
      deny: ["Read(./.env)", "Read(./.env.*)", "Read(./secrets/**)", "Read(./**/*.pem)", "Read(./**/*.key)"],
    },
    hooks,
    ...(Object.keys(marketplaces).length ? { extraKnownMarketplaces: marketplaces } : {}),
    ...(Object.keys(enabled).length ? { enabledPlugins: enabled } : {}),
  };
}

const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Merge `ours` into `theirs` without removing or changing anything the user already has:
 * arrays are unioned, objects merged key by key, existing scalars win.
 */
export function merge(theirs: unknown, ours: unknown): unknown {
  if (theirs === undefined) return ours;
  if (Array.isArray(theirs) && Array.isArray(ours)) {
    const seen = new Set(theirs.map((x) => JSON.stringify(x)));
    return [...theirs, ...ours.filter((x) => !seen.has(JSON.stringify(x)))];
  }
  if (isObj(theirs) && isObj(ours)) {
    const out: Json = { ...theirs };
    for (const [k, v] of Object.entries(ours)) out[k] = merge(theirs[k], v);
    return out;
  }
  return theirs;
}

export function buildMcp(servers: McpServer[]): Json {
  return { mcpServers: Object.fromEntries(servers.map((s) => [s.id, s.config])) };
}
