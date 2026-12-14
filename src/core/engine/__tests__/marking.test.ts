// AI-able and capital rows in a cut (client call 2026-11-07, P12/P13). Pure: no database, no network.
import { describe, it, expect } from "vitest";
import { normaliseCut, aiKindOf, aiCriteria, FORMAT_RULES, aiAllowed, aiMode, fixedFees, withoutBusinessShop, sellsOnline, isCodeRow, rowFacts } from "../cut";
import { pieceOf } from "@/modules/studio/acts/piece";
import { covers, cutFromTemplates } from "../rules";
import { scopeByRules, workSystem, splitCode } from "../work";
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
    expect(s!.ai).toMatchObject({ aiHours: 2, marketWeeks: null }); // near-instant (client call 2026-11-21, 01:16:30)
  });
});

// client chat 2026-12-07: eligibility from the type code and scope, not only the short title; infrastructure, audits and a launch never
describe("the full working title decides; the short one shows (call 2026-12-07, Jamie 05:22)", () => {
  it("the cut keeps a working title that differs from the short one, and the rules read it", () => {
    const rows = normaliseCut([
      gap(1, "PR", "The coin", { workTitle: "Coin smart contract with minting, burning, pause and freeze, with tests" }),
      gap(2, "FE", "Brand website", { workTitle: "Brand website with an online shop, cart and checkout" }),
      gap(3, "DS", "Logo", { workTitle: "logo" }),
    ], registry);
    expect(rows.map((r) => r.title)).toEqual(["The coin", "Brand website", "Logo"]);
    expect(rows[0]).toMatchObject({ workTitle: "Coin smart contract with minting, burning, pause and freeze, with tests", ai: { kind: "code" } });
    expect(rows[1]!.ai?.kind).toBe("website preview"); // the short title alone would make the whole site; the working one sells online
    expect(rows[2]!.workTitle).toBeUndefined(); // the same words are not kept twice
    expect(aiMode("FE", "Brand website")).toBe("full");
    expect(aiMode("FE", "Brand website", rowFacts({ workTitle: "Brand website with an online shop, cart and checkout" }))).toBe("preview");
    expect(aiMode("FE", "Brand website", rowFacts({ workTitle: "  " }))).toBe("full"); // an empty working title falls back to the short one
    expect(FORMAT_RULES).toContain("workTitle");
  });
});

describe("code by type code and scope", () => {
  it("a short title is code by its type code; the title still rules out an audit or a deployment; infrastructure never", () => {
    expect(isCodeRow("PR", "The coin")).toBe(false);
    expect(isCodeRow("PR", "The coin", { typeCode: "PROTO.SOL.CORE" })).toBe(true);
    expect(aiMode("PR", "Price feed keeper", { typeCode: "PROTO.KEEPER" })).toBe("full");
    expect(isCodeRow("PR", "Deploy the coin", { typeCode: "PROTO.SOL.CORE" })).toBe(false);
    expect(isCodeRow("PR", "Coin spec", { typeCode: "PROTO.SOL.CORE" })).toBe(false);
    expect(isCodeRow("IN", "Node back end", { typeCode: "INFRA.NODE" })).toBe(false);
    expect(aiMode("TK", "Token launch", { typeCode: "TOKEN.LAUNCH" })).not.toBe("full");
    // the type decides even when the short title reads like desk work or a design (2026-12-09)
    expect(aiMode("TK", "Distribution plan", { typeCode: "TOKEN.LAUNCH" })).toBeNull();
    expect(aiMode("GR", "Creator videos script", { typeCode: "GRO.UGC" })).toBeNull();
    expect(aiMode("TK", "Distribution plan")).toBe("full");
    // Other work: hiring, a till and payroll need a person, not Pantara AI (starter template count, 2026-12-09)
    for (const t of ["Baristas hired and trained", "Till and card payments set up", "Payroll set-up", "Point-of-sale system set up"]) expect(aiMode("GN", t), t).toBeNull();
    expect(aiMode("FE", "Website with card payments")).toBe("preview"); // a site that takes payments is still a developer's build with a preview
    expect(aiMode("GN", "Staff training guide")).toBe("full"); // a written guide stays desk work
    expect(aiMode("FE", "Payroll software website")).toBe("full"); // a site for a payroll product is a website, not payroll work
    // the hands words are Other work only: a front end for a till or a payroll product keeps its Pantara AI help (review of #61)
    expect(aiMode("FE", "Payroll website")).toBe("full");
    expect(aiMode("FE", "Point-of-sale web app")).toBe("preview");
    expect(aiMode("GR", "Terms and conditions for creators", { typeCode: "GRO.UGC" })).toBeNull(); // the type comes before a policy draft
    // a stored "code" marking counts only while the scope names code; a legal contract in the scope is not code
    expect(rowFacts({ typeCode: null, ai: { kind: "code" }, scope: "Agree the contract with the agency, then build" }).code).toBe(false);
    expect(rowFacts({ typeCode: null, ai: { kind: "code" }, scope: "Back end API for orders" }).code).toBe(true);
    expect(aiMode("FE", "Brand video", rowFacts({ ai: { kind: "code" }, scope: "A 30-second brand film" }))).toBeNull();
  });

  it("the cut keeps the model's own code marking when the scope names code, and drops it when nothing says code", () => {
    const rows = normaliseCut([
      { seq: 1, typeCode: "PROTO.SOL.CORE", field: "PR", title: "The coin", dependsOn: [], aiKind: "code" },
      gap(2, "PR", "Holder rewards", { aiKind: "code", scope: "The staking contract and its tests; deployment is out." }),
      gap(3, "PR", "Holder payouts", { aiKind: "code", scope: "How rewards are shared out." }),
      gap(4, "PR", "Holder bonuses", { aiKind: "code", scope: "The contract, then deploy and audit it." }),
    ], registry);
    expect(rows.map((r) => r.ai?.kind ?? null)).toEqual(["code", "code", null, "code"]);
    expect(aiKindOf("The coin", "PR", { typeCode: "PROTO.SOL.CORE" })).toBe("code");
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
    expect(FORMAT_RULES).toMatch(/Add nothing the member did not ask for and the goal does not need/);
  });
});

