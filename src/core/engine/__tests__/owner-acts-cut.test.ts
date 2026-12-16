// @spec Checklist 23 · QA 15 Dec Q15-2, Q15-8, Q15-9 · the owner's own acts and named pieces keep their own rows
import { describe, it, expect } from "vitest";
import type { CutRow, CutTemplate } from "../../ports/engine";
import { ownerTask, ownerTaskIn, withOwnerActs, renumberText, aiMode, FORMAT_RULES, AGENT_LICENCE_WHY } from "../cut";
import { cutFromNamedTemplate } from "../rules";

const row = (seq: number, title: string, more: Partial<CutRow> = {}): CutRow => ({ seq, typeCode: "GAP", gap: true, field: "GN", title, dependsOn: [], ...more });
const titles = (rows: CutRow[]) => rows.map((r) => r.title);

describe("owner acts after the cut (Q15-2)", () => {
  it("a shown title that is the owner's act is theirs, whatever the working title says", () => {
    expect(ownerTask("Open a business bank account", { workTitle: "Spanish business bank account compared across three banks and opened with the NIE" })).not.toBeNull();
    expect(ownerTask("Bookkeeping set-up", { workTitle: "Set up bookkeeping software with bank feeds from the business bank account" })).toBeNull();
  });
  it("a tax ID abroad is the owner's, with no UK page (#127 holds)", () => {
    const t = ownerTaskIn("Get a Spanish tax ID number (NIE)", undefined, true);
    expect(t).not.toBeNull();
    expect(t!.links).toEqual([]);
    expect(aiMode("GN", "Get a Spanish tax ID number (NIE)")).toBeNull();
  });
  it("adds a plainly named row for each act the member named that no row is, after the ground rows, renumbering what waits", () => {
    const cut = [row(1, "Restaurant menu and suppliers", { phase: "ground" }), row(2, "Register as self-employed and for VAT", { phase: "ground" }), row(3, "Accountant, bookkeeping and tax set up", { field: "FN", phase: "build", dependsOn: [1], estimate: { minor: "150000", source: null } })];
    const moved = new Map<number, number>();
    const out = withOwnerActs(cut, ["Open a 40-seat tapas restaurant in Málaga. I also need to open a bank account for the business and register for VAT."], moved);
    expect(titles(out)).toEqual(["Restaurant menu and suppliers", "Register as self-employed and for VAT", "Open a business bank account", "Accountant, bookkeeping and tax set up"]);
    expect(out.map((r) => r.seq)).toEqual([1, 2, 3, 4]);
    expect(out[3]!.dependsOn).toEqual([1]);
    expect([...moved]).toEqual([[1, 1], [2, 2], [3, 4]]);
    expect(out[2]).toMatchObject({ field: "GN", phase: "ground", dependsOn: [] });
    expect(out[2]!.estimate).toBeUndefined();
    expect(ownerTask(out[2]!.title)).not.toBeNull();
  });
  it("reads the member's opening words too, and leaves out only what they have or do not want", () => {
    const out = withOwnerActs([row(1, "Online shop with checkout")], ["Start an online shop", 'Start an online shop" selling handmade candles. I need to open a business bank account, register the company for tax, a simple shop website and a launch email.']);
    expect(titles(out)).toEqual(["Open a business bank account", "Register for Corporation Tax", "Online shop with checkout", "Launch email"]);
    expect(out[3]!.ai?.kind).toBeTruthy();
    expect(titles(withOwnerActs([row(1, "Café menu")], ["Open a café. I already have a business bank account and we don't need to register for VAT."]))).toEqual(["Café menu"]);
    expect(titles(withOwnerActs([row(1, "Café menu")], ["Open a café. I don't have a bank account yet."]))).toEqual(["Open a business bank account", "Café menu"]);
  });
  // @spec QA 16 Dec E · plan R-2 Cut 3: one You row naming two acts is not doubled
  it("adds no second row for an act an owner row already names, in either word order", () => {
    const said = ["Open a café. I need to register for PAYE and Corporation Tax."];
    for (const t of ["Corporation Tax and PAYE registration", "Register for PAYE and Corporation Tax"]) expect(titles(withOwnerActs([row(1, t), row(2, "Café menu")], said))).toEqual([t, "Café menu"]);
    expect(ownerTask("Corporation Tax registration")).not.toBeNull();
    // @spec QA 16 Dec S-1 · the shown title's own act counts too, when the working title names another
    expect(titles(withOwnerActs([row(1, "Register the business for tax", { workTitle: "Register the candle business for Self Assessment and any VAT the sales require, owner only" })], ["Start an online shop. I need to register the company for tax."]))).toEqual(["Register the business for tax"]);
    expect(titles(withOwnerActs([row(1, "Corporation Tax, VAT and PAYE registration")], ["Register for Corporation Tax."]))).toEqual(["Corporation Tax, VAT and PAYE registration"]);
    expect(titles(withOwnerActs([row(1, "Corporation Tax payments plan and VAT registration")], ["I need to register for Corporation Tax."]))).toContain("Register for Corporation Tax"); // a VAT row is not the Corporation Tax one
    expect(titles(withOwnerActs([row(1, "Register for VAT", { workTitle: "Prepare the VAT registration" })], ["I need to register for VAT."]))).toEqual(["Register for VAT", "Register for VAT"]); // a preparing row is not the act
  });
  it("reads a decline per part: a pronoun declines the part before it", () => {
    const t = (said: string) => titles(withOwnerActs([row(1, "Café menu")], [said]));
    expect(t("I already have a bank account and need to register for VAT")).toEqual(["Register for VAT", "Café menu"]);
    expect(t("I don't have a bank account but I don't want one")).toEqual(["Café menu"]);
    expect(t("I don’t have a bank account but it’s not needed")).toEqual(["Café menu"]);
    expect(t("No bank account needed.")).toEqual(["Café menu"]);
    expect(t("register for VAT and PAYE")).toEqual(["Register for VAT", "Register as an employer", "Café menu"]);
    expect(t("I don't have a bank account yet")).toEqual(["Open a business bank account", "Café menu"]);
    expect(t("I want to register for VAT for my existing business")).toEqual(["Register for VAT", "Café menu"]);
    expect(t("Register for VAT as I'm already trading")).toEqual(["Register for VAT", "Café menu"]);
    expect(t("I've already registered for VAT")).toEqual(["Café menu"]);
    expect(t("I have an existing bank account")).toEqual(["Café menu"]);
  });
  it("orders by seq before placing, drops a dependency that points at no row, and renumbers the cut's own words", () => {
    const moved = new Map<number, number>();
    const out = withOwnerActs([row(2, "Fit-out", { phase: "build", dependsOn: [1, 9] }), row(1, "Premises found", { phase: "ground" })], ["Open a bank account"], moved);
    expect(out.map((r) => [r.seq, r.title, r.dependsOn])).toEqual([[1, "Premises found", []], [2, "Open a business bank account", []], [3, "Fit-out", [1]]]);
    expect(renumberText("You did not pick a licence, so it is job 2; jobs 1 and 2 come first; job 9 stays", moved)).toBe("You did not pick a licence, so it is job 3; jobs 1 and 3 come first; job 9 stays");
  });
  it("finds every act in one clause and in its parts", () => {
    expect(titles(withOwnerActs([row(1, "Café menu")], ["I need to register for VAT and PAYE"]))).toEqual(["Register for VAT", "Register as an employer", "Café menu"]);
    expect(titles(withOwnerActs([row(1, "Café menu")], ["Research the market and open a bank account"]))).toEqual(["Open a business bank account", "Café menu"]);
  });
  it("every title it can add is itself an owner's act", () => {
    for (const said of ["sign the lease", "pay the ICO fee", "register for AML supervision", "register for PAYE", "register for Self Assessment", "register for Corporation Tax", "register as a food business", "get my NIE", "register for VAT", "open a bank account"]) {
      const added = withOwnerActs([row(1, "Something else entirely")], [said]);
      expect(added, said).toHaveLength(2);
      expect(ownerTask(added[0]!.title), said).not.toBeNull();
    }
  });
  it("never drops an owner's act at the row ceiling; content waits for room", () => {
    const full = Array.from({ length: 25 }, (_, i) => row(i + 1, `Piece of work number ${i + 1}`, { phase: "build" }));
    const out = withOwnerActs(full, ["Open a bank account, register for VAT and send a launch email"]);
    expect(out).toHaveLength(27);
    expect(titles(out).slice(0, 2)).toEqual(["Open a business bank account", "Register for VAT"]);
    expect(titles(out)).not.toContain("Launch email");
  });
  it("matches a named piece of content, not one of its words", () => {
    expect(titles(withOwnerActs([row(1, "Launch email to the waitlist", { field: "GR" })], ["Send launch emails"]))).toEqual(["Launch email to the waitlist"]);
    expect(titles(withOwnerActs([row(1, "Email set-up", { field: "IT" })], ["Send a launch email"]))).toContain("Launch email");
    expect(titles(withOwnerActs([row(1, "Website content", { field: "GR" })], ["Social media content for launch week"]))).toContain("Social media content");
    expect(titles(withOwnerActs([row(1, "Instagram posts", { field: "GR" })], ["Write blog posts"]))).toContain("Blog posts");
  });
  it("keeps a drafting row the drafter's, whatever its short title", () => {
    expect(ownerTask("Sign the lease", { workTitle: "Draft the lease for the landlord to sign" })).toBeNull();
    expect(ownerTask("Sign the lease", { workTitle: "Compare three units and sign the lease on the best" })).not.toBeNull();
    expect(ownerTask("Open a business bank account", { workTitle: "Compare business banks and open the account" })).not.toBeNull(); // comparing banks is the owner's own step
  });
});

