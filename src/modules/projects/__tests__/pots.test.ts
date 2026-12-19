// Budget pots (Checklist items 9, 11-15, 45): the sums, pure; then the acts and the reads on a real database.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { takeRate } from "@/core/money";
import { post } from "@/modules/jobs/acts/post";
import { create } from "../acts/project";
import { setPot, removePot, undoPotChange, setManagerLimit } from "../acts/pots";
import { potsOf } from "../pot-queries";
import { warnPots } from "../events";
import { potFigures, jobUse, fitsPot, type PotJob } from "../pots";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const now = new Date("2026-12-14T12:00:00Z");
const j = (price: bigint, o: Partial<PotJob> = {}): PotJob => ({ price, currency: "GBP", state: "open", postedAt: new Date("2026-12-02T10:00:00Z"), hold: null, ...o });
const month = { sizeMinor: 30000n, currency: "GBP", period: "month" as const, carryOver: false, createdAt: new Date("2026-10-01T00:00:00Z") };

describe("a pot's sums", () => {
  it("counts a job from posting at its price plus Pantara's fee, then as held and spent from the rail's own amount", () => {
    // @spec Checklist 11, 45.2, 45.6 · the fee is charged at posting; a pot counts the full price the buyer pays
    expect(jobUse(j(10000n))).toEqual({ col: "committed", amount: 10000n + takeRate(10000n) });
    expect(jobUse(j(10000n, { state: "accepted", hold: { state: "held", amount: 11200n } }))).toEqual({ col: "held", amount: 11200n });
    expect(jobUse(j(10000n, { state: "paid", hold: { state: "released", amount: 11200n } }))).toEqual({ col: "spent", amount: 11200n });
    expect(jobUse(j(10000n, { state: "withdrawn" }))).toBeNull();
    expect(jobUse(j(10000n, { hold: { state: "refunded", amount: 11200n } }))).toBeNull();
  });
  it("a monthly pot counts this month's jobs, warns at 80%, and carries nothing over unless switched on", () => {
    // @spec Checklist 13, 45.1, 45.4 · monthly or one-off; a warning at 80%; no carry-over by default
    const jobs = [j(10000n), j(10000n), j(5000n, { postedAt: new Date("2026-11-20T10:00:00Z") })];
    const f = potFigures(month, jobs, now);
    expect(f).toMatchObject({ committed: 22400n, used: 22400n, left: 7600n, carried: 0n, warn: false, over: false });
    expect(potFigures(month, [...jobs, j(2000n)], now).warn).toBe(true); // 22400 + 2500 = 24900 of 30000: 83%
    // switched on: October and November's 60000 less November's 5600 (5000 + its fee) carries over
    expect(potFigures({ ...month, carryOver: true }, jobs, now)).toMatchObject({ carried: 54400n, left: 30000n + 54400n - 22400n });
    expect(potFigures({ ...month, period: "once" }, jobs, now).used).toBe(22400n + 5000n + takeRate(5000n));
    expect(potFigures(month, [j(10000n, { currency: "EUR" })], now)).toMatchObject({ used: 0n, otherCurrency: 1 });
  });
  it("lets Pantara AI start an item only under the per-item limit and inside what is left; at 0 it always asks", () => {
    // @spec Checklist 10, 12, 45.3 · the approval limit is zero until the owner sets one
    const pot = { ...month, askAboveMinor: 0n };
    expect(fitsPot(pot, { left: 30000n }, 1000n)).toMatchObject({ ok: false, why: expect.stringContaining("asks before every spend") });
    expect(fitsPot({ ...pot, askAboveMinor: 6000n }, { left: 30000n }, 5000n)).toEqual({ ok: true }); // 5000 + 600 fee
    expect(fitsPot({ ...pot, askAboveMinor: 6000n }, { left: 30000n }, 5500n).ok).toBe(false); // 5500 + 660 is above 6000
    expect(fitsPot({ ...pot, askAboveMinor: 6000n }, { left: 3000n }, 3000n).ok).toBe(false); // 3000 + 500 does not fit in what is left
  });
});

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Me = Awaited<ReturnType<typeof company>>;
const job = async (me: Me, title: string) =>
  shows(await post({ title, description: "", fieldId: "PR", price: "100", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: me.actor })) as { jobId: string; code: string };
