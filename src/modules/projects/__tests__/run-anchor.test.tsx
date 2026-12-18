// @spec QA 18 Dec E-ID1 · one #run on the plan page: Run project's own section carries it, so every "#run" link lands once
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

describe("the #run anchor", () => {
  it("is set by Run project's section only, never again by the page around it", () => {
    const run = readFileSync(path.resolve(__dirname, "../ui/RunProject.tsx"), "utf8");
    expect(run.match(/id="run"/g)).toHaveLength(1);
    expect(run).toMatch(/<section id="run"[^>]*className="[^"]*\bscroll-mt-4\b/);
    const page = readFileSync(path.resolve(__dirname, "../../../app/(member)/projects/[code]/plans/[id]/page.tsx"), "utf8");
    expect(page).not.toContain('id="run"');
  });
});
