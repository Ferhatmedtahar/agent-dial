#!/usr/bin/env node
// PreToolUse on Edit|Write|MultiEdit|NotebookEdit.
// Decides, per file, whether the agent may write it at the current dial setting (rules live in lib.mjs).
import { decide, pathVerdict, readDial, readInput, rel } from "./lib.mjs";

const input = readInput();
const file = rel(input.tool_input?.file_path ?? input.tool_input?.notebook_path);
if (!file) process.exit(0); // outside the project: normal permission flow

const verdict = pathVerdict(file, readDial());
if (verdict) decide(...verdict);
process.exit(0);
