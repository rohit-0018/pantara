// @spec GUIDELINES §5 · a page that renders on the server never calls a function a "use client" file exports
// On the server such an export is a reference to browser code, not the function: calling it throws while the page renders. #80 called
// isSetUp from StandardPieces.tsx in the project map, and every owner's project page answered 500 on live (2026-12-12); #78 nearly did the
// same with watchLine. Unit tests render components directly and never see the boundary, so this reads the source instead: a file without
// "use client" may take only components (PascalCase) and types from a "use client" file.
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname, normalize } from "node:path";

const ROOT = process.cwd(); // vitest runs from the repository root
/** Constants passed straight on as props to a client component, never called or read on the server: allowed, each with where. */
const PASSED_AS_PROPS = new Set([
  "src/app/(member)/projects/[code]/page.tsx <- OPEN_WORK", // Fold's openOn
  "src/app/(member)/projects/[code]/plans/[id]/page.tsx <- OPEN_WORK", // Fold's openOn
  "src/modules/agent/ui/PlanCanvas.tsx <- PLAN_JOBS", // BoardBricks' listId
  "src/modules/studio/ui/CutShapes.tsx <- PLAN_FORM", // ReshapeButton's form
]);

function sources(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "__tests__" || e.name === "node_modules") continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) sources(p, out);
    else if (/\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts")) out.push(p);
  }
  return out;
}
const rel = (p: string) => p.slice(ROOT.length + 1).replace(/\\/g, "/");
const isClient = (s: string) => /^\s*(\/\/[^\n]*\n\s*)*["']use client["']/.test(s);
function resolve(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? join(ROOT, "src", spec.slice(2)) : spec.startsWith(".") ? normalize(join(dirname(from), spec)) : null;
  if (!base) return null;
  for (const c of [`${base}.tsx`, `${base}.ts`, join(base, "index.tsx"), join(base, "index.ts")]) if (existsSync(c)) return c;
  return null;
}

describe("the client boundary", () => {
  it("no file outside \"use client\" imports a function or value from a \"use client\" file", () => {
    const text = new Map<string, string>();
    const read = (p: string) => { if (!text.has(p)) text.set(p, readFileSync(p, "utf8")); return text.get(p)!; };
    const wrong: string[] = [];
    for (const file of sources(join(ROOT, "src"))) {
      const s = read(file);
      if (isClient(s)) continue;
      for (const m of s.matchAll(/^import\s+(type\s+)?\{([^}]*)\}\s+from\s+["']([^"']+)["']/gm)) {
        if (m[1]) continue;
        const target = resolve(file, m[3]!);
        if (!target || !isClient(read(target))) continue;
        for (const part of m[2]!.split(",")) {
          const n = part.trim();
          if (!n || n.startsWith("type ")) continue;
          const name = n.split(/\s+as\s+/)[0]!.trim();
          if (/^[A-Z][a-z]/.test(name)) continue; // a component
          const line = `${rel(file)} <- ${name}`;
          if (!PASSED_AS_PROPS.has(line)) wrong.push(`${line} (from ${rel(target)})`);
        }
      }
    }
    expect(wrong, "move the function into a file without \"use client\" and import it from there").toEqual([]);
  });
});
