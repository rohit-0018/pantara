// @spec QA 18 Dec G2 · a head menu's panel hangs from its row on a phone, so a wrapped button never pushes it off screen
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const page = (f: string) => readFileSync(path.resolve(__dirname, "../../app", f), "utf8");

describe("head panels on a phone", () => {
  it("anchor to the row below sm and to their button from sm up, on the record and the shared page", () => {
    for (const f of ["(public)/record/[handle]/page.tsx", "(member)/with/[handle]/page.tsx"]) {
      const s = page(f);
      expect(s, f).not.toContain('<details data-menu className="group relative">');
      expect(s.match(/<details data-menu className="group sm:relative">/g)?.length ?? 0, f).toBeGreaterThan(0);
    }
    expect(page("(public)/record/[handle]/page.tsx")).toContain('<MenuRow className="relative flex');
    expect(page("(member)/with/[handle]/page.tsx")).toContain('<div className="relative flex gap-2 flex-wrap items-start">');
    const card = readFileSync(path.resolve(__dirname, "../../modules/directory/ui/CompanyCard.tsx"), "utf8"); // the directory card's More (QA 18 Dec G2)
    expect(card).toContain('<details data-menu className="group sm:relative">');
    expect(card).toContain('<div className="relative z-[1] pt-3 border-t border-line flex gap-2 flex-wrap items-start">');
  });
});
