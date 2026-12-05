#!/usr/bin/env node
// SessionStart. Tells the agent where the dial is set, so it never has to guess.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { projectDir, readDial } from "./lib.mjs";

const dial = readDial();
const pending = join(projectDir, "docs", "decisions-pending.md");
const open = existsSync(pending) ? (readFileSync(pending, "utf8").match(/\|\s*OPEN\s*\|/g) ?? []).length : 0;

const lines = [
  `agent-dial: level ${dial.level}. Stage modes: ${Object.entries(dial.stages)
    .map(([s, m]) => `${s}=${m}`)
    .join(", ")}, deploy=manual.`,
  "manual = human does it, you only read and answer; ai-draft = you do it, a human approves; ai = you do it, the check approves.",
  dial.check ? `Definition of done: \`${dial.check}\` passes.` : "No check command set yet: ask the human for one.",
  dial.noGo?.length ? `No-go zones (always ask first): ${dial.noGo.join(", ")}.` : "",
  open ? `${open} OPEN row(s) in docs/decisions-pending.md: never decide those, ask.` : "",
].filter(Boolean);

process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: lines.join("\n") } }));
