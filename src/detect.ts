import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface Detected {
  stack: string;
  check: string;
}

/** Guess the project's "is it done?" command from the files in the folder. The user can edit it. */
export function detect(dir: string): Detected {
  const has = (f: string) => existsSync(join(dir, f));
  const read = (f: string) => readFileSync(join(dir, f), "utf8");

  if (has("justfile") && /^check\s*:/m.test(read("justfile"))) return { stack: "just", check: "just check" };
  if (has("Makefile") && /^check\s*:/m.test(read("Makefile"))) return { stack: "make", check: "make check" };

  if (has("package.json")) {
    const pm = has("pnpm-lock.yaml") ? "pnpm" : has("yarn.lock") ? "yarn" : has("bun.lock") || has("bun.lockb") ? "bun" : "npm";
    let scripts: Record<string, string> = {};
    try {
      scripts = (JSON.parse(read("package.json")) as { scripts?: Record<string, string> }).scripts ?? {};
    } catch {
      // unreadable package.json: fall through with no scripts
    }
    const run = (s: string) => (pm === "npm" && s !== "test" ? `npm run ${s}` : `${pm} ${s}`);
    const steps = ["lint", "typecheck", "type-check", "test"].filter((s) => s in scripts);
    const check = steps.length > 0 ? steps.map(run).join(" && ") : run("test");
    return { stack: "node", check };
  }
  if (has("pyproject.toml")) return { stack: "python", check: "ruff check . && pytest" };
  if (has("Cargo.toml")) return { stack: "rust", check: "cargo clippy --all-targets -- -D warnings && cargo test" };
  if (has("go.mod")) return { stack: "go", check: "go vet ./... && go test ./..." };
  return { stack: "unknown", check: "" };
}