async function project(me: Me, jobIds: string[]) { return shows(await create({ title: "Cafe in Leeds", jobIds }, { actor: me.actor })) as { id: string; code: string }; }
const pot = (projectId: string, o: Record<string, unknown> = {}) => ({ projectId, name: "Marketing", sizeMinor: 30000n, currency: "GBP" as const, period: "month" as const, carryOver: false, askAboveMinor: 0n, ...o });

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("projects.setPot and the pots read", () => {
  it("a plan's pot counts its plan's jobs and credits; the rest pot counts the project's other jobs; the page shows the total", async () => {
    // @spec Checklist 14, 45.5 · one pot per plan or area inside one project; each shows the credits its plan used
    const me = await company();
    const a = await job(me, "Logo"), b = await job(me, "Fit-out");
    const p = await project(me, [a.jobId, b.jobId]);
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: me.co.id, person_id: me.p.id, objective: "Brand", project_id: p.id, rows: JSON.stringify([{ seq: 1, title: "Logo", postedJobId: a.jobId }]) }).execute();
    await db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: me.co.id, person_id: me.p.id, plan_id: planId, seq: 2, kind: "text", title: "Menu copy", state: "done", credits: 25, finished_at: new Date() }).execute();
    expect((await setPot(pot(p.id, { planId, name: "Brand" }), { actor: me.actor })).ok).toBe(true);
    expect((await setPot(pot(p.id, { name: "Everything else", sizeMinor: 50000n, period: "once" }), { actor: me.actor })).ok).toBe(true);
    expect(await setPot(pot(p.id, { name: "Again" }), { actor: me.actor })).toMatchObject({ ok: false, code: "exists" }); // one rest pot
    const r = (await potsOf(p.id, me.actor))!;
    const price = BigInt((await db().selectFrom("jobs").select("price").where("id", "=", a.jobId).executeTakeFirstOrThrow()).price), one = price + takeRate(price);
    expect(r.pots.map((x) => [x.name, x.figures.committed, x.credits])).toEqual([["Brand", one, 25], ["Everything else", one, 0]]);
    expect(r.total.GBP).toEqual({ size: 80000n, used: 2n * one, left: 80000n - 2n * one });
    expect(r.free).toEqual([]);
    const other = await company();
    expect(await potsOf(p.id, other.actor)).toBeNull(); // another company never reads them
    expect(await setPot(pot(p.id), { actor: other.actor })).toMatchObject({ ok: false });
  });

  it("an owner sets anything; a manager only up to what the owner allows; a viewer cannot", async () => {
    // @spec Checklist 15 · the owner, and managers within the owner's limits; members, viewers and invited companies cannot
    const me = await company();
    const p = await project(me, []);
    const m = await makePerson(), v = await makePerson();
    await db().insertInto("memberships").values([{ id: uuidv7(), person_id: m.id, company_id: me.co.id, role: "manager" }, { id: uuidv7(), person_id: v.id, company_id: me.co.id, role: "viewer" }] as never).execute();
    const manager = await actorFor(m.id, me.co.id, "manager"), viewer = await actorFor(v.id, me.co.id, "viewer");
    expect(await setPot(pot(p.id, { sizeMinor: 10000n }), { actor: manager })).toMatchObject({ ok: false, code: "manager-limit" });
    expect(await setManagerLimit({ minor: 20000n, currency: "GBP" }, { actor: manager })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await setManagerLimit({ minor: 20000n, currency: "GBP" }, { actor: me.actor })).ok).toBe(true);
    expect(await setPot(pot(p.id, { sizeMinor: 25000n }), { actor: manager })).toMatchObject({ ok: false, code: "manager-limit" });
    expect((await setPot(pot(p.id, { sizeMinor: 15000n, askAboveMinor: 5000n }), { actor: manager })).ok).toBe(true);
    expect((await setPot(pot(p.id, { sizeMinor: 9000000n }), { actor: viewer })).ok).toBe(false);
    expect(await setPot(pot(p.id, { sizeMinor: 1000n, askAboveMinor: 5000n }), { actor: me.actor })).toMatchObject({ ok: false, code: "invalid" });
  });

  it("every change is on the project's record with who made it, and the owner can undo it", async () => {
    // @spec Checklist 15 · the owner sees every change in Activity and can undo it
    const me = await company();
    const p = await project(me, []);
    const made = shows(await setPot(pot(p.id), { actor: me.actor })) as { potId: string };
    expect((await setPot(pot(p.id, { potId: made.potId, sizeMinor: 90000n }), { actor: me.actor })).ok).toBe(true);
    let r = (await potsOf(p.id, me.actor))!;
    expect(r.pots[0]!.figures.size).toBe(90000n);
    expect(r.changes.map((c) => c.says)).toEqual(["Changed the pot “Marketing”", "Set up the pot “Marketing”"]);
    expect(await undoPotChange({ projectId: p.id, eventId: r.changes[1]!.id }, { actor: me.actor })).toMatchObject({ ok: false, code: "stale" }); // newest first
    expect((await undoPotChange({ projectId: p.id, eventId: r.changes[0]!.id }, { actor: me.actor })).ok).toBe(true);
    r = (await potsOf(p.id, me.actor))!;
    expect(r.pots[0]!.figures.size).toBe(30000n);
    expect(r.changes.find((c) => c.says.startsWith("Changed"))!.undone).toBe(true);
    expect((await removePot({ potId: made.potId }, { actor: me.actor })).ok).toBe(true);
    const removal = (await potsOf(p.id, me.actor))!.changes[0]!;
    expect((await undoPotChange({ projectId: p.id, eventId: removal.id }, { actor: me.actor })).ok).toBe(true);
    expect((await potsOf(p.id, me.actor))!.pots.map((x) => x.name)).toEqual(["Marketing"]); // back again
    const words = await db().selectFrom("events").select("name").where("subject_id", "=", p.id).where("name", "like", "pot.%").execute();
    expect(words.length).toBe(5);
  });

  it("counts money paid on top of a hold as held, then spent, and leaves out what went back (QA 15 Dec Q15-5)", async () => {
    // @spec Checklist 11, 14.2 · a pot counts the full price the buyer pays, extras paid in on top too
    const me = await company();
    const a = await job(me, "Audit");
    const p = await project(me, [a.jobId]);
    await setPot(pot(p.id, { name: "Rest", sizeMinor: 50000n, period: "once" }), { actor: me.actor });
    const holdId = uuidv7(), extra = (state: string) => ({ id: uuidv7(), hold_id: holdId, job_id: a.jobId, kind: "bonus", price_minor: 5000n, fee_minor: 600n, amount: 5600n, currency: "GBP", rail: "stripe", state, created_by: me.p.id });
    await db().insertInto("holds").values({ id: holdId, job_id: a.jobId, payer_company_id: me.co.id, amount: 11200n, fee_held_minor: 1200n, currency: "GBP", rail: "stripe", state: "held" } as never).execute();
    await db().insertInto("hold_extras").values([extra("held"), extra("refunded"), extra("cancelled")] as never).execute();
    expect((await potsOf(p.id, me.actor))!.pots[0]!.figures).toMatchObject({ held: 16800n, spent: 0n });
    await db().updateTable("holds").set({ state: "released" }).where("id", "=", holdId).execute();
    await db().updateTable("hold_extras").set({ state: "released" }).where("hold_id", "=", holdId).where("state", "=", "held").execute();
    expect((await potsOf(p.id, me.actor))!.pots[0]!.figures).toMatchObject({ held: 0n, spent: 16800n, left: 50000n - 16800n });
  });

  it("counts a split hold on a job ended after approval as spent, net of what came back (QA 18 Dec E-MON2)", async () => {
    // @spec Checklist 11, 45.6 · the fee counts against the pot; a pot counts the full price the buyer pays
    const me = await company();
    const a = await job(me, "Audit");
    const p = await project(me, [a.jobId]);
    await setPot(pot(p.id, { name: "Rest", sizeMinor: 50000n, period: "once" }), { actor: me.actor });
    await db().updateTable("jobs").set({ state: "withdrawn" }).where("id", "=", a.jobId).execute();
    await db().insertInto("holds").values({ id: uuidv7(), job_id: a.jobId, payer_company_id: me.co.id, amount: 11200n, fee_held_minor: 1200n, payee_minor: 5000n, fee_minor: 1000n, currency: "GBP", rail: "stripe", state: "split" } as never).execute();
    expect((await potsOf(p.id, me.actor))!.pots[0]!.figures).toMatchObject({ held: 0n, spent: 6000n, left: 44000n });
  });

  it("warns the owner once when a pot reaches 80%, and again only in a new period", async () => {
    // @spec Checklist 45.4 · a warning shows at 80%
    const me = await company();
    const a = await job(me, "Logo"), b = await job(me, "Menu");
    const p = await project(me, [a.jobId, b.jobId]);
    const price = BigInt((await db().selectFrom("jobs").select("price").where("id", "=", a.jobId).executeTakeFirstOrThrow()).price), used = 2n * (price + takeRate(price));
    expect((await setPot(pot(p.id, { sizeMinor: (used * 10n) / 9n }), { actor: me.actor })).ok).toBe(true); // 90% used
    await db().transaction().execute((tx) => warnPots(tx, p.id));
    await db().transaction().execute((tx) => warnPots(tx, p.id));
    const told = await db().selectFrom("notifications").select(["title"]).where("company_id", "=", me.co.id).where("kind", "=", "pot.warning").execute();
    expect(told.map((n) => n.title)).toEqual(["Marketing is at 90%"]);
    expect((await potsOf(p.id, me.actor))!.pots[0]!.figures.warn).toBe(true);
  });

  it("warns when the owner lowers a pot past 80%, with nothing posted (QA 15 Dec Q15-12)", async () => {
    // @spec Checklist 45.4 · a warning shows at 80%
    const me = await company();
    const a = await job(me, "Logo");
    const p = await project(me, [a.jobId]);
    const price = BigInt((await db().selectFrom("jobs").select("price").where("id", "=", a.jobId).executeTakeFirstOrThrow()).price), used = price + takeRate(price);
    const made = shows(await setPot(pot(p.id, { sizeMinor: used * 10n }), { actor: me.actor })) as { potId: string };
    const told = () => db().selectFrom("notifications").select("title").where("company_id", "=", me.co.id).where("kind", "=", "pot.warning").execute();
    expect(await told()).toEqual([]);
    expect((await setPot(pot(p.id, { potId: made.potId, sizeMinor: (used * 10n) / 9n }), { actor: me.actor })).ok).toBe(true);
    expect((await told()).map((n) => n.title)).toEqual(["Marketing is at 90%"]);
  });

  it("a save that changes nothing is no change, and a re-save never warns twice (QA 15 Dec R-12)", async () => {
    // @spec Checklist 15, 45.4 · every change is on the record; a warning once a period
    const me = await company();
    const a = await job(me, "Logo");
    const p = await project(me, [a.jobId]);
    const price = BigInt((await db().selectFrom("jobs").select("price").where("id", "=", a.jobId).executeTakeFirstOrThrow()).price), used = price + takeRate(price);
    const at90 = pot(p.id, { sizeMinor: (used * 10n) / 9n });
    const made = shows(await setPot(at90, { actor: me.actor })) as { potId: string };
    expect((await setPot({ ...at90, potId: made.potId }, { actor: me.actor })).ok).toBe(true);
    expect((await setPot({ ...at90, potId: made.potId }, { actor: me.actor })).ok).toBe(true);
    expect((await setPot({ ...at90, potId: made.potId, name: "Brand" }, { actor: me.actor })).ok).toBe(true); // a new name moves nothing used
    const told = await db().selectFrom("notifications").select("title").where("company_id", "=", me.co.id).where("kind", "=", "pot.warning").execute();
    expect(told.map((n) => n.title)).toEqual(["Marketing is at 90%"]);
    const set = await db().selectFrom("events").select("id").where("subject_id", "=", p.id).where("name", "=", "pot.set").execute();
    expect(set).toHaveLength(2); // set up, then renamed; the two same saves wrote nothing
    expect((await potsOf(p.id, me.actor))!.changes.map((c) => [c.says, c.who])).toEqual([["Changed the pot “Brand”", `Company ${me.co.handle}`], ["Set up the pot “Marketing”", `Company ${me.co.handle}`]]);
  });
});