describe("a typed goal is not a template (Q15-8)", () => {
  const t: CutTemplate = { label: "online-shop", title: "Start an online shop", field: "GN", matches: ["shop", "online"], rows: [{ seq: 1, typeCode: "GEN.TASK", field: "GN", title: "Test orders and payment check", dependsOn: [] }], source: "platform", confidence: 0.9 };
  const registry = [{ code: "GEN.TASK", field: "GN", name: "Task", active: true }];
  it("typed goal: no template label sent, nothing is cut from the template by name", () => {
    expect(cutFromNamedTemplate({ objective: "Start an online shop selling handmade candles in the UK", registry, templates: [t] } as never, "")).toBeNull();
  });
  it("clicked example: the label and its own words cut the template, as picked", () => {
    const r = cutFromNamedTemplate({ objective: "Start an online shop", registry, templates: [t] } as never, "online-shop");
    expect(r?.outcome).toBe("answered");
    expect((r as { basis: { summary: string } }).basis.summary).toContain("which you picked");
  });
  it("clicked example then edited: the member's own goal, not the template", () => {
    expect(cutFromNamedTemplate({ objective: "Start an online shop selling candles, with a launch email", registry, templates: [t] } as never, "online-shop")).toBeNull();
  });
});

describe("a huge goal's first plan is whole (Q15-9)", () => {
  it("the planner is told the first plan carries its site's fit-out, equipment, licences, fire risk assessment and insurance", () => {
    expect(FORMAT_RULES).toMatch(/cut only the first plan \(the work that has to come first, whole: a first site, product or release with everything it cannot open or be used without, its fit-out, equipment, licences, fire risk assessment and insurance included\)/);
  });
});

