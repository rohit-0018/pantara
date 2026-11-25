// Entry to the Capital tab by two checks kept apart (client call 2026-11-24, 57:16; Pantara-Capital-Tab.pdf "Who can enter"; 0090):
// a raiser check to post raises, an investor check by region to read them, a UK statement that lapses after 12 months.
import { describe, it, expect } from "vitest";
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { trustOf } from "@/core/trust";
import { enqueue, runOnce } from "@/core/jobs";
import { startCheck } from "../acts/start";
import { recordResult } from "../acts/record";
import { attachDocument } from "../acts/documents";
import { investorProofProblem, lapsesAt } from "../capital";
import "../jobs";
import { recordFor } from "@/modules/records/queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const PDF = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.from("cap table and financials"), Buffer.alloc(64, 2)]);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000);

async function company(o: { kind?: "individual"; person?: boolean; entity?: boolean } = {}) {
  const p = await makePerson(); const co = await makeCompany(p.id);
  if (o.kind) await db().updateTable("companies").set({ kind: o.kind }).where("id", "=", co.id).execute();
  if (o.person !== false) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  if (o.entity) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), company_id: co.id, kind: "entity", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const op = async () => actorFor((await makePerson({ operator: true })).id);
const started = (o: { ok: boolean; shows?: unknown }) => { if (!o.ok) throw new Error(JSON.stringify(o)); return (o.shows as { checkId: string }).checkId; };

describe("the investor check by region", () => {
  it("rules: each region's routes, the US minimums for a person and a company, a UK statement of the last 12 months", () => {
    const base = { country: null, statementAt: new Date(), minInvestmentMinor: null, minInvestmentCurrency: null };
    expect(investorProofProblem({ ...base, region: null, basis: null }, false)).toMatch(/region/);
    expect(investorProofProblem({ ...base, region: "UK", basis: "us_verified" }, false)).toMatch(/not a UK route/);
    expect(investorProofProblem({ ...base, region: "US", basis: "us_verified" }, false)).toBeNull();
    expect(investorProofProblem({ ...base, region: "US", basis: "us_min_investment", minInvestmentMinor: 200_000_00n, minInvestmentCurrency: "USD" }, true)).toBeNull();
    expect(investorProofProblem({ ...base, region: "US", basis: "us_min_investment", minInvestmentMinor: 200_000_00n, minInvestmentCurrency: "USD" }, false)).toMatch(/\$1,000,000 for a company/);
    expect(investorProofProblem({ ...base, region: "UK", basis: "uk_hnw", statementAt: daysAgo(400) }, false)).toMatch(/more than 12 months/);
    expect(investorProofProblem({ ...base, region: "EU", basis: "eu_national" }, false)).toMatch(/which EU country/);
    expect(investorProofProblem({ ...base, region: "EU", basis: "eu_national", country: "DE" }, false)).toBeNull();
    expect(investorProofProblem({ ...base, region: "EU", basis: "eu_national", country: "GB" }, false)).toMatch(/not in the EU/);
    expect(lapsesAt({ region: "UK", statementAt: new Date("2028-02-29T00:00:00Z") })!.toISOString().slice(0, 10)).toBe("2029-02-28");
    expect(lapsesAt({ region: "US", statementAt: new Date() })).toBeNull();
  });

  it("passes only with an identity on the account and a proof; a UK one lapses 12 months on, is told a month before, and then reads no raise", async () => {
    // @spec Pantara-Capital-Tab.pdf "Who can enter: Investors"
    const noId = await company({ person: false });
    const a = started(await startCheck({ kind: "investor", region: "UK", basis: "uk_hnw", statementAt: iso(new Date()) }, { actor: noId.actor }));
    expect(await recordResult({ checkId: a, result: "passed" }, { actor: await op() })).toMatchObject({ ok: false, code: "investor-not-ready", says: expect.stringMatching(/identity check/) });

    const { co, actor } = await company();
    const signed = daysAgo(350);
    const id = started(await startCheck({ kind: "investor", country: "GB", basis: "uk_hnw", statementAt: iso(signed) }, { actor }));
    expect((await db().selectFrom("identity_checks").select(["region", "basis"]).where("id", "=", id).executeTakeFirstOrThrow())).toEqual({ region: "UK", basis: "uk_hnw" });
    expect((await recordResult({ checkId: id, result: "passed" }, { actor: await op() })).ok).toBe(true);
    const row = await db().selectFrom("identity_checks").select(["expires_at", "state"]).where("id", "=", id).executeTakeFirstOrThrow();
    expect(iso(row.expires_at!)).toBe(iso(lapsesAt({ region: "UK", statementAt: new Date(`${iso(signed)}T00:00:00Z`) })!));
    expect((await trustOf(db(), null, co.id)).investorPassed).toBe(true);

    // within the month before: told once, and a renewal may be started while the old one still counts
    await enqueue("verification.lapse"); await runOnce(10_000, "test"); await enqueue("verification.lapse"); await runOnce(10_000, "test");
    const told = await db().selectFrom("notifications").select("title").where("kind", "=", "identity.lapsing").where("company_id", "=", co.id).execute();
    expect(told).toHaveLength(1);
    const renewal = started(await startCheck({ kind: "investor", region: "UK", basis: "uk_hnw", statementAt: iso(new Date()) }, { actor }));
    expect((await trustOf(db(), null, co.id)).investorPassed).toBe(true);

    // the day it lapses: out of sight at once, marked expired by the job, and told
    await db().updateTable("identity_checks").set({ expires_at: daysAgo(1) }).where("id", "=", id).execute();
    expect((await trustOf(db(), null, co.id)).investorPassed).toBe(false);
    await enqueue("verification.lapse"); await runOnce(10_000, "test");
    expect((await db().selectFrom("identity_checks").select("state").where("id", "=", id).executeTakeFirstOrThrow()).state).toBe("expired");
    expect(await db().selectFrom("notifications").select("id").where("kind", "=", "identity.lapsed").where("company_id", "=", co.id).execute()).toHaveLength(1);

    // the renewal passes and counts
    expect((await recordResult({ checkId: renewal, result: "passed" }, { actor: await op() })).ok).toBe(true);
    expect((await trustOf(db(), null, co.id)).investorPassed).toBe(true);
  });

  it("a renewal that passes while the old pass still counts replaces it, so only one is reminded", async () => {
    const { co, actor } = await company();
    const first = started(await startCheck({ kind: "investor", region: "UK", basis: "uk_hnw", statementAt: iso(daysAgo(345)) }, { actor }));
    await recordResult({ checkId: first, result: "passed" }, { actor: await op() });
    expect(await startCheck({ kind: "investor" }, { actor: await actorFor((await company()).p.id) })).toMatchObject({ ok: false }); // no company, no investor check
    const second = started(await startCheck({ kind: "investor", region: "UK", basis: "uk_sophisticated", statementAt: iso(new Date()) }, { actor }));
    await recordResult({ checkId: second, result: "passed" }, { actor: await op() });
    const rows = await db().selectFrom("identity_checks").select(["id", "state"]).where("company_id", "=", co.id).where("kind", "=", "investor").execute();
    expect(Object.fromEntries(rows.map((r) => [r.id, r.state]))).toEqual({ [first]: "expired", [second]: "passed" });
  });

  it("a passed US check that does not lapse cannot be started again", async () => {
    const { actor } = await company();
    const id = started(await startCheck({ kind: "investor", region: "US", basis: "us_verified" }, { actor }));
    await recordResult({ checkId: id, result: "passed" }, { actor: await op() });
    expect(await startCheck({ kind: "investor", region: "US", basis: "us_verified" }, { actor })).toMatchObject({ ok: false, code: "already-passed" });
    expect(await startCheck({ kind: "investor", country: "BR" }, { actor })).toMatchObject({ ok: false, code: "region" });
    expect(await startCheck({ kind: "person", region: "UK" }, { actor })).toMatchObject({ ok: false, code: "not-capital" });
  });
});