describe("a suggested pot", () => {
  async function suggested() {
    const me = await company();
    const p = await project(me, []);
    const potId = uuidv7();
    await db().insertInto("project_pots").values({ id: potId, project_id: p.id, company_id: me.co.id, name: "Marketing", size_minor: "30000", currency: "GBP", period: "month", carry_over: false, ask_above_minor: "0", suggested: true }).execute();
    const isSuggested = async () => (await db().selectFrom("project_pots").select("suggested").where("id", "=", potId).executeTakeFirstOrThrow()).suggested;
    const lastEvent = async (name: string) => (await db().selectFrom("events").select("id").where("subject_id", "=", p.id).where("name", "=", name).orderBy("id", "desc").executeTakeFirstOrThrow()).id;
    return { me, p, potId, isSuggested, lastEvent };
  }

  it("removed then undone comes back suggested (QA 17 Dec E1)", async () => {
    // @spec Checklist 31 · a suggested pot counts for nothing until the owner keeps it
    const { me, p, potId, isSuggested, lastEvent } = await suggested();
    expect((await removePot({ potId }, { actor: me.actor })).ok).toBe(true);
    expect((await undoPotChange({ projectId: p.id, eventId: await lastEvent("pot.removed") }, { actor: me.actor })).ok).toBe(true);
    expect(await isSuggested()).toBe(true);
  });

  it("saved changed then undone is suggested again (QA 17 Dec E2)", async () => {
    // @spec Checklist 31 · saving it changed keeps it; Undo puts it back as it was
    const { me, p, potId, isSuggested, lastEvent } = await suggested();
    expect((await setPot(pot(p.id, { potId, name: "Brand" }), { actor: me.actor })).ok).toBe(true);
    expect(await isSuggested()).toBe(false);
    expect((await undoPotChange({ projectId: p.id, eventId: await lastEvent("pot.set") }, { actor: me.actor })).ok).toBe(true);
    expect(await isSuggested()).toBe(true);
  });
});