// @spec QA 15 Dec round 4 · nothing left: seq words, declines by verb, padding rows, licences, the premises' must-haves
describe("job numbers in the cut's words", () => {
  const m = new Map([[1, 1], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [8, 9]]);
  it("renumbers a comma list, an Oxford comma, a hyphen, an en dash and a 'to' range", () => {
    expect(renumberText("jobs 1, 2, 3", m)).toBe("jobs 1, 3, 4");
    expect(renumberText("jobs 1, 2, and 3", m)).toBe("jobs 1, 3, and 4");
    expect(renumberText("jobs 3-5", m)).toBe("jobs 4-6");
    expect(renumberText("jobs 3–5", m)).toBe("jobs 4–6");
    expect(renumberText("jobs 3 to 5", m)).toBe("jobs 4 to 6");
  });
  it("leaves a quantity after a job number alone", () => {
    expect(renumberText("job 6, 3 weeks after opening", m)).toBe("job 7, 3 weeks after opening");
    expect(renumberText("jobs 4 and 8 hours", m)).toBe("jobs 5 and 8 hours");
  });
  it("normaliseCut's own renumbering carries the words with it", async () => {
    const { normaliseCut } = await import("../cut");
    const registry = [{ code: "GEN.TASK", field: "GN", name: "Task", active: true }];
    const out = normaliseCut([{ seq: 5, typeCode: "GEN.TASK", title: "Lease signed", dependsOn: [] }, { seq: 9, typeCode: "GEN.TASK", title: "Fit-out", dependsOn: [5], scope: "Starts once job 5 is signed." }], registry);
    expect(out[1]!.scope).toBe("Starts once job 1 is signed.");
  });
});

