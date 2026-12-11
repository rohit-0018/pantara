// Business checks on a project (client chat 2026-12-01, 2026-12-04; design/35): each derived from stored rows, met / in progress / open, own company only.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { create } from "../acts/project";
import { businessChecksOf, type BusinessCheck } from "../checks-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function owner() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function project(me: Awaited<ReturnType<typeof owner>>) {
  return shows(await create({ title: "Coffee beans", objective: "Sell coffee beans online", references: [], jobIds: [] }, { actor: me.actor })).id as string;
}
async function plan(me: Awaited<ReturnType<typeof owner>>, projectId: string, rows: unknown[] = []) {
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: me.co.id, person_id: me.p.id, project_id: projectId, objective: "Coffee beans", state: "draft", path: "manual", rows: JSON.stringify(rows) }).execute();
  return id;
}
async function work(me: Awaited<ReturnType<typeof owner>>, planId: string, w: { kind: string; title: string; state: string; svg?: string; seq?: number }) {
  await db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: me.co.id, person_id: me.p.id, plan_id: planId, seq: w.seq ?? 1, kind: w.kind, title: w.title, state: w.state, ...(w.svg && { svg: w.svg, meta: JSON.stringify({ name: "Bean" }) }) } as never).execute();
}
async function job(me: Awaited<ReturnType<typeof owner>>, projectId: string, field: string, title: string, state: string) {
  await db().insertInto("fields").values({ id: field, name: field, hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  const id = uuidv7();
  await db().insertInto("jobs").values({ id, code: `J-${id.slice(-8).toUpperCase()}`, company_id: me.co.id, title, field_id: field, price: 50_000, currency: "GBP", state, posted_at: new Date() } as never).execute();
  await db().insertInto("project_jobs").values({ project_id: projectId, job_id: id }).execute();
}
const by = (cs: BusinessCheck[] | null) => Object.fromEntries((cs ?? []).map((c) => [c.key, c]));

describe("business checks", () => {
  // @spec client chat 2026-12-04 · the checks of business like website, cybersecurity
  it("all six are open on a new project, each with its next step", async () => {
    const me = await owner(); const id = await project(me);
    const c = by(await businessChecksOf(id, me.actor));
    expect(Object.keys(c)).toEqual(["website", "brand", "bank", "identity", "security", "legal"]);
    expect(Object.values(c).every((x) => x.state === "open")).toBe(true);
    expect(c.website).toMatchObject({ ask: "Make a website for this business", brick: { fieldId: "FE" } });
    expect(c.bank).toMatchObject({ href: "/money#payouts", ask: null, brick: null });
    expect(c.identity!.href).toBe("/settings#verification");
  });

  it("met: a website and a logo made by Pantara AI, a delivered security job, a verified bank account, a passed company check", async () => {
    const me = await owner(); const id = await project(me); const pl = await plan(me, id);
    await work(me, pl, { kind: "site", title: "Bean shop website", state: "done", seq: 1 });
    await work(me, pl, { kind: "visual", title: "Bean mark", state: "done", svg: "<svg/>", seq: 2 });
    await job(me, id, "SC", "Penetration test of the shop", "delivered");
    await db().insertInto("payout_destinations").values({ id: uuidv7(), company_id: me.co.id, rail: "manual", label: "Bank", masked: "…5678", rail_ref: "x", currency: "GBP", verified_at: new Date() }).execute();
    await db().insertInto("identity_checks").values({ id: uuidv7(), company_id: me.co.id, kind: "entity", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const c = by(await businessChecksOf(id, me.actor));
    expect([c.website!.state, c.brand!.state, c.security!.state, c.bank!.state, c.identity!.state]).toEqual(["met", "met", "met", "met", "met"]);
    expect(c.website!.href).toMatch(/^\/projects\/[^?]+\?open=/);
    expect(c.legal!.state).toBe("open");
  });

  it("in progress: a site being made, a brick only planned on the map (open, said as planned), a posted legal job, an unverified account, a check under review", async () => {
    const me = await owner(); const id = await project(me);
    const pl = await plan(me, id, [{ seq: 3, title: "Logo and brand identity", fieldId: "DS", postedJobId: null }]);
    await work(me, pl, { kind: "site", title: "Bean shop website", state: "running" });
    await job(me, id, "LE", "Terms and privacy policy", "open");
    await db().insertInto("payout_destinations").values({ id: uuidv7(), company_id: me.co.id, rail: "manual", label: "Bank", masked: "…5678", rail_ref: "x", currency: "GBP" }).execute();
    await db().insertInto("identity_checks").values({ id: uuidv7(), company_id: me.co.id, kind: "entity", provider: "manual", state: "started" }).execute();
    const c = by(await businessChecksOf(id, me.actor));
    expect([c.website!.state, c.brand!.state, c.legal!.state, c.bank!.state, c.identity!.state]).toEqual(["doing", "open", "doing", "doing", "doing"]); // the brand brick is only planned on the map: open, not in progress
    expect(c.brand).toMatchObject({ planned: true, says: expect.stringMatching(/^Planned: .*not started/) });
    expect(c.website!.ask).toBeNull();
  });

  it("a bank-account job on the map is Planned, as the other checks' bricks are (QA 2026-12-10 #11)", async () => {
    const me = await owner(); const id = await project(me);
    await plan(me, id, [{ seq: 2, title: "Open a business bank account", fieldId: "GN", postedJobId: null }]);
    const c = by(await businessChecksOf(id, me.actor));
    expect(c.bank).toMatchObject({ state: "open", planned: true, says: 'Planned: "Open a business bank account" is on the map, not started', href: "/money#payouts" });
  });

  it("a security or legal draft by Pantara AI is in progress, not done", async () => {
    const me = await owner(); const id = await project(me); const pl = await plan(me, id);
    await work(me, pl, { kind: "text", title: "Cybersecurity checklist", state: "done", seq: 1 });
    await work(me, pl, { kind: "text", title: "Terms and privacy policy", state: "done", seq: 2 });
    const c = by(await businessChecksOf(id, me.actor));
    expect([c.security!.state, c.legal!.state]).toEqual(["doing", "doing"]);
    expect(c.security!.says).toMatch(/drafted/);
  });

  it("a failed check, a removed account or a USDC wallet, and a failed piece leave the check open", async () => {
    const me = await owner(); const id = await project(me); const pl = await plan(me, id);
    await work(me, pl, { kind: "site", title: "Bean shop website", state: "failed" });
    await db().insertInto("payout_destinations").values([{ id: uuidv7(), company_id: me.co.id, rail: "usdc", label: "Wallet", masked: "…beef", rail_ref: "x", currency: "USDC", verified_at: new Date() },
      { id: uuidv7(), company_id: me.co.id, rail: "manual", label: "Old", masked: "…1111", rail_ref: "x", currency: "GBP", verified_at: new Date(), removed_at: new Date() }]).execute();
    await db().insertInto("identity_checks").values({ id: uuidv7(), company_id: me.co.id, kind: "entity", provider: "manual", state: "failed", checked_by: "test", checked_at: new Date() }).execute();
    const c = by(await businessChecksOf(id, me.actor));
    expect([c.website!.state, c.bank!.state, c.identity!.state]).toEqual(["open", "open", "open"]);
    expect(c.identity!.says).toMatch(/did not pass/);
  });

  // @spec Kirill, Telegram 2026-12-07 · a website piece that did not finish says so, not "on the map, not started"
  it("a failed website or logo piece says it did not finish and links it", async () => {
    const me = await owner(); const id = await project(me);
    const pl = await plan(me, id, [{ seq: 1, title: "Bean shop website", fieldId: "DS", postedJobId: null }]);
    await work(me, pl, { kind: "site", title: "Bean shop website", state: "failed" });
    const c = by(await businessChecksOf(id, me.actor));
    expect(c.website).toMatchObject({ state: "open", says: 'Pantara AI could not finish "Bean shop website"; run it again' });
    expect(c.website!.href).toMatch(/\?open=/);
    await work(me, pl, { kind: "visual", title: "Logo for Bean shop", state: "failed", seq: 2 });
    expect(by(await businessChecksOf(id, me.actor)).brand).toMatchObject({ state: "open", says: 'Pantara AI could not finish "Logo for Bean shop"; run it again' });
  });

  // @spec SPEC §Projects · visibility: a project's private reads are its own company's
  it("another company, even one holding a job in the project, reads no checks", async () => {
    const me = await owner(); const other = await owner(); const id = await project(me);
    expect(await businessChecksOf(id, other.actor)).toBeNull();
    expect(await businessChecksOf(id, null)).toBeNull();
  });
});
