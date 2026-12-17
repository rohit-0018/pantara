// @spec Checklist 52, 54, 59 · design/53 · the readiness check, the confirmed terms' version, Pantara AI's shortlist and its delivery check, without a database
import { describe, it, expect } from "vitest";
import { judge, notReadyWords, termsVersion, accessNeeds, type ReadyFacts } from "@/core/readiness";
import { weigh, shortlist, pickWords, type Asker } from "../shortlist";
import { checkDelivery, checkWords } from "../delivery-check";
import { measuresFor, termsOf } from "@/modules/studio/terms";
import { potWhy } from "@/modules/studio/buy-work";

const facts = (o: Partial<ReadyFacts> = {}): ReadyFacts => ({
  brief: { business: "Kiln Cafe", about: ["A cafe in Leeds"], tone: ["Warm and plain"], keep: [] },
  draft: { possible: true, state: "done", workId: "w", planId: "p", title: "Menu copy", excerpt: "Our menu", kind: "copy" },
  access: { lines: [], set: true, live: { google: false, x: false } },
  criteria: 2, price: 50000n, currency: "GBP", hold: "on_accept", held: null, deadline: new Date("2027-02-01T12:00:00Z"), ...o,
});

describe("the readiness check (Checklist 52)", () => {
  // @spec Checklist 52.1-52.6 · six things before a job reaches a person
  it("a job with all six is ready to start, and each item says why", () => {
    const r = judge(facts(), "start");
    expect(r.ready).toBe(true);
    expect(r.items.map((i) => i.key)).toEqual(["brief", "draft", "access", "done", "price", "deadline"]);
    expect(r.items.find((i) => i.key === "access")!.state).toBe("not_needed");
    expect(r.items.find((i) => i.key === "draft")!.says).toContain("Menu copy");
  });
  it("a missing brief, draft, access, checklist, price or deadline holds it back at the start, in plain words", () => {
    const r = judge(facts({ brief: { business: "Kiln Cafe", about: [], tone: [], keep: [] }, draft: { ...facts().draft, state: "none" }, access: { lines: accessNeeds("Fix our Google Business Profile"), set: true, live: { google: false, x: false } }, criteria: 0, deadline: null }), "start");
    expect(r.ready).toBe(false);
    expect(r.missing).toEqual(["A brief on the business", "Pantara AI's draft", "Access", "A clear “done” checklist", "A deadline"]);
    expect(r.items.find((i) => i.key === "brief")!.fix).toContain("what your business does and one on how it sounds");
    expect(notReadyWords(r)).toMatch(/^Not ready to reach a person: it needs a brief on the business, .* and a deadline\.$/);
  });
  it("posting needs only the checklist, the price and the deadline; access and a draft can follow", () => {
    const r = judge(facts({ draft: { ...facts().draft, state: "none" }, access: { lines: accessNeeds("website speed"), set: false, live: { google: false, x: false } } }), "post");
    expect(r.ready).toBe(true);
    expect(r.items.find((i) => i.key === "access")!.state).toBe("waiting");
    expect(judge(facts({ deadline: null }), "post").missing).toEqual(["A deadline"]);
  });
  it("a live Google connection counts as access given; a line the owner ticked does too", () => {
    const lines = accessNeeds("Reply to reviews on Google and update the website");
    expect(lines.map((l) => l.connector)).toEqual(["google", null]);
    expect(judge(facts({ access: { lines, set: true, live: { google: true, x: false } } }), "start").missing).toEqual(["Access"]);
    expect(judge(facts({ access: { lines: lines.map((l) => ({ ...l, given: l.connector === null })), set: true, live: { google: true, x: false } } }), "start").ready).toBe(true);
  });
  it("money paid outside Pantara is the owner's choice, never Pantara AI's: it holds the start back unless the owner approves", () => {
    expect(judge(facts({ hold: "none" }), "start").missing).toEqual(["A fixed price, held"]);
    expect(judge(facts({ hold: "none" }), "start", { outside: "allowed" }).ready).toBe(true);
    expect(judge(facts({ hold: "on_post", held: "held" }), "start").ready).toBe(true);
    expect(judge(facts({ hold: "on_post", held: null }), "start").missing).toEqual(["A fixed price, held"]);
  });
  it("a draft Pantara AI cannot make is not needed", () => {
    expect(judge(facts({ draft: { possible: false, state: "none", workId: null, planId: null, title: null, excerpt: null, kind: null } }), "start").ready).toBe(true);
  });
});

describe("the confirmed terms (Checklist 54)", () => {
  // @spec Checklist 54 · confirmation stores who, when and which version
  it("the same terms make the same version; any changed word makes another", () => {
    const t = termsOf({ title: "Menu copy", description: "Five dishes", criteria: [{ text: "Five dishes written" }], measures: ["Orders up"], price: 50000n, currency: "GBP", deadline: new Date("2027-02-01T12:00:00Z") });
    expect(t).toEqual({ title: "Menu copy", deliverables: "Five dishes", criteria: ["Five dishes written"], measures: ["Orders up"], price: "50000", currency: "GBP", deadline: "2027-02-01" });
    expect(termsVersion(t)).toMatch(/^[0-9a-f]{16}$/);
    expect(termsVersion({ ...t })).toBe(termsVersion(t));
    expect(termsVersion({ ...t, price: "50001" })).not.toBe(termsVersion(t));
    expect(termsVersion({ ...t, measures: [] })).not.toBe(termsVersion(t));
  });
  it("measures are the owner's own, even none; else Pantara AI suggests them from the row's test or the plan's measure", () => {
    expect(measuresFor({ measures: ["Ten bookings"] }, "Revenue")).toEqual(["Ten bookings"]);
    expect(measuresFor({ measures: [] }, "Revenue")).toEqual([]);
    expect(measuresFor({ gate: { measure: "Sign-ups", pass: "at least 20" } }, "Revenue")).toEqual(["Sign-ups: at least 20"]);
    expect(measuresFor({}, "£2k a month")).toEqual(["Counts towards the plan's goal: £2k a month"]);
    expect(measuresFor({}, null)).toEqual([]);
  });
});