describe("declines by verb", () => {
  const t = (said: string) => titles(withOwnerActs([row(1, "Café menu")], [said]));
  it("adds nothing for an act the member says they will not do", () => {
    for (const said of ["Don't register for VAT", "Skip the lease", "No need to sign a lease", "We won't need PAYE"]) expect(t(said), said).toEqual(["Café menu"]);
  });
  it("still adds one the member needs and does not have yet", () => {
    expect(t("I need to register for VAT, I don't have it yet")).toEqual(["Register for VAT", "Café menu"]);
  });
});

describe("licences", () => {
  it("a personal licence is the owner's, with GOV.UK at home and none abroad", () => {
    expect(ownerTask("Apply for a personal licence")!.links.map((l) => l.href)).toEqual(["https://www.gov.uk/find-licences/personal-licence-to-sell-alcohol"]);
    expect(ownerTaskIn("Apply for a personal licence", undefined, true)!.links).toEqual([]);
    expect(titles(withOwnerActs([row(1, "Bar fit-out")], ["I need to get a personal licence"]))).toContain("Apply for a personal licence");
  });
  it("a premises licence stays on the Market and says why", () => {
    expect(ownerTask("Premises licence for the bar")).toBeNull();
    const [lic] = withOwnerActs([row(1, "Premises licence for the bar", { field: "CM", scope: "Applying to the council." })], ["Open a bar"]);
    expect(lic!.scope).toBe("Applying to the council. A licensing agent applies; you are named as the licence holder.");
    expect(withOwnerActs([row(1, "Font licence for the brand")], ["Open a bar"])[0]!.scope).toBeUndefined();
  });
});

