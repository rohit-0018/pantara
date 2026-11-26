// @spec client call 2026-11-24 · S7: the templates page's goal search and each card's cost and time as a cut prints them; and the starters
// carry the standard pieces a free cut has (client call 2026-11-21: a template had 19 jobs against a free cut's 23).
import { describe, it, expect } from "vitest";
import type { Registry } from "@/core/ports/engine";
import { normaliseCut } from "@/core/engine/cut";
import { cutEstimate } from "../template-queries";
import { chainWeeks, sizedWeeks } from "../board";
import type { Typical } from "../ui/templates/shape";
import { intentRank } from "@/modules/agent/ui/TemplateCards";
import { STARTER_TEMPLATES } from "../../../../db/seed/system/cuts-starters";
import { JOB_TYPES } from "../../../../db/seed/system/fields";

const registry: Registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
const starter = (label: string) => normaliseCut(STARTER_TEMPLATES.find((t) => t.label === `starter-${label}`)!.rows, registry);

describe("a template's cost and time on the templates page", () => {
  it("adds the template's own prices, the official fee as the fee and no capital, and runs its weeks along the longest chain", () => {
    const rows = starter("cafe");
    const e = cutEstimate(rows, "GBP", () => undefined)!;
    const fee = rows.find((r) => /company set-up/i.test(r.title))!;
    const sum = rows.filter((r) => r.field !== "CP").reduce((a, r) => a + Number(r.estimate!.minor), 0);
    expect(e.cost).toMatchObject({ low: e.cost.high, basis: "estimate", currency: "GBP" });
    expect(e.cost.high).toBe(sum); // "Company set-up and ownership paperwork" is more than the filing, so it keeps its own price
    expect(Number(fee.estimate!.minor)).toBeGreaterThan(0);
    const weeks = Math.round(chainWeeks(rows.map((r) => ({ seq: r.seq, dependsOn: r.dependsOn, weeks: r.field === "CP" ? 0 : r.ai?.marketWeeks || sizedWeeks(r.phase, BigInt(r.estimate!.minor)) }))));
    expect(e.weeks).toMatchObject({ low: weeks, high: weeks, say: `${weeks} wks` });
  });

  it("fills a row the template leaves bare from its field's settled work, and says nothing for a template with no price at all", () => {
    const rows = starter("cafe").map((r) => (r.field === "DS" ? { ...r, estimate: undefined } : r));
    const t: Typical = { p25: 10_000n, p50: 20_000n, p75: 30_000n, weeks: 1, thin: false, n: 4 };
    const e = cutEstimate(rows, "GBP", (f) => (f === "DS" ? t : undefined))!;
    expect(e.cost.basis).toBe("mixed");
    expect(e.cost.n).toBe(4 * rows.filter((r) => r.field === "DS").length);
    expect(cutEstimate(rows.map((r) => ({ ...r, estimate: undefined })), "GBP", () => undefined)).toBeNull();
  });
});

describe("the templates page's goal search", () => {
  const items = [{ title: "Open a coffee shop", rest: "cafe barista espresso" }, { title: "Open a bakery", rest: "ovens bread" }, { title: "Build a mobile app", rest: "iphone android" }];
  const words = (t: (typeof items)[number]) => t;
  it("ranks by the member's own words, a title hit first, plurals and accents meeting", () => {
    expect(intentRank("I want to open a bakery in Leeds", items, words).map((t) => t.title)).toEqual(["Open a bakery"]);
    expect(intentRank("bakeries", items, words)[0]?.title).toBe("Open a bakery");
    expect(intentRank("a café with good espresso", items, words)[0]?.title).toBe("Open a coffee shop");
    expect(intentRank("an android app", items, words)[0]?.title).toBe("Build a mobile app");
  });
  it("keeps every template for a goal of common words, and none for words no template has", () => {
    expect(intentRank("start a new business", items, words)).toHaveLength(3);
    expect(intentRank("deep sea salvage", items, words)).toEqual([]);
  });
});

describe("the starters carry the standard pieces", () => {
  for (const t of STARTER_TEMPLATES) {
    it(`${t.label}: company or legal home, accounts, a face, a website or listing, and legal or licences`, () => {
      const titles = t.rows.map((r) => r.title.toLowerCase()).join("\n");
      expect(titles).toMatch(/company set-up|legal wrapper/);
      expect(titles).toMatch(/accountant, bookkeeping and tax/);
      expect(titles).toMatch(/brand look|art style|listing photos/); // a short let shows itself through its listing
      expect(titles).toMatch(/website|site|shop with checkout|app|listing/);
      expect(titles).toMatch(/privacy policy|licen[cs]e|rules/);
    });
  }
});
