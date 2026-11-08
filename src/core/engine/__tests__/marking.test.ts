// AI-able and capital rows in a cut (client call 2026-11-07, P12/P13). Pure: no database, no network.
import { describe, it, expect } from "vitest";
import { normaliseCut, aiKindOf, aiCriteria, FORMAT_RULES, raiseIn, amountIn, aiAllowed, aiMode } from "../cut";
import { covers, cutFromTemplates } from "../rules";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import type { CutTemplate } from "../../ports/engine";
import { parseDecomposition, cutMessage, said } from "../claude";
import { JOB_TYPES } from "../../../../db/seed/system/fields";
import type { Registry } from "../../ports/engine";

const registry: Registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: true }));
const gap = (seq: number, field: string, title: string, o: Record<string, unknown> = {}) => ({ seq, typeCode: "", gap: true, field, title, dependsOn: [], ...o });

describe("AI marking", () => {
  it("keeps the model's marking, and a model's empty mark is not overridden by keywords", () => {
    const rows = normaliseCut([
      gap(1, "DS", "Brand identity for the cafe", { aiKind: "brand identity", aiWhat: "Brand guide with palette", aiHours: 2, marketWeeks: 3 }),
      gap(2, "DS", "Logo for the menu boards", { aiKind: "" }),
    ], registry);
    expect(rows[0]!.ai).toEqual({ kind: "brand identity", what: "Brand guide with palette", aiHours: 2, marketWeeks: 3 });
    expect(rows[1]!.ai).toBeUndefined();
  });

  it("marks rows no model marked from their title, deterministically, and never capital, legal or licensed work", () => {
    expect(aiKindOf("Logo and brand guide", "DS")).toBe("logo concept");
    expect(aiKindOf("Supplier research for coffee beans", "GN")).toBe("supplier research");
    expect(aiKindOf("Tokenomics and supply schedule", "TK")).toBe("tokenomics");
    expect(aiKindOf("Shop fit-out", "CT")).toBeNull();
    expect(aiKindOf("Research the lease", "LE")).toBeNull();
    const rows = normaliseCut([gap(1, "GR", "Marketing plan for the opening"), gap(2, "CP", "Research report for investors", { aiKind: "research report" })], registry);
    expect(rows[0]!.ai).toMatchObject({ kind: "marketing plan", aiHours: null, marketWeeks: null });
    expect(rows[1]!.ai).toBeUndefined();
  });

  it("drops a kind outside the list and caps the numbers", () => {
    const [r] = normaliseCut([gap(1, "DS", "Brand identity", { aiKind: "photoshoot", aiHours: 9000 })], registry);
    expect(r!.ai).toBeUndefined();
    const [s] = normaliseCut([gap(1, "DS", "Brand identity", { aiKind: "brand identity", aiHours: 9000, marketWeeks: -1 })], registry);
    expect(s!.ai).toMatchObject({ aiHours: 200, marketWeeks: null });
  });
});

describe("capital rows", () => {
  it("an equity row is equity, any other CP row is a raise unless the model said", () => {
    const rows = normaliseCut([
      { seq: 1, typeCode: "CAP.EQUITY", title: "Equity sold for cash", dependsOn: [] },
      { seq: 2, typeCode: "CAP.SAFE", title: "A loan for the fit-out", dependsOn: [] },
      gap(3, "CP", "Raise from friends and family", { capital: "equity" }),
      gap(4, "GN", "Coffee machine", { capital: "equity" }),
    ], registry);
    expect(rows.map((r) => r.capital)).toEqual(["equity", "raise", "equity", undefined]);
  });

  it("parses a model cut for a cafe that raises money for equity into an equity brick", () => {
    const out = parseDecomposition({ trade: "cafe", title: "A cafe in Central London", refusal: "", why: "", assumed: "", rows: [
      { seq: 1, typeCode: "CAP.EQUITY", title: "Equity raise for the cafe", phase: "ground", scope: "Sell equity for cash.", criteria: ["Signed term sheet"], dependsOn: [], gap: false, field: "", aiKind: "", aiWhat: "", aiHours: 0, marketWeeks: 0, capital: "equity" },
      { seq: 2, typeCode: "", title: "Cafe brand identity", phase: "build", scope: "Name, logo, palette.", criteria: ["Brand guide"], dependsOn: [1], gap: true, field: "DS", aiKind: "brand identity", aiWhat: "Brand guide", aiHours: 1, marketWeeks: 2, capital: "" },
    ] }, registry);
    expect(out!.rows[0]).toMatchObject({ field: "CP", capital: "equity" });
    expect(out!.rows[0]!.ai).toBeUndefined();
    expect(out!.rows[1]).toMatchObject({ ai: { kind: "brand identity", aiHours: 1, marketWeeks: 2 } });
  });
});

