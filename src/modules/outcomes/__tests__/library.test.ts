// The outcomes library (Checklist Part 5 items 60, 72): the pure aggregation first, then the background collection and rollup on a real
// database, anonymised, and the owner's consent for the business's own accounts.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { post } from "@/modules/jobs/acts/post";
import { create } from "@/modules/projects/acts/project";
import { rollup, statOf, bestOf, figureOf, measureTarget, resultWords, daysBetween, FEW, type LibraryInput } from "../library";
import { checksPassed, collectOutcomes, rollupLibrary } from "../jobs";
import { libraryFor, shortlistFor, libraryLines, accountsConsent } from "../queries";
import { librarySays } from "../words";
import { setAccountsConsent } from "../acts/consent";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const row = (o: Partial<LibraryInput> = {}): LibraryInput => ({
  fieldId: "PR", typeCode: "audit", doer: "people", doerCompanyId: "a", costMinor: 10000n, currency: "GBP", credits: null, days: 5, onTime: true,
  checksTotal: 2, checksPassed: 2, before: null, after: null, unit: null, salesPerMonth: null, ...o,
});

describe("the library's figures, pure", () => {
  it("a group under three outcomes keeps its count and nothing else: one business's price is never stored", () => {
    // @spec Checklist 72 · anonymised; Figure-style { value, n, thin, source }
    const thin = statOf({ fieldId: "PR", typeCode: "audit", doer: "people", currency: "GBP" }, [row({ costMinor: 99900n }), row({ costMinor: 50000n })]);
    expect(thin).toMatchObject({ n: 2, costP50: null, costP25: null, daysP50: null, checksPct: null, best: [], salesP50: null });
    expect(JSON.stringify(thin, (_, v) => (typeof v === "bigint" ? v.toString() : v))).not.toContain("99900");
    expect(figureOf(5n, 2, "x")).toEqual({ value: null, n: 2, thin: true, source: "x" });
    expect(figureOf(5n, FEW, "x")).toEqual({ value: 5n, n: 3, thin: false, source: "x" });
  });

  it("the accounts' sales are said only from three businesses, not three outcomes of one (QA 18 Dec E-OUT2)", () => {
    // @spec Checklist 72 · accounts only in figures of three businesses or more
    const key = { fieldId: "PR", typeCode: "audit", doer: "people" as const, currency: "GBP" };
    const one = statOf(key, [777, 777, 777].map((s) => row({ salesPerMonth: s, salesOf: "biz-a" })));
    expect(one).toMatchObject({ n: 3, accountsN: 1, salesP50: null });
    const three = statOf(key, ["biz-a", "biz-b", "biz-c"].map((b, i) => row({ salesPerMonth: 100 * (i + 1), salesOf: b })));
    expect(three).toMatchObject({ accountsN: 3, salesP50: 200 });
  });

  it("three or more give the real cost, time, checks passed and result, by field and type and by field alone", () => {
    // @spec Checklist 72 · per field and job type: real cost, time, result
    const rows = [
      row({ costMinor: 10000n, days: 4, before: 50, after: 70, unit: "out of 100" }),
      row({ costMinor: 20000n, days: 6, before: 60, after: 65, unit: "out of 100", checksPassed: 1 }),
      row({ costMinor: 30000n, days: 8, before: 40, after: 38, unit: "out of 100" }),
      row({ typeCode: "", costMinor: 40000n, days: 10 }),
    ];
    const stats = rollup(rows);
    const typed = stats.find((s) => s.typeCode === "audit")!;
    expect(typed).toMatchObject({ n: 3, costP50: 20000n, daysP50: 6, checksPct: 83, resultsN: 3, resultsUp: 2, resultDeltaP50: 5, resultUnit: "out of 100" });
    const field = stats.find((s) => s.typeCode === "")!;
    expect(field.n).toBe(4); // the field row holds every type, so a thin type falls back to it
  });

  it("Pantara AI's pieces are counted in credits and in-house work has no money; neither names a doer", () => {
    // @spec Checklist 67 · In-House, Pantara AI or a person as the doer
    const stats = rollup([1, 2, 3].map((c) => row({ doer: "ai", credits: c * 10, costMinor: null, currency: null, doerCompanyId: null })).concat([row({ doer: "in_house", costMinor: null, currency: null, doerCompanyId: null })]));
    expect(stats.find((s) => s.doer === "ai" && s.typeCode === "")).toMatchObject({ currency: "", costP50: 20n, best: [] });
    expect(stats.find((s) => s.doer === "in_house" && s.typeCode === "")).toMatchObject({ currency: "", n: 1, costP50: null });
  });

  it("who did it best: companies with two or more, ranked by checks passed, then on time", () => {
    // @spec Checklist 72 · who did it best
    const best = bestOf([row({ doerCompanyId: "a", checksPassed: 1 }), row({ doerCompanyId: "a" }), row({ doerCompanyId: "b" }), row({ doerCompanyId: "b" }), row({ doerCompanyId: "c" })]);
    expect(best.map((b) => b.companyId)).toEqual(["b", "a"]);
    expect(best[0]).toMatchObject({ n: 2, checksPct: 100, onTimePct: 100 });
  });

  it("checks passed, a plan's target, days and the result in words", () => {
    // @spec Checklist 68 · the receipt: which checks passed, the result measured afterwards
    expect(checksPassed(3, [], "buyer")).toBe(3);
    expect(checksPassed(3, [{ criterion: 0, byCompanyId: "buyer" }, { criterion: 1, byCompanyId: "seller" }, { criterion: 2, byCompanyId: "seller" }, { criterion: 2, byCompanyId: "buyer" }], "buyer")).toBe(2);
    expect(measureTarget("40 bookings a month")).toBe(40);
    expect(measureTarget("1,200 visitors")).toBe(1200);
    expect(measureTarget("more customers")).toBeNull();
    expect(daysBetween(new Date("2026-12-01"), new Date("2026-12-04T12:00:00Z"))).toBe(3.5);
    expect(daysBetween(new Date("2026-12-04"), new Date("2026-12-01"))).toBeNull();
    expect(resultWords("website", null, 52, 78)).toBe("Website check: 52/100 before, 78/100 after.");
    expect(resultWords("plan", "bookings", 10, null)).toBe("Success measure: 10 bookings before. Measured again after the work.");
  });
});

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company(name?: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house", ...(name ? { name } : {}) });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Me = Awaited<ReturnType<typeof company>>;
/** A job posted by `buyer` and finished by `doer`: confirmed, as both sides would. */
async function finished(buyer: Me, doer: Me, field: string, price: string, title = "Secret launch of Project Falcon") {
  const j = shows(await post({ title, description: "Only for us", fieldId: field, price, currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }, { text: "Tested" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: buyer.actor })) as { jobId: string; code: string };
  const now = Date.now();
  await db().updateTable("jobs").set({ state: "confirmed", holder_company_id: doer.co.id, accepted_at: new Date(now - 4 * 86400_000), delivered_at: new Date(now - 86400_000), confirmed_at: new Date(now) }).where("id", "=", j.jobId).execute();
  return j;
}

beforeAll(async () => {
  for (const [id, position] of [["PR", 1], ["QL", 2], ["QM", 3]] as const)
    await db().insertInto("fields").values({ id, name: `Field ${id}`, hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position }).onConflict((oc) => oc.doNothing()).execute();
});

describe("outcomes.collect and outcomes.rollup on a real database", () => {
  it("every confirmed job is kept once; the library says cost, time, checks and the best doer, and never the buyer or the title", async () => {
    // @spec Checklist 72 · anonymised; built in the background; 60 · Measures
    const doer = await company("Falcon Builders"), other = await company();
    const buyers = [await company("Hidden Buyer One"), await company("Hidden Buyer Two"), await company("Hidden Buyer Three")];
    await finished(buyers[0]!, doer, "QL", "100"); await finished(buyers[1]!, doer, "QL", "200"); await finished(buyers[2]!, other, "QL", "300");
    const before = await collectOutcomes();
    expect(before).toBeGreaterThanOrEqual(3);
    expect(await collectOutcomes()).toBe(0); // idempotent: keyed on the brick
    await rollupLibrary();

    const lib = await libraryFor("QL", null, "GBP");
    expect(lib.cost).toMatchObject({ value: 200n, n: 3, thin: false, currency: "GBP" });
    expect(lib.cost.source).toContain("Finished work on Pantara");
    expect(lib.days).toMatchObject({ value: 4, thin: false });
    expect(lib.checks).toMatchObject({ value: 100, thin: false });
    expect(lib.best).toEqual([expect.objectContaining({ name: "Falcon Builders", n: 2 })]);
    expect(librarySays(lib)).toMatch(/3 finished jobs/);
    const stored = JSON.stringify(await db().selectFrom("outcome_stats").selectAll().where("field_id", "=", "QL").execute());
    for (const secret of ["Hidden Buyer", "Falcon", "Only for us", ...buyers.map((b) => b.co.id)]) expect(stored).not.toContain(secret);

    // Pantara AI's shortlist names the best doers, never the company asking
    expect((await shortlistFor("QL", null, "GBP", doer.actor)).map((s) => s.name)).not.toContain("Falcon Builders");
    expect((await shortlistFor("QL", null, "GBP", other.actor)).map((s) => s.name)).toEqual(["Falcon Builders"]);
    expect((await libraryLines()).find((l) => l.fieldId === "QL" && l.typeCode === "")).toMatchObject({ n: 3, thin: false, costP50: 200n });
  });

  it("a demo job, a direct offer and a thin field never give a figure", async () => {
    // @spec Checklist 72 · demo rows and private work stay out
    const buyer = await company(), doer = await company();
    const a = await finished(buyer, doer, "QM", "100"), b = await finished(buyer, doer, "QM", "200");
    await finished(buyer, doer, "QM", "300");
    await db().updateTable("jobs").set({ demo: true }).where("id", "=", a.jobId).execute();
    await db().updateTable("jobs").set({ direct: true }).where("id", "=", b.jobId).execute();
    await collectOutcomes(); await rollupLibrary();
    const kept = await db().selectFrom("outcomes").select(["job_id", "in_library"]).where("field_id", "=", "QM").execute();
    expect(kept).toHaveLength(3);
    expect(kept.filter((k) => k.in_library)).toHaveLength(1);
    const lib = await libraryFor("QM", null, "GBP");
    expect(lib.cost).toMatchObject({ value: null, n: 1, thin: true });
    expect(librarySays(lib)).toBeNull();
  });
});

describe("outcomes.setAccountsConsent", () => {
  it("the business's own sales go in only while the owner says yes; a no takes them out of what was kept", async () => {
    // @spec Checklist 60, 72 · accounts only with the owner's consent switch
    const me = await company(), doer = await company();
    const j = await finished(me, doer, "PR", "150");
    const p = shows(await create({ title: "Bakery", jobIds: [j.jobId] }, { actor: me.actor })) as { id: string };
    await db().updateTable("jobs").set({ project_id: p.id }).where("id", "=", j.jobId).execute();
    await db().insertInto("project_estimates").values({ project_id: p.id, company_id: me.co.id, currency: "GBP", sales_per_month: 900, price_minor: "450", unit_cost_minor: "120" } as never).execute();

    expect(await accountsConsent(me.co.id)).toEqual({ accounts: false, at: null });
    expect((await setAccountsConsent({ accounts: true }, { actor: me.actor })).ok).toBe(true);
    expect((await accountsConsent(me.co.id)).accounts).toBe(true);
    await collectOutcomes();
    const kept = await db().selectFrom("outcomes").select("accounts").where("job_id", "=", j.jobId).executeTakeFirstOrThrow();
    expect(kept.accounts).toMatchObject({ salesPerMonth: 900, profitPerItemMinor: "330", estimate: true });

    expect((await setAccountsConsent({ accounts: false }, { actor: me.actor })).ok).toBe(true);
    expect((await db().selectFrom("outcomes").select("accounts").where("job_id", "=", j.jobId).executeTakeFirstOrThrow()).accounts).toBeNull();
    expect(await db().selectFrom("events").select("name").where("subject_id", "=", me.co.id).where("name", "=", "outcomes.accounts_consent_set").execute()).toHaveLength(2);
  });

  it("is the owner's alone: a manager is refused", async () => {
    // @spec Checklist 72 · the owner's consent
    const me = await company();
    const m = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: m.id, company_id: me.co.id, role: "manager" }).execute();
    expect((await setAccountsConsent({ accounts: true }, { actor: await actorFor(m.id, me.co.id, "manager") })).ok).toBe(false);
    expect((await accountsConsent(me.co.id)).accounts).toBe(false);
  });
});
