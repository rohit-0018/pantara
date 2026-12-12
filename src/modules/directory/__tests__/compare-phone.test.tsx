// @spec §Directory · compare up to four · a phone reads each line with its companies one under another (tester 2026-12-12: four columns went sideways)
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CompareTable } from "../ui/CompareTable";
import type { Compared } from "../compare";

const co = (handle: string, name: string, score: number): Compared => ({ handle, name, score, deliveries: score, trade: null, location: "London", size: null, fields: [], available: true, hidden: [] });
const four = [co("a", "Alder Works", 70), co("b", "Birch Labs", 60), co("c", "Cedar Ops", 50), co("d", "Dune Legal", 40)];

describe("CompareTable on a phone", () => {
  it("stacks every company under each line, and keeps the wide table for md and up only", () => {
    const html = renderToStaticMarkup(<CompareTable all={four} on={four.map((c) => c.handle)} fieldName={(id) => id} />);
    const phone = html.slice(html.indexOf('aria-label="The companies one under another"'), html.indexOf('aria-label="The companies side by side"'));
    expect(phone).toContain("md:hidden");
    for (const c of four) expect(phone).toContain(`<dt class="font-semibold truncate">${c.name}</dt>`);
    expect(phone).toContain("70 of 100");
    expect(phone).toContain("(highest)");
    expect(html).toMatch(/aria-label="The companies side by side"[^>]*class="max-md:hidden/);
  });
});