describe("estimates and AI checks", () => {
  it("keeps a model's estimate as minor units with its url, or labels it an estimate", () => {
    const rows = normaliseCut([gap(1, "GN", "Coffee bean supply", { estimate: 1200.5, estimateSource: "https://example.com/beans" }), gap(2, "GN", "Shop sign", { estimate: 300, estimateSource: "javascript:x" }), gap(3, "GN", "Menu", { estimate: 0 })], registry);
    expect(rows.map((r) => r.estimate)).toEqual([{ minor: "120050", source: "https://example.com/beans" }, { minor: "30000", source: null }, undefined]);
  });

  it("an AI row checks only what Pantara AI hands over, and the rules say not to pad", () => {
    const out = parseDecomposition({ trade: "", title: "", refusal: "", why: "", assumed: "", rows: [gap(1, "DS", "Logo for the coffee brand", { aiKind: "logo concept", criteria: ["Print-ready CMYK files at 300dpi"], phase: "build", scope: "" })] }, registry);
    expect(out!.rows[0]!.criteria).toEqual(aiCriteria("logo concept"));
    expect(aiCriteria("logo concept").join(" ")).toMatch(/SVG.*black-and-white.*hex.*PNG/s);
    expect(FORMAT_RULES).toMatch(/never pad a plan/);
  });
});

describe("why and assumed", () => {
  it("keep whole sentences and drop any that names a money figure", () => {
    expect(said("Nine jobs, each its own trade. The total comes to about £49,800. I assumed a small unit")).toBe("Nine jobs, each its own trade. I assumed a small unit");
    expect(said("A budget of 40k is tight. Lease first.")).toBe("Lease first.");
    const long = `${"A sentence that runs on for a while. ".repeat(20)}`;
    expect(said(long)!.endsWith(".")).toBe(true);
    expect(said(long)!.length).toBeLessThanOrEqual(400);
    expect(said("")).toBeUndefined();
  });
});

describe("a long answer", () => {
  it("has its words cut to the limits instead of failing the whole cut", () => {
    const out = parseDecomposition({ trade: "x".repeat(90), title: "t", refusal: "", why: "w".repeat(900), assumed: "", rows: [{ seq: 1, typeCode: "CAP.EQUITY", title: "Equity raise for the cafe", dependsOn: [] }] }, registry);
    expect(out).not.toBeNull();
    expect(out!.why).toHaveLength(400);
    expect(out!.trade).toHaveLength(60);
    expect(out!.rows).toHaveLength(1);
  });
});

describe("searched facts", () => {
  it("go to the cut model as data with their sources, and nothing is added without them", () => {
    expect(cutMessage({ objective: "A cafe in Central London" })).toBe("A cafe in Central London");
    expect(cutMessage({ objective: "A cafe", facts: "Rent about £80 per sq ft https://example.com/rents" })).toMatch(/<facts>Rent about £80 per sq ft https:\/\/example.com\/rents<\/facts>/);
  });
});

