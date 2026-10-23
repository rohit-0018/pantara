import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { HISTORY } from "../history-words";
import { possessive } from "@/ui/labels";

/** Every source file under src, tests left out. */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? (n === "__tests__" ? [] : files(p)) : /\.tsx?$/.test(n) ? [p] : []; });
}

describe("a job's History names every event in words (walkthrough 2026-10-23: project.step_blocked showed raw)", () => {
  it("every event written with a job as its subject has a line of words", () => {
    const names = new Set<string>();
    for (const f of files(join(process.cwd(), "src"))) {
      const s = readFileSync(f, "utf8");
      // emit / emitEvent calls and direct inserts into events, wherever the subject is a job
      for (const m of s.matchAll(/name:\s*"([a-z_.]+)"([^;]{0,400}?)\}\)/gs)) if (/subject_?[tT]ype:\s*"job"/.test(m[2]!)) names.add(m[1]!);
      for (const m of s.matchAll(/name:\s*input\.on \? "([a-z_.]+)" : "([a-z_.]+)",\s*subjectType:\s*"job"/g)) { names.add(m[1]!); names.add(m[2]!); }
    }
    expect(names.size).toBeGreaterThan(20); // the scan found the emits, so an empty list cannot pass
    expect([...names].filter((n) => !HISTORY[n]).sort()).toEqual([]);
  });
});

describe("a name's possessive (walkthrough 2026-10-23 $7)", () => {
  it("a name ending in s takes the apostrophe alone", () => {
    expect(possessive("Kestrel Audits")).toBe("Kestrel Audits'");
    expect(possessive("Halide")).toBe("Halide's");
  });
});
