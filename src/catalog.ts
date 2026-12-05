/**
 * Everything the CLI can install. Nothing here is vendored: skills are fetched
 * from their upstream repo by `npx skills add`, plugins are declared in
 * .claude/settings.json (Claude Code offers to install them when the folder is
 * trusted), and frameworks with their own installer are printed, not run.
 */
export type Item =
  | { kind: "skill"; name: string; repo: string; skills: string[]; note: string }
  | { kind: "plugin"; name: string; repo: string; plugin: string; marketplace: string; note: string }
  | { kind: "manual"; name: string; repo: string; command: string; note: string };

export interface Pack {
  id: string;
  label: string;
  hint: string;
  /** "one" = the user picks a single item (frameworks that fight each other). */
  pick: "all" | "one";
  defaultOn: boolean;
  items: Item[];
}

const OFFICIAL = "claude-plugins-official";

export const PACKS: Pack[] = [
  {
    id: "core",
    label: "Core programming",
    hint: "superpowers, Matt Pocock, Karpathy, agent-skills, ECC, ponytail",
    pick: "all",
    defaultOn: true,
    items: [
      { kind: "plugin", name: "superpowers", repo: "anthropics/claude-plugins-official", plugin: "superpowers", marketplace: OFFICIAL, note: "brainstorm → spec → plan → TDD → verify" },
      { kind: "skill", name: "Matt Pocock skills", repo: "mattpocock/skills", skills: ["grill-me", "to-spec", "diagnosing-bugs", "improve-codebase-architecture", "handoff"], note: "questioning, specs, debugging, handoffs" },
      { kind: "skill", name: "Karpathy guidelines", repo: "multica-ai/andrej-karpathy-skills", skills: ["karpathy-guidelines"], note: "small, readable, verifiable changes" },
      { kind: "skill", name: "agent-skills", repo: "addyosmani/agent-skills", skills: ["code-simplification", "security-and-hardening", "performance-optimization", "documentation-and-adrs", "api-and-interface-design"], note: "engineering checklists" },
      { kind: "skill", name: "ECC (Everything Claude Code)", repo: "affaan-m/everything-claude-code", skills: ["backend-patterns"], note: "backend patterns" },
      { kind: "plugin", name: "ponytail", repo: "DietrichGebert/ponytail", plugin: "ponytail", marketplace: "ponytail", note: "workflow plugin" },
    ],
  },
  {
    id: "understanding",
    label: "Understanding",
    hint: "graphify, Agent Reach, Understand-Anything, last30days",
    pick: "all",
    defaultOn: true,
    items: [
      { kind: "skill", name: "graphify", repo: "Graphify-Labs/graphify", skills: ["graphify"], note: "knowledge graph of the codebase" },
      { kind: "plugin", name: "Understand-Anything", repo: "Egonex-AI/Understand-Anything", plugin: "understand-anything", marketplace: "understand-anything", note: "architecture graphs and tours" },
      { kind: "skill", name: "Agent Reach", repo: "Panniantong/Agent-Reach", skills: ["agent-reach"], note: "lets the agent read the web and social sites" },
      { kind: "skill", name: "last30days", repo: "mvanhorn/last30days-skill", skills: ["last30days"], note: "what changed in a topic recently" },
    ],
  },
  {
    id: "workflow",
    label: "Big-project workflow (pick one, they conflict)",
    hint: "gstack, GSD or BMAD",
    pick: "one",
    defaultOn: false,
    items: [
      { kind: "manual", name: "gstack", repo: "garrytan/gstack", command: "git clone --depth 1 https://github.com/garrytan/gstack ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup", note: "role-based slash commands, needs Bun" },
      { kind: "manual", name: "GSD (Get Shit Done)", repo: "gsd-build/get-shit-done", command: "npx get-shit-done-cc@latest", note: "spec-driven phases" },
      { kind: "manual", name: "BMAD Method", repo: "bmad-code-org/BMAD-METHOD", command: "npx bmad-method install", note: "agile agent personas" },
    ],
  },
  {
    id: "memory",
    label: "Memory",
    hint: "claude-mem: remembers past sessions",
    pick: "all",
    defaultOn: true,
    items: [
      { kind: "plugin", name: "claude-mem", repo: "thedotmack/claude-mem", plugin: "claude-mem", marketplace: "thedotmack", note: "memory across sessions" },
    ],
  },
  {
    id: "context",
    label: "Save tokens",
    hint: "caveman, headroom",
    pick: "all",
    defaultOn: false,
    items: [
      { kind: "plugin", name: "caveman", repo: "JuliusBrussee/caveman", plugin: "caveman", marketplace: "caveman", note: "shorter replies, fewer tokens" },
      { kind: "manual", name: "headroom", repo: "headroomlabs-ai/headroom", command: 'pip install "headroom-ai[all]" && headroom wrap claude', note: "compresses context through a local proxy" },
    ],
  },
  {
    id: "design",
    label: "Design and UI",
    hint: "taste, ui-ux-pro-max, impeccable, hallmark, archify, logo, brand, unslop",
    pick: "all",
    defaultOn: false,
    items: [
      { kind: "skill", name: "taste", repo: "Leonxlnx/taste-skill", skills: ["design-taste-frontend"], note: "frontend design taste" },
      { kind: "skill", name: "UI UX Pro Max", repo: "nextlevelbuilder/ui-ux-pro-max-skill", skills: ["ui-ux-pro-max"], note: "styles, palettes, UX rules" },
      { kind: "skill", name: "impeccable", repo: "pbakaus/impeccable", skills: ["impeccable"], note: "design polish and critique" },
      { kind: "skill", name: "hallmark", repo: "Nutlope/hallmark", skills: ["hallmark"], note: "distinctive UI" },
      { kind: "skill", name: "archify", repo: "tt-a1i/archify", skills: ["archify"], note: "architecture diagrams" },
      { kind: "skill", name: "logo design", repo: "kaankiziltug/logo-design-skill", skills: ["logo-design"], note: "logo design" },
      { kind: "skill", name: "brand identity", repo: "fatihaydost/brand-identity-skill", skills: ["brand-identity"], note: "logo, type and palette as one set (needs Python + uv)" },
      { kind: "skill", name: "unslop", repo: "heydamir/unslop", skills: ["unslop"], note: "removes AI-sounding prose" },
    ],
  },
];

export interface McpServer {
  id: string;
  label: string;
  hint: string;
  config: Record<string, unknown>;
}

export const MCP_SERVERS: McpServer[] = [
  { id: "context7", label: "Context7", hint: "current library docs, so the AI stops guessing APIs", config: { type: "http", url: "https://mcp.context7.com/mcp" } },
  { id: "github", label: "GitHub", hint: "issues, PRs, reviews", config: { type: "http", url: "https://api.githubcopilot.com/mcp/" } },
  { id: "supabase", label: "Supabase", hint: "read-only by default", config: { type: "http", url: "https://mcp.supabase.com/mcp?read_only=true" } },
  { id: "figma", label: "Figma", hint: "design context for UI work", config: { type: "http", url: "https://mcp.figma.com/mcp" } },
];

/** Added automatically: the UI reviewer in /review-team takes screenshots with it. */
export const CHROME_DEVTOOLS: McpServer = {
  id: "chrome-devtools",
  label: "Chrome DevTools",
  hint: "screenshots for the UI reviewer",
  config: { command: "npx", args: ["-y", "chrome-devtools-mcp@latest"] },
};
