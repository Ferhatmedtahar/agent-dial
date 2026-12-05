#!/usr/bin/env node
// PreToolUse on Edit|Write|MultiEdit|NotebookEdit.
// Decides, per file, whether the agent may write it at the current dial setting.
import { decide, inZone, readDial, readInput, rel } from "./lib.mjs";

const input = readInput();
const file = rel(input.tool_input?.file_path ?? input.tool_input?.notebook_path);
if (!file) process.exit(0); // outside the project: normal permission flow
const dial = readDial();

// 1. Policy files: only a human changes the rules the agent works under.
const PROTECTED = [".agents/dial.json", ".claude/settings.json", ".claude/hooks/", "REVIEW.md"];
if (PROTECTED.some((z) => inZone(file, z))) {
  decide("deny", `${file} is policy and human-edit only. Propose the change in your reply instead.`);
}

// 2. Secrets never pass through the agent.
if (/(^|\/)\.env(?!\.example$)(\.|$)/.test(file) || /\.(pem|key)$/.test(file) || inZone(file, "secrets")) {
  decide("deny", `${file} holds secrets. Never read or write it; variable names belong in .env.example.`);
}

const isDoc = file.endsWith(".md") || file.endsWith(".mdx") || inZone(file, "docs");
const isTest = /(^|\/)(__tests__|tests?|spec)\//.test(file) || /\.(test|spec)\.[a-z]+$/.test(file);

// 3. No-go zones: always a human decision, whatever the level.
const zone = (dial.noGo ?? []).find((z) => inZone(file, z));
if (zone) decide("ask", `${file} is in the no-go zone "${zone}" (.agents/dial.json). A human must approve this edit.`);

// 4. Stage modes.
if (isDoc) process.exit(0); // docs are always allowed: they are how the AI proposes things
const stage = isTest ? dial.stages.test : dial.stages.build;
if (stage === "manual") {
  decide(
    "deny",
    `The dial says ${isTest ? "test" : "build"} is manual: humans write this code. ` +
      `Write what you would change as a plan in docs/plans/ instead.`,
  );
}
if (stage === "ai-draft") decide("ask", `The dial says ${isTest ? "test" : "build"} is "AI drafts, human approves".`);
process.exit(0);
