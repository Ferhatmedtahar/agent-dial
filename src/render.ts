import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, chmodSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";

export interface RenderResult {
  written: string[];
  skipped: string[];
}

/** `dot-claude` in the template becomes `.claude` in the project (npm drops some dotfiles on publish). */
const targetName = (segment: string) => (segment.startsWith("dot-") ? `.${segment.slice(4)}` : segment);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

/**
 * Copy a template folder into the project. Markdown files get `{{KEY}}` replaced.
 * Existing files are never overwritten unless `force` is set.
 */
export function render(templateDir: string, projectDir: string, vars: Record<string, string>, force: boolean): RenderResult {
  const result: RenderResult = { written: [], skipped: [] };
  for (const src of walk(templateDir)) {
    const rel = relative(templateDir, src).split(sep).map(targetName).join("/");
    if (rel.endsWith(".gitkeep") && existsSync(join(projectDir, dirname(rel)))) continue;
    const dest = join(projectDir, rel);
    if (existsSync(dest) && !force) {
      result.skipped.push(rel);
      continue;
    }
    let body = readFileSync(src, "utf8");
    if (src.endsWith(".md")) {
      for (const [k, v] of Object.entries(vars)) body = body.replaceAll(`{{${k}}}`, v);
    }
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, body);
    if (src.endsWith(".mjs")) chmodSync(dest, 0o755);
    result.written.push(rel);
  }
  return result;
}
