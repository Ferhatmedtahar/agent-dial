#!/usr/bin/env node
import * as p from "@clack/prompts";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CHROME_DEVTOOLS, MCP_SERVERS, PACKS, type Item } from "./catalog.js";
import { detect } from "./detect.js";
import { LEVELS, MODE_LABELS, STAGES, STAGE_LABELS, type DialConfig, type Level, type Stage, type StageMode } from "./dial.js";
import { render } from "./render.js";
import { buildMcp, buildSettings, merge } from "./settings.js";

const HELP = `agent-dial: one-time Claude Code setup with an autonomy dial

Usage: npx create-agentdial [init] [options]

Options:
  --yes          accept every default, ask nothing
  --force        overwrite files that already exist (settings are always merged)
  --no-install   write files only; skip fetching skills
  --dir <path>   project folder (default: current folder)
  -h, --help     show this help
`;

const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), "..", "template");

function args() {
  const a = process.argv.slice(2);
  const flag = (f: string) => a.includes(f);
  const dirIdx = a.indexOf("--dir");
  return {
    help: flag("-h") || flag("--help"),
    yes: flag("--yes") || flag("-y"),
    force: flag("--force"),
    install: !flag("--no-install"),
    dir: resolve(dirIdx >= 0 ? (a[dirIdx + 1] ?? ".") : "."),
  };
}

/** Exit cleanly when the user presses Ctrl+C on a prompt. */
function ok<T>(v: T): Exclude<T, symbol> {
  if (p.isCancel(v)) {
    p.cancel("Cancelled. Nothing was written.");
    process.exit(0);
  }
  return v as Exclude<T, symbol>;
}

const onPath = (bin: string) => spawnSync(process.platform === "win32" ? "where" : "which", [bin], { stdio: "ignore" }).status === 0;