describe("why and assumed", () => {
  it("keep whole sentences, never one that argues the count or states the plan's total, and keep the member's own figures (QA 2026-11-14)", () => {
    expect(said("Nine jobs, each its own trade. The total comes to about £49,800. I assumed a small unit")).toBe("I assumed a small unit");
    expect(said("One fewer would merge the fit-out and the kitchen. You said a budget of £50,000, so the fit-out is basic.")).toBe("You said a budget of £50,000, so the fit-out is basic.");
    expect(said("A licence is needed (www.gov.uk). Lease first.")).toBe("A licence is needed (www.gov.uk). Lease first.");
    expect(said("A more detailed scope comes with the audit. One more round of review is included.")).toBe("A more detailed scope comes with the audit. One more round of review is included.");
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

  it("never takes a raise from the model: not its field, title or scope", () => {
    expect(normaliseCut([gap(1, "CP", "Up to £100,000 raised from equity sales", { raise: 100000, scope: "Raise up to £100,000." })], registry)[0]).not.toHaveProperty("raise");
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
    for (const [f, t] of [["IN", "Server and hosting set-up"], ["CT", "Kitchen fit-out"]]) expect(aiMode(f!, t!)).toBeNull();
  });

  it("matches phrases, not a lone word", () => {
    expect(aiKindOf("Brand launch event", "GR")).toBeNull();
    expect(aiKindOf("Brand identity and colours", "DS")).toBe("brand identity");
    expect(aiKindOf("Market research on Central London cafes", "RS")).toBe("research report");
  });
});

describe("Pantara AI takes most desk work (client call 2026-11-07, 16:00)", () => {
  it("makes research, strategy, plans, models, content, specs and prototypes in any field but the market's own", () => {
    for (const [f, t, kind] of [["GN", "Business plan", "business plan"], ["RS", "Financial model", "financial model"], ["GR", "Social media content", "social content"], ["GR", "Brand positioning strategy", "strategy"],
      ["PR", "Smart contract architecture spec", "technical spec"], ["IN", "Hosting plan", "document"], ["FE", "App prototype", "web prototype"], ["DS", "Packaging design concept", "design concept"], ["GN", "Opening day plan", "document"]]) {
      expect(aiMode(f!, t!), t).toBe("full");
      expect(aiKindOf(t!, f!), t).toBe(kind);
    }
  });

  it("posts for a launch are posts, not a launch event: Pantara AI writes them (live 2026-12-12)", () => {
    for (const [f, t] of [["DS", "Launch-week social posts: LinkedIn, X and Instagram"], ["GR", "Launch announcement emails"], ["GR", "Instagram posts for the opening week"], ["GR", "Event newsletter"]]) {
      expect(aiMode(f!, t!), t).toBe("full");
    }
    expect(aiKindOf("Launch-week social posts: LinkedIn, X and Instagram", "DS")).toBe("social content");
    for (const [f, t] of [["GR", "Brand launch event"], ["GR", "Printed launch posts and flyers distributed in town"], ["GR", "Filming the launch social posts"]]) expect(aiMode(f!, t!), t).not.toBe("full");
  });

  it("a written piece or a brand job stays Pantara AI's even when its title names a launch or a shop", () => {
    for (const [f, t, kind] of [["GR", "Short launch note", "document"], ["GR", "Product pages and shop wording", "copy"], ["DS", "Shop name, logo and brand look", "logo concept"]]) {
      expect(aiMode(f!, t!), t).toBe("full");
      expect(aiKindOf(t!, f!), t).toBe(kind);
    }
  });

  it("keeps the model's optional mark on a row and nothing else (call 2026-11-26, 07:02)", () => {
    const rows = normaliseCut([gap(1, "GN", "Company set-up and business bank account", { optional: false }), gap(2, "GN", "Accountant and bookkeeping set-up", { optional: true }), gap(3, "GN", "Site search", { optional: "yes" })], registry);
    expect(rows.map((r) => r.optional ?? false)).toEqual([false, true, false]);
  });

  it("makes premises searches, a site's own policies and a waitlist page itself (call 2026-11-26, 07:41, 25:53)", () => {
    for (const [f, t] of [["GN", "Premises search and shortlist of units"], ["GN", "Site search for a shared yard"], ["RS", "Shortlist of venues in Shoreditch"], ["LE", "Privacy policy and terms of use"], ["FE", "Landing page with waitlist"]]) expect(aiMode(f!, t!), t).toBe("full");
    expect(aiMode("FE", "Landing page with sign-ups")).not.toBe("full"); // a static page cannot collect sign-ups (review 2026-11-27)
  });

  it("leaves physical, on-site, legal, licensed, capital and relationship work to the market", () => {
    for (const [f, t] of [["GN", "Coffee bean supply"], ["GN", "Venue hire"], ["GR", "Investor outreach"], ["GN", "Insurance plan"], ["GN", "Coffee machine and kitchen equipment"], ["GN", "Photo shoot of the menu"],
      ["LE", "Terms and privacy policy review by a solicitor"], ["GN", "Viewings of the shortlisted premises"], ["CM", "Licence application plan"], ["CP", "Business plan for investors"], ["CT", "Fit-out plan"], ["TK", "The launch itself"]]) expect(aiMode(f!, t!), t).toBeNull();
  });

  it("asks the model for the broad kinds and a prototype hands over a page", () => {
    expect(FORMAT_RULES).toMatch(/most desk work/);
    expect(aiCriteria("web prototype")[0]).toMatch(/HTML prototype/);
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

describe("the budget is not a raise, milestones are not jobs, trades take their field (QA 2026-11-08)", () => {
  it("drops milestone rows but keeps a plan or event for them", () => {
    expect(normaliseCut([gap(1, "CT", "Kitchen fit-out"), gap(2, "GN", "Café opened to customers"), gap(3, "FE", "Website goes live"), gap(4, "GR", "Launch day event plan")], registry).map((r) => r.title)).toEqual(["Kitchen fit-out", "Launch day event plan"]);
  });

  it("files an obvious trade in Construction & Trades, not Other work", () => {
    expect(normaliseCut([gap(1, "GN", "Kitchen extraction and ventilation"), gap(2, "GN", "Coffee bean supplier shortlist")], registry).map((r) => r.field)).toEqual(["CT", "GN"]);
  });

  it("moves a trade to Construction & Trades even when it came with one of Other work's own types", () => {
    const other = registry.find((r) => r.field === "GN");
    if (!other) return; // no Other work type in this registry
    const [row] = normaliseCut([{ seq: 1, typeCode: other.code, field: "GN", title: "Kitchen extraction installation", dependsOn: [] }], registry);
    expect(row).toMatchObject({ field: "CT", typeCode: "GAP", gap: true });
  });
});

describe("no row is lost or doubled (QA 2026-11-08, data loss)", () => {
  it("a 12-row café cut with trades in Other work, a milestone and two rows given one seq keeps every other row once, numbered 1..n", () => {
    const titles = ["Raise of up to £50,000 from investors", "Lease of the Central London premises", "Plumbing for the café kitchen and counter", "Electrical work for the kitchen", "Kitchen extraction installation", "Coffee machine, grinder and kitchen equipment", "Shop fit-out of the café", "Food business registration with the council", "Public and employers' liability insurance", "Café opened to customers", "Opening stock of coffee, food and supplies", "Opening-week launch promotion"];
    const input = titles.map((t, i) => gap(i < 5 ? i + 1 : i, i === 0 ? "CP" : i === 7 || i === 8 ? "CM" : i === 11 ? "GR" : "GN", t, { dependsOn: i ? [1] : [] })); // rows 5 and 6 share seq 5
    const rows = normaliseCut(input, registry);
    const kept = titles.filter((t) => t !== "Café opened to customers");
    expect(rows.map((r) => r.title).sort()).toEqual([...kept].sort());
    expect(rows.map((r) => r.seq)).toEqual(kept.map((_, i) => i + 1));
    expect(new Set(rows.map((r) => r.title)).size).toBe(rows.length);
    expect(rows.find((r) => r.title === "Electrical work for the kitchen")!.field).toBe("CT");
    expect(rows.find((r) => r.title === "Shop fit-out of the café")!.field).toBe("CT");
    for (const r of rows) for (const d of r.dependsOn) expect(d).toBeLessThan(r.seq);
  });
});

describe("official fees and single pieces (client call 2026-11-21)", () => {
  const est = (title: string, field = "LE") => ({ title, field, estimate: { minor: "2200000", source: null } });
  it("a row that is only a UK filing costs the official fee whatever the model guessed; anything bundled, abroad or in another currency keeps its estimate", () => {
    const [co, ico, bundled, abroad] = fixedFees([est("Company set-up in the UK"), est("Data protection fee registration"), est("Company set-up and bank account"), est("Company formation in Delaware")], "GBP");
    expect(co!.estimate).toEqual({ minor: "10000", source: expect.stringContaining("gov.uk") });
    expect(ico!.estimate!.minor).toBe("5200");
    expect(bundled!.estimate!.minor).toBe("2200000");
    expect(abroad!.estimate!.minor).toBe("2200000");
    expect(fixedFees([est("Company set-up in the UK")], "EUR")[0]!.estimate!.minor).toBe("2200000");
    expect(fixedFees([est("Company set-up", "CP")], "GBP")[0]!.estimate!.minor).toBe("2200000");
    const [house, statement, articles, ours, us] = fixedFees([est("Company set-up at Companies House"), est("Confirmation statement"), est("Company formation (incl. articles of association)"), est("Register the company for us"), est("Register the company in the US")], "GBP");
    expect(house!.estimate!.minor).toBe("10000");
    expect(statement!.estimate).toEqual({ minor: "5000", source: expect.stringContaining("gov.uk") });
    expect(articles!.estimate!.minor).toBe("2200000");
    expect(ours!.estimate!.minor).toBe("10000");
    expect(us!.estimate!.minor).toBe("2200000");
    // work that only mentions a company is not the filing (review 2026-11-23)
    for (const t of ["Set up company website", "Register company trademark", "Set up company social accounts", "Company formation documents"]) expect(fixedFees([est(t)], "GBP")[0]!.estimate!.minor, t).toBe("2200000");
  });
  it("prices a piece asked for on its own in the field it belongs to; a website is a piece, a shop a prototype, a fit-out never", () => {
    expect(pieceOf("Brand identity for a dog meme coin")).toEqual({ kind: "brand identity", fieldId: "DS" });
    expect(pieceOf("Tokenomics for the dog coin")).toMatchObject({ kind: "tokenomics", fieldId: "TK" });
    expect(pieceOf("Cafe fit-out in Clapham")).toBeNull();
    expect(pieceOf("Landing page for the coin")).toEqual({ kind: "website", fieldId: "DS" }); // client call 2026-11-24, 01:51:27
    expect(pieceOf("Online shop for the coin's merch")).toEqual({ kind: "web prototype", fieldId: "DS" });
    expect(pieceOf("A poster for the launch party")).toMatchObject({ kind: "design concept" });
  });
  it("leaves a picture row that needs hands to the market: distribution, hire, delivery, a costume (review of #38)", () => {
    for (const t of ["Flyer distribution in Shoreditch", "Mascot costume hire", "Banner delivery to the venue", "Handing out flyers at the station"]) expect(aiMode("DS", t), t).toBeNull();
    expect(aiMode("DS", "Event poster")).toBe("full");
  });
});

describe("Pantara AI writes code (client 2026-11-30)", () => {
  // @spec client 2026-11-30 · "creation of the coin contract can be done via ai" (screen recording of the meme coin plan, row 10)
  it("a contract, back end, API or indexer in Protocol Engineering or Front End is Pantara AI's code; deploying, launching, hosting and auditing it stay the market's", () => {
    for (const [f, t] of [["PR", "Creation of the coin contract"], ["PR", "Smart contracts for the token"], ["FE", "Back end for the shop"], ["PR", "Indexer for token transfers"]]) {
      expect(aiMode(f!, t!), t).toBe("full");
      expect(aiKindOf(t!, f!), t).toBe("code");
    }
    for (const [f, t] of [["PR", "Deploy the contract to mainnet"], ["SC", "Security audit of the contract"], ["PR", "Launch the token"], ["IN", "Server and hosting set-up"]]) expect(aiMode(f!, t!), t).not.toBe("full");
    for (const [f, t] of [["LE", "Shareholder contract"], ["GN", "Supplier contract"]]) expect(aiKindOf(t!, f!), t).toBe("document"); // a legal contract is a written draft, not code (Checklist 29)
    expect(aiKindOf("Smart contract architecture spec", "PR")).toBe("technical spec"); // a desk piece about code stays a written piece
    expect(aiCriteria("code")).toEqual(["Every file of the code written out whole, ready to compile", "Tests for what the code must do", "How to compile, test and deploy it, step by step"]);
  });

  it("a code piece is scoped as code, prompted to write every file whole, and kept whole", () => {
    expect(scopeByRules({ title: "Creation of the coin contract", what: null, criteria: [], form: "text", code: true })).toMatchObject({ can: true, size: "large" });
    const sys = workSystem(false, false, false, false, undefined, false, true);
    expect(sys).toContain("write the code itself, complete and working, not a spec");
    expect(sys).toContain("Every file, whole");
    expect(sys).not.toContain("```html fenced block");
    const out = splitCode("# Coin contract\n\nOverview.\n\n### contracts/Coin.sol\n```solidity\ncontract Coin {}\n```\n### web/index.html\n```html\n<p>hi</p>\n```", "fallback");
    expect(out.title).toBe("Coin contract");
    expect(out.body).toContain("```solidity\ncontract Coin {}\n```");
    expect(out.body).toContain("```html\n<p>hi</p>\n```"); // a file in html is part of the code, never lifted out as a preview
    expect(out.html).toBeNull();
  });
});

describe("a business's own shop is not an online shop (prod 2026-12-01: \"Healthy Beans coffee shop website\")", () => {
  it("a site for a coffee shop, a flower shop or a bike store is a website Pantara AI makes whole", () => {
    for (const t of ["Healthy Beans coffee shop website", "Flower shop landing page", "Website for my bike store", "Barber shop website with our prices"]) {
      expect(aiMode("DS", t), t).toBe("full");
      expect(aiKindOf(t, "DS"), t).toBe("website");
    }
    expect(withoutBusinessShop("Healthy Beans coffee shop website")).not.toMatch(/shop/);
  });
  it("selling online is still a developer's build Pantara AI previews", () => {
    for (const t of ["Online shop for our coffee beans", "Coffee shop website with online booking", "E-commerce site for the bakery", "Web store website", "Flower shop website with checkout"]) {
      expect(aiMode("DS", t), t).toBe("preview");
    }
    expect(sellsOnline("Healthy Beans coffee shop website")).toBe(false);
    expect(sellsOnline("Online shop website")).toBe(true);
  });
  it("a piece asked for in those words is a finished website, not a prototype for a developer", () => {
    expect(pieceOf("Healthy Beans coffee shop website")?.kind).toBe("website");
    expect(pieceOf("Online shop for our beans")?.kind).toBe("web prototype");
  });
});