describe("premises open to the public (Q15-9)", () => {
  const plan = [row(1, "Pilot site found and leased", { phase: "ground" }), row(2, "Central kitchen fit-out", { field: "CT", phase: "build", dependsOn: [1] }), row(3, "Opening promotion", { field: "GR", phase: "ship", dependsOn: [2] })];
  it("adds the fire risk assessment and insurance before the ship rows when the plan has neither", () => {
    const out = withOwnerActs(plan, ["Launch a UK chain of 20 restaurants"]);
    expect(titles(out)).toEqual(["Pilot site found and leased", "Central kitchen fit-out", "Fire risk assessment", "Insurance for the premises", "Opening promotion"]);
    expect(out[2]!.dependsOn).toEqual([1, 2]);
    expect(out[4]!.dependsOn).toEqual([2]);
  });
  it("adds nothing for an online shop, or when the plan has them", () => {
    expect(withOwnerActs(plan, ["Start an online shop with a shop website"])).toHaveLength(3);
    expect(titles(withOwnerActs([...plan, row(4, "Fire risk assessment and public liability insurance", { phase: "verify" })], ["Open a café"]))).toHaveLength(4);
  });
  it("names them in Left out when the plan is full", () => {
    const full = Array.from({ length: 25 }, (_, i) => row(i + 1, i === 0 ? "Café fit-out" : `Piece of work number ${i + 1}`, { phase: "build" }));
    const left: { what: string; because: string }[] = [];
    expect(withOwnerActs(full, ["Open a café"], undefined, left)).toHaveLength(25);
    expect(left.map((l) => l.what)).toEqual(["Fire risk assessment", "Insurance for the premises"]);
  });
});

