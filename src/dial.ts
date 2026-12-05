/**
 * The autonomy dial. One level sets a default mode for every stage of the
 * lifecycle; "custom" lets the user pick each stage. Deploy is always manual.
 *
 *   manual    the human does the work; the AI may read and answer questions
 *   ai-draft  the AI does the work, a human approves it before it counts
 *   ai        the AI does the work and the gates (check command, verifier) approve it
 */
export type StageMode = "manual" | "ai-draft" | "ai";
export type Stage = "plan" | "design" | "build" | "test" | "review";
export type Level = 0 | 1 | 2 | 3;

export const STAGES: readonly Stage[] = ["plan", "design", "build", "test", "review"];

export const STAGE_LABELS: Record<Stage, string> = {
  plan: "Plan (intent.md)",
  design: "Design (spec.md, ADRs)",
  build: "Build (code)",
  test: "Test (writing and running tests)",
  review: "Review (findings before merge)",
};

export const LEVELS: Record<Level, { name: string; hint: string; stages: Record<Stage, StageMode> }> = {
  0: {
    name: "Docs only",
    hint: "AI writes docs, ADRs and diagrams; you write the code",
    stages: { plan: "ai-draft", design: "ai-draft", build: "manual", test: "manual", review: "ai-draft" },
  },
  1: {
    name: "Pair",
    hint: "AI builds, you approve every edit",
    stages: { plan: "ai-draft", design: "ai-draft", build: "ai-draft", test: "ai", review: "ai-draft" },
  },
  2: {
    name: "Delegate",
    hint: "you approve intent, spec, plan and merge; AI builds and verifies",
    stages: { plan: "ai-draft", design: "ai-draft", build: "ai", test: "ai", review: "ai-draft" },
  },
  3: {
    name: "Autonomous",
    hint: "lanes, best-of-N, review team; you approve merges",
    stages: { plan: "ai", design: "ai", build: "ai", test: "ai", review: "ai-draft" },
  },
};

export const MODE_LABELS: Record<StageMode, string> = {
  manual: "Manual: you do it, AI only reads and answers",
  "ai-draft": "AI drafts, you approve",
  ai: "AI does it, the gates approve",
};

/** Written to .agents/dial.json. Hooks read it on every call, so editing it changes behavior at once. */
export interface DialConfig {
  $schema?: string;
  level: Level | "custom";
  stages: Record<Stage, StageMode>;
  deploy: "manual";
  check: string;
  /** Optional named checks that run in parallel and must all pass, e.g. unit tests and a browser test. */
  checks: { name: string; cmd: string }[];
  /** Failed "done" attempts before the agent stops and a human is told. */
  maxRetries: number;
  noGo: string[];
  team: boolean;
  bestOfN: number;
  council: { codex: boolean; gemini: boolean };
}