async function main() {
  const opt = args();
  if (opt.help) return void console.log(HELP);

  p.intro("agent-dial");
  const found = detect(opt.dir);
  const hasCodex = onPath("codex");
  const hasGemini = onPath("gemini");

  // ---- questions -----------------------------------------------------------
  const team = opt.yes ? false : ok(await p.confirm({ message: "Will other people commit to this repo?", initialValue: false }));

  const check = opt.yes
    ? found.check
    : ok(
        await p.text({
          message: `"Is it done?" command (format, lint, types, tests)${found.stack !== "unknown" ? ` · detected ${found.stack}` : ""}`,
          initialValue: found.check,
          placeholder: "e.g. pnpm lint && pnpm test",
        }),
      ).trim();

  const levelChoice = opt.yes
    ? 2
    : ok(
        await p.select<Level | "custom">({
          message: "How much should the AI do on its own?",
          initialValue: 2,
          options: [
            ...([0, 1, 2, 3] as Level[]).map((l) => ({ value: l, label: `${l} · ${LEVELS[l].name}`, hint: LEVELS[l].hint })),
            { value: "custom" as const, label: "Custom", hint: "choose per stage" },
          ],
        }),
      );

  let stages: Record<Stage, StageMode>;
  if (levelChoice === "custom") {
    stages = { ...LEVELS[2].stages };
    for (const s of STAGES) {
      stages[s] = ok(
        await p.select<StageMode>({
          message: STAGE_LABELS[s],
          initialValue: LEVELS[2].stages[s],
          options: (["manual", "ai-draft", "ai"] as StageMode[]).map((m) => ({ value: m, label: MODE_LABELS[m] })),
        }),
      );
    }
  } else {
    stages = { ...LEVELS[levelChoice].stages };
  }

  const noGoRaw = opt.yes
    ? ""
    : ok(
        await p.text({
          message: "No-go zones: paths the AI must never change without asking (comma separated, optional)",
          placeholder: "payments/, auth/, migrations/",
          defaultValue: "",
        }),
      );
  const noGo = noGoRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const packIds = opt.yes
    ? PACKS.filter((k) => k.defaultOn).map((k) => k.id)
    : ok(
        await p.multiselect({
          message: "Skill packs (space to toggle)",
          required: false,
          initialValues: PACKS.filter((k) => k.defaultOn).map((k) => k.id),
          options: PACKS.map((k) => ({ value: k.id, label: k.label, hint: k.hint })),
        }),
      );

  const items: Item[] = [];
  for (const pack of PACKS.filter((k) => packIds.includes(k.id))) {
    if (pack.pick === "all") {
      items.push(...pack.items);
      continue;
    }
    const pick = ok(
      await p.select({
        message: pack.label,
        options: [...pack.items.map((i) => ({ value: i.name, label: i.name, hint: i.note })), { value: "", label: "None" }],
      }),
    );
    const chosen = pack.items.find((i) => i.name === pick);
    if (chosen) items.push(chosen);
  }

  const mcpIds = opt.yes
    ? ["github", "context7"]
    : ok(
        await p.multiselect({
          message: "MCP servers",
          required: false,
          initialValues: ["github", "context7"],
          options: MCP_SERVERS.map((m) => ({ value: m.id, label: m.label, hint: m.hint })),
        }),
      );
  const reviewTeamOn = stages.review !== "manual" || stages.test !== "manual"; // browser for review screenshots and for the verifier
  const mcp = [...MCP_SERVERS.filter((m) => mcpIds.includes(m.id)), ...(reviewTeamOn ? [CHROME_DEVTOOLS] : [])];

  let council = { codex: false, gemini: false };
  if ((hasCodex || hasGemini) && !opt.yes) {
    const use = ok(
      await p.multiselect({
        message: "Council of models: other CLIs found. Use them? (others fall back to Claude subagents)",
        required: false,
        initialValues: [...(hasCodex ? ["codex"] : []), ...(hasGemini ? ["gemini"] : [])],
        options: [...(hasCodex ? [{ value: "codex", label: "codex" }] : []), ...(hasGemini ? [{ value: "gemini", label: "gemini" }] : [])],
      }),
    );
    council = { codex: use.includes("codex"), gemini: use.includes("gemini") };
  }

  // ---- write ---------------------------------------------------------------
  const dial: DialConfig = {
    level: levelChoice,
    stages,
    deploy: "manual",
    check,
    checks: [],
    maxRetries: 3,
    noGo,
    team,
    bestOfN: 2,
    council,
  };
  const levelName = levelChoice === "custom" ? "Custom" : `${levelChoice} · ${LEVELS[levelChoice].name}`;
  const vars: Record<string, string> = {
    PROJECT: basename(opt.dir),
    DATE: new Date().toISOString().slice(0, 10),
    LEVEL: levelName,
    CHECK: check || "(not set yet: edit `check` in .agents/dial.json)",
    NOGO: noGo.length ? noGo.map((z) => `- \`${z}\``).join("\n") : "- (none yet: add paths to `noGo` in `.agents/dial.json`)",
    STAGE_TABLE: [
      "| Stage | Mode |",
      "|---|---|",
      ...STAGES.map((s) => `| ${STAGE_LABELS[s]} | ${MODE_LABELS[stages[s]]} |`),
      "| Deploy to production | Manual, always |",
    ].join("\n"),
  };

  const out = render(join(TEMPLATE, "base"), opt.dir, vars, opt.force);
  if (team) {
    const t = render(join(TEMPLATE, "team"), opt.dir, vars, opt.force);
    out.written.push(...t.written);
    out.skipped.push(...t.skipped);
  }

  mkdirSync(join(opt.dir, ".agents"), { recursive: true });
  writeFileSync(join(opt.dir, ".agents", "dial.json"), JSON.stringify(dial, null, 2) + "\n");
  out.written.push(".agents/dial.json");

  const mergeJson = (rel: string, ours: object) => {
    const path = join(opt.dir, rel);
    const theirs = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(merge(theirs, ours), null, 2) + "\n");
    out.written.push(theirs ? `${rel} (merged)` : rel);
  };
  const plugins = items.filter((i): i is Extract<Item, { kind: "plugin" }> => i.kind === "plugin");
  mergeJson(".claude/settings.json", buildSettings(dial, plugins));
  if (mcp.length) mergeJson(".mcp.json", buildMcp(mcp));

  p.log.success(`Wrote ${out.written.length} files`);
  if (out.skipped.length) p.log.warn(`Kept ${out.skipped.length} existing files (use --force to overwrite):\n${out.skipped.join("\n")}`);

  // ---- skills (fetched from upstream, never vendored) ----------------------
  const skillItems = items.filter((i): i is Extract<Item, { kind: "skill" }> => i.kind === "skill");
  const failed: string[] = [];
  if (opt.install && skillItems.length) {
    const s = p.spinner();
    for (const item of skillItems) {
      s.start(`Fetching ${item.name}`);
      const r = spawnSync("npx", ["-y", "skills", "add", item.repo, "-s", ...item.skills, "-a", "claude-code", "-y"], {
        cwd: opt.dir,
        stdio: "ignore",
        shell: process.platform === "win32",
      });
      if (r.status === 0) s.stop(`${item.name} ✓`);
      else {
        s.stop(`${item.name} ✗`);
        failed.push(`npx skills add ${item.repo} -s ${item.skills.join(" ")} -a claude-code`);
      }
    }
  }

  // ---- what is left for the human -------------------------------------------
  const manual = items.filter((i): i is Extract<Item, { kind: "manual" }> => i.kind === "manual");
  const next = [
    "Open docs/START-HERE.md: it explains every file that was added.",
    plugins.length ? `Start Claude Code here and trust the folder: it will offer ${plugins.map((x) => x.name).join(", ")}.` : "",
    mcp.length ? "Run /mcp in Claude Code to sign in to the MCP servers." : "",
    ...manual.map((m) => `${m.name}: ${m.command}`),
    ...(!opt.install && skillItems.length ? skillItems.map((i) => `npx skills add ${i.repo} -s ${i.skills.join(" ")} -a claude-code`) : []),
    ...(failed.length ? ["These skills could not be fetched, retry by hand:", ...failed] : []),
    "Change the dial any time: edit .agents/dial.json (hooks stop the AI from editing it).",
  ].filter(Boolean);
  p.note(next.join("\n"), "Next");
  p.outro(`Dial set to ${levelName}`);
}

main().catch((err: unknown) => {
  p.log.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