// @spec QA 15 Dec round 5 · the guards hold both ways
describe("round 5", () => {
  const leeds = [row(1, "Café unit leased", { phase: "ground" }), row(2, "Café fit-out", { field: "CT", phase: "build", dependsOn: [1] }), row(3, "Opening promotion", { field: "GR", phase: "ship", dependsOn: [2] })];
  it("records rows a full plan cannot take, for the caller to show in Left out", () => {
    const full = Array.from({ length: 25 }, (_, i) => row(i + 1, i === 0 ? "Café fit-out" : `Piece of work number ${i + 1}`, { phase: "build" }));
    const left: { what: string; because: string }[] = [];
    withOwnerActs(full, ["Open a café in Leeds and send a launch email"], undefined, left);
    expect(left.map((l) => l.what)).toEqual(["Fire risk assessment", "Insurance for the premises", "Launch email"]);
  });
  it("adds the fire risk assessment unless a row is that assessment, and insurance unless a row covers the premises or the law", () => {
    const t = (extra: CutRow) => titles(withOwnerActs([...leeds, extra], ["Open a café in Leeds"]));
    expect(t(row(4, "Fire alarm installation", { phase: "build" }))).toContain("Fire risk assessment");
    expect(t(row(4, "Fire safety assessment", { phase: "verify" }))).not.toContain("Fire risk assessment");
    expect(t(row(4, "Product and stock insurance", { phase: "verify" }))).toContain("Insurance for the premises");
    expect(t(row(4, "Public liability insurance", { phase: "verify" }))).not.toContain("Insurance for the premises");
  });
  it("only for a business that is the place, with building work on premises", () => {
    const fit = [row(1, "Unit fit-out", { field: "CT", phase: "build" })];
    for (const said of ["A coffee roaster selling to cafés", "An app for gyms", "Make a bar chart of our sales", "Build an app for gyms"]) expect(withOwnerActs(fit, [said]), said).toHaveLength(1);
    expect(withOwnerActs([row(1, "Landing page site", { field: "FE", phase: "build" })], ["Open a café in Leeds"])).toHaveLength(1);
    expect(titles(withOwnerActs(fit, ["Open a café in Leeds"]))).toEqual(["Unit fit-out", "Fire risk assessment", "Insurance for the premises"]);
    expect(withOwnerActs(fit, ["Launch a UK chain of 20 restaurants"])).toHaveLength(3);
  });
  it("places the fire risk assessment after the last premises row, every wait pointing back", () => {
    const out = withOwnerActs([row(1, "Café fit-out", { field: "CT", phase: "build" }), row(2, "Grand opening", { field: "GR", phase: "ship", dependsOn: [1] }), row(3, "Terrace fit-out", { field: "CT", phase: "ship", dependsOn: [1] })], ["Open a café"]);
    expect(titles(out)).toEqual(["Café fit-out", "Grand opening", "Terrace fit-out", "Fire risk assessment", "Insurance for the premises"]);
    for (const r of out) for (const d of r.dependsOn) expect(d, r.title).toBeLessThan(r.seq);
  });
  // @spec QA 16 Dec RM-1 · one statement of who applies: the Market row's agent, not the model's "the owner applies" too
  it("drops the model's owner-applies sentence from a Market licence row, and keeps the scope's other words", () => {
    const [r] = withOwnerActs([row(1, "Apply for the Dublin street trading licence", { field: "LE", scope: "The street trading licence for the cart's pitch. The owner applies and pays the council's fees. Fees rise if you apply late." })], ["A coffee cart in Dublin."]);
    expect(r!.scope).toBe(`The street trading licence for the cart's pitch. Fees rise if you apply late. ${AGENT_LICENCE_WHY}`);
    for (const owner of ["The owner applies for the street trading licence.", "The owner applies for the premises licence.", "You apply for the licence yourself.", "The owner can apply.", "You will need to apply to the council.", "Owner applies."]) {
      const [x] = withOwnerActs([row(1, "Premises licence", { field: "LE", scope: `Applying to the council. ${owner}` })], ["A bar."]);
      expect(x!.scope, owner).toBe(`Applying to the council. ${AGENT_LICENCE_WHY}`);
    }
    const [own] = withOwnerActs([row(1, "Premises licence", { field: "LE", scope: "Applying to the council. You apply for the personal licence." })], ["A bar."]);
    expect(own!.scope).toBe(`Applying to the council. You apply for the personal licence. ${AGENT_LICENCE_WHY}`); // the personal licence is the owner's own
    const [plain] = withOwnerActs([row(1, "Premises licence", { field: "LE", scope: "Applying to the council." })], ["A bar."]);
    expect(plain!.scope).toBe(`Applying to the council. ${AGENT_LICENCE_WHY}`);
  });
  it("keeps the licensing agent's why whole on a long scope, once", () => {
    const long = row(1, "Premises licence for the bar", { field: "CM", scope: "x".repeat(600) });
    const once = withOwnerActs([long], ["Open a bar"])[0]!;
    expect(once.scope!.length).toBeLessThanOrEqual(600);
    expect(once.scope!.endsWith("A licensing agent applies; you are named as the licence holder.")).toBe(true);
    expect(withOwnerActs([once], ["Open a bar"])[0]!.scope).toBe(once.scope);
  });
  it("a row naming both licences stays on the Market, with the personal licence its own You row; a takeaway is not 'taking'", () => {
    const both = row(1, "Apply for the premises licence and a personal licence", { field: "CM" });
    expect(ownerTask(both.title)).toBeNull();
    expect(titles(withOwnerActs([both], ["Open a bar"]))).toEqual(["Apply for a personal licence", "Apply for the premises licence and a personal licence"]);
    expect(ownerTask("Takeaway menu and the personal licence holder hired")).toBeNull();
  });
  it("renumbers a number after a job unless a counted noun follows it", () => {
    const m = new Map([[3, 4], [4, 5], [6, 7], [8, 9]]);
    expect(renumberText("jobs 4 and 8 customers", m)).toBe("jobs 5 and 8 customers");
    expect(renumberText("job 6, 3 staff", m)).toBe("job 7, 3 staff");
    expect(renumberText("jobs 4 and 8.", m)).toBe("jobs 5 and 9.");
    expect(renumberText("jobs 4 and 8 hours", m)).toBe("jobs 5 and 8 hours");
    expect(renumberText("jobs 4 and 8", m)).toBe("jobs 5 and 9");
    expect(renumberText("jobs 4 and 6 come first", m)).toBe("jobs 5 and 7 come first");
    expect(renumberText("jobs 4 and 6 are done", m)).toBe("jobs 5 and 7 are done");
    expect(renumberText("jobs 3 and 4 depend on it", m)).toBe("jobs 4 and 5 depend on it");
    expect(renumberText("jobs 3 and 4 needs a sign-off", m)).toBe("jobs 4 and 5 needs a sign-off");
  });
});