describe("the raiser check", () => {
  it("is a company's: an individual's account cannot raise", async () => {
    const solo = await company({ kind: "individual" });
    expect(await startCheck({ kind: "raiser" }, { actor: solo.actor })).toMatchObject({ ok: false, code: "solo-raiser" });
  });

  it("passes on a verified company, the founder's identity, the documents read and a listable country; then it posts raises, investing is separate", async () => {
    // @spec Pantara-Capital-Tab.pdf "Who can enter: Raisers"
    const unverified = await company();
    const u = started(await startCheck({ kind: "raiser", country: "GB" }, { actor: unverified.actor }));
    expect(await recordResult({ checkId: u, result: "passed", documentsChecked: true }, { actor: await op() })).toMatchObject({ ok: false, says: expect.stringMatching(/company check/) });

    const { co, actor } = await company({ entity: true });
    const id = started(await startCheck({ kind: "raiser", country: "BR" }, { actor }));
    const o = await op();
    expect(await recordResult({ checkId: id, result: "passed", documentsChecked: true }, { actor: o })).toMatchObject({ ok: false, says: expect.stringMatching(/cannot list a company based in BR/) });
    expect(await recordResult({ checkId: id, result: "passed", country: "GB", documentsChecked: true }, { actor: o })).toMatchObject({ ok: false, says: expect.stringMatching(/No documents/) });
    expect((await attachDocument({ checkId: id, label: "Cap table", file: PDF }, { actor })).ok).toBe(true);
    expect(await recordResult({ checkId: id, result: "passed", country: "GB" }, { actor: o })).toMatchObject({ ok: false, says: expect.stringMatching(/barred/) });
    expect((await recordResult({ checkId: id, result: "passed", country: "GB", documentsChecked: true }, { actor: o })).ok).toBe(true);
    const t = await trustOf(db(), null, co.id);
    expect(t).toMatchObject({ raiserPassed: true, investorPassed: false });
    expect(await db().selectFrom("identity_checks").select(sql<string>`country`.as("c")).where("id", "=", id).executeTakeFirstOrThrow()).toEqual({ c: "GB" });
  });
});

describe("the accredited raiser badge (Capital Tab \"Badges\")", () => {
  it("is earned by an accepted raiser whose closed raise is shown by its filing, and is read on the record", async () => {
    // @spec Pantara-Capital-Tab.pdf "The accredited raiser badge"
    const { co, actor } = await company({ entity: true });
    expect(await startCheck({ kind: "raise_closed" }, { actor })).toMatchObject({ ok: false, code: "not-a-raiser" });
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), company_id: co.id, kind: "raiser", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const id = started(await startCheck({ kind: "raise_closed", note: "Seed round closed in March" }, { actor }));
    const o = await op();
    expect(await recordResult({ checkId: id, result: "passed" }, { actor: o })).toMatchObject({ ok: false, code: "no-proof" });
    expect((await attachDocument({ checkId: id, label: "SH01 return of allotment", file: PDF }, { actor })).ok).toBe(true);
    expect((await recordResult({ checkId: id, result: "passed" }, { actor: o })).ok).toBe(true);
    const handle = (await db().selectFrom("companies").select("handle").where("id", "=", co.id).executeTakeFirstOrThrow()).handle;
    expect((await recordFor(handle, actor))!.badges).toEqual({ accreditedRaiser: true, investor: null });
  });
});