describe("raise targets and whole objectives (QA 2026-11-08)", () => {
  const CAFE = "I want to open a cafe in Central London with a full hot-food kitchen, seating for 40 and an equity raise from investors";
  const templates: CutTemplate[] = CUT_TEMPLATES.map((c) => ({ ...c, source: "platform" }));

  it("reads the raise, not the budget, from an objective, and any amount from a capital row's title", () => {
    expect(raiseIn("Open a cafe, budget under £150,000, raise up to £50,000 from investors")).toBe("5000000");
    expect(raiseIn("budget £150k. We want £50k from investors")).toBe("5000000");
    expect(raiseIn(CAFE)).toBeNull();
    expect(amountIn("Up to £50,000 raised from equity sales")).toBe("5000000");
    expect(normaliseCut([gap(1, "CP", "Up to £50,000 raised from equity sales")], registry)[0]!.raise).toBe("5000000");
  });

  it("a raise template never takes the whole of a cafe that also raises, but still fits a plain raise", () => {
    expect(covers(CAFE, templates.find((t) => t.label === "raise")!)).toBeLessThan(0.5);
    expect(cutFromTemplates({ objective: CAFE, registry, templates }, "strong")).toBeNull();
    expect(cutFromTemplates({ objective: "We are raising a seed round on a SAFE and need the investor diligence done", registry, templates }, "strong")).toMatchObject({ label: "raise" });
  });
});

describe("AI kinds fit the field and the title (QA 2026-11-08)", () => {
  it("a shop website is a market build Pantara AI can only preview, whatever the model marked; real builds never", () => {
    expect(aiMode("FE", "Brand website with a shop page")).toBe("preview");
    expect(aiKindOf("Brand website with a shop page", "FE")).toBe("website preview");
    expect(aiAllowed("FE", "Brand website with a shop page")).toBe(false);
    expect(aiAllowed("FE", "Logo")).toBe(false);
    const [r] = normaliseCut([{ ...gap(1, "FE", "Brand website with a shop page", { aiKind: "brand identity", criteria: ["Live pages", "A working cart"] }), phase: "build", scope: "" }], registry);
    expect(r!.ai).toMatchObject({ kind: "website preview" });
    const parsed = parseDecomposition({ trade: "", title: "", refusal: "", why: "", assumed: "", rows: [{ ...gap(1, "FE", "Brand website with a shop page", { aiKind: "website preview", criteria: ["Live pages", "A working cart"] }), phase: "build", scope: "" }] }, registry);
    expect(parsed!.rows[0]!.criteria).toEqual(["Live pages", "A working cart"]); // the market builds it: the website's own checks stay
    for (const [f, t] of [["IN", "Server and hosting set-up"], ["CT", "Kitchen fit-out"], ["PR", "Smart contracts for the token"], ["FE", "Back end for the shop"]]) expect(aiMode(f!, t!)).toBeNull();
  });

  it("matches phrases, not a lone word", () => {
    expect(aiKindOf("Brand launch event", "GR")).toBeNull();
    expect(aiKindOf("Brand identity and colours", "DS")).toBe("brand identity");
    expect(aiKindOf("Market research on Central London cafes", "RS")).toBe("research report");
  });
});

describe("only work, once (QA 2026-11-08)", () => {
  it("drops reserve and contingency rows, never a capital raise, and keeps waits pointing at real rows", () => {
    const rows = normaliseCut([
      gap(1, "CT", "Kitchen fit-out"),
      gap(2, "GN", "Working capital and contingency reserve", { dependsOn: [1] }),
      gap(3, "GN", "Opening day plan", { dependsOn: [2] }),
      gap(4, "CP", "Raise working capital from investors"),
    ], registry);
    expect(rows.map((r) => r.title)).toEqual(["Kitchen fit-out", "Opening day plan", "Raise working capital from investors"]);
    expect(rows[1]!.dependsOn).toEqual([]);
  });

  it("a palette row goes when a brand identity or logo row is there, and stays when none is", () => {
    expect(normaliseCut([gap(1, "DS", "Brand identity for the cafe", { aiKind: "brand identity" }), gap(2, "DS", "Colour palette and fonts")], registry).map((r) => r.title)).toEqual(["Brand identity for the cafe"]);
    expect(normaliseCut([gap(1, "DS", "Logo for the coffee brand"), gap(2, "DS", "Typography")], registry)).toHaveLength(1);
    expect(normaliseCut([gap(1, "DS", "Colour palette and fonts")], registry)).toHaveLength(1);
    expect(FORMAT_RULES).toMatch(/never stretched or padded/);
  });
});