const asker = (o: Partial<Asker>): Asker => ({ companyId: "c", offerId: "o", name: "Co", askedAt: new Date("2027-01-01T10:00:00Z"), score: null, confirmed: 0, inField: 0, onTime: 0, late: 0, withOwner: 0, vouchedByOwner: false, vouchedByPartners: 0, sameSociety: false, invited: false, price: null, ...o });
const job = { price: 50000n, fieldName: "Design" };

describe("Pantara AI's shortlist (Checklist 59.2)", () => {
  // @spec Checklist 59.2 · shortlists who asks, with reasons, using records and links to the owner
  it("puts the company the owner worked with first, and says why from their record and their links", () => {
    const known = asker({ companyId: "a", offerId: "oa", name: "Halide", confirmed: 6, withOwner: 2, inField: 4, onTime: 5, late: 1, score: 72, askedAt: new Date("2027-01-01T12:00:00Z") });
    const stranger = asker({ companyId: "b", offerId: "ob", name: "Newco" });
    const vouched = asker({ companyId: "c", offerId: "oc", name: "Vouched", confirmed: 1, vouchedByPartners: 2, sameSociety: true });
    const picks = shortlist([stranger, vouched, known], job);
    expect(picks.map((p) => p.companyId)).toEqual(["a", "c", "b"]);
    expect(picks.map((p) => p.rank)).toEqual([1, 2, 3]);
    expect(picks[0]!.reasons[0]).toBe("Worked with you before: 2 jobs confirmed");
    expect(picks[0]!.reasons).toContain("4 jobs confirmed in Design");
    expect(picks[1]!.reasons).toContain("Vouched for by 2 companies you've worked with");
    expect(picks[2]!.reasons).toEqual(["New on Pantara: no confirmed work yet to go on"]);
    expect(pickWords("Halide", picks[0]!.reasons)).toBe("Halide: Worked with you before: 2 jobs confirmed; score 72.");
  });
  it("asking more than the price counts against; equal points go to the earlier ask", () => {
    expect(weigh(asker({ confirmed: 1, price: 60000n }), job).reasons).toContain("Asks more than your price");
    const early = asker({ companyId: "e", askedAt: new Date("2027-01-01T09:00:00Z") }), late = asker({ companyId: "l", askedAt: new Date("2027-01-01T11:00:00Z") });
    expect(shortlist([late, early], job).map((p) => p.companyId)).toEqual(["e", "l"]);
  });
});

describe("Pantara AI's delivery check (Checklist 59.4)", () => {
  // @spec Checklist 59.4 · checks delivery against what was agreed
  const at = new Date("2027-01-10T12:00:00Z");
  it("passes when every check is ticked, something came with it and it was on time", () => {
    const c = checkDelivery({ criteria: 2, holderTicks: 2, note: true, link: false, file: true, deliveredAt: at, deadline: new Date("2027-01-11T00:00:00Z") });
    expect(c.pass).toBe(true);
    expect(checkWords(c)).toBe("Every check passed. They ticked 2 of 2 checks. It came with a file and a note. Delivered on time.");
  });
  it("fails on an unticked check, nothing handed over, or lateness, and says which", () => {
    expect(checkDelivery({ criteria: 2, holderTicks: 1, note: true, link: false, file: false, deliveredAt: at, deadline: null }).pass).toBe(false);
    expect(checkDelivery({ criteria: 1, holderTicks: 1, note: false, link: false, file: false, deliveredAt: at, deadline: null }).lines[1]!.says).toBe("Nothing came with it: no file, link or note.");
    expect(checkWords(checkDelivery({ criteria: 1, holderTicks: 1, note: true, link: false, file: false, deliveredAt: at, deadline: new Date("2027-01-09T00:00:00Z") }))).toContain("Delivered after the deadline.");
  });
});

describe("Pantara AI's limits (Checklist 59.3)", () => {
  // @spec Checklist 59.3 · approves within limits (pots) or asks the owner
  const pot = (o: Record<string, unknown>) => ({ id: "p", name: "Marketing", planId: null, suggested: false, currency: "GBP", askAbove: 100000n, figures: { over: false }, ...o });
  const read = (pots: unknown[]) => ({ pots } as unknown as Parameters<typeof potWhy>[0]);
  it("inside the pot and under its per-item limit, with Pantara's fee, it may approve", () => {
    expect(potWhy(read([pot({})]), null, 50000n, "GBP")).toBeNull();
  });
  it("otherwise it says why it asks: no pot, another currency, no per-item limit, above it, or spent", () => {
    expect(potWhy(read([]), null, 50000n, "GBP")).toBe("No pot covers this job, so Pantara asks you first.");
    expect(potWhy(read([pot({ currency: "USD" })]), null, 50000n, "GBP")).toContain("is in USD");
    expect(potWhy(read([pot({ askAbove: 0n })]), null, 50000n, "GBP")).toContain("until you set what it may spend per item");
    expect(potWhy(read([pot({ askAbove: 50000n })]), null, 50000n, "GBP")).toContain("above the");
    expect(potWhy(read([pot({ figures: { over: true } })]), null, 50000n, "GBP")).toBe("Marketing is spent.");
  });
  it("a plan's own pot is read before the project's", () => {
    expect(potWhy(read([pot({ askAbove: 1n }), pot({ id: "q", name: "Plan pot", planId: "plan-1" })]), "plan-1", 50000n, "GBP")).toBeNull();
  });
});
