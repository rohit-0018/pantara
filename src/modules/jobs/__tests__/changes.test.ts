// A taken job's terms changed by both sides (Checklist items 14-15): either side asks, the other agrees or declines, one ask at a time;
// an agreed price re-prices a hold not paid in yet with its fee worked out again; held money, or a payment on its way, keeps the price;
// nothing changes once the work is handed in; every change reads on the job's record and its invoice.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { takeRate } from "@/core/money";
import "@/modules/money/events";
import { post } from "../acts/post";
import { deliver } from "../acts/move";
import { askChange, decideChange, withdrawChange } from "../acts/changes";
import { jobChangesOf, agreedChangesOf } from "../change-queries";
import { fundHold, confirmReceipt } from "@/modules/money/acts/fund";
import { holdForJob } from "@/modules/money/queries";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
const inDays = (n: number) => new Date(Date.now() + n * 86400_000);
async function company() {
  const p = await makePerson();
  const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function taken() {
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
  const poster = await company(); const holder = await company();
  const out = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "100000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Indexer runs" }, { text: "Docs written" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor })) as { jobId: string; code: string };
  const a = await acceptNow({ jobId: out.jobId }, { actor: holder.actor });
  if (!a.ok) throw new Error(a.says);
  return { poster, holder, ...out };
}
const jobRow = (id: string) => db().selectFrom("jobs").select(["price", "deadline", "criteria", "state"]).where("id", "=", id).executeTakeFirstOrThrow();
const changeId = (o: unknown) => (shows(o as never) as { changeId: string }).changeId;

describe("changing a taken job's terms (Checklist 14)", () => {
  it("one side asks, the other agrees: the price, deadline and checklist change, the unpaid hold is re-priced with its fee, ticks on changed items go", async () => {
    // @spec Checklist 14, 14.1 · either side asks; Pantara's fee is worked out again on the new total
    const t = await taken();
    await db().insertInto("criterion_ticks").values([{ job_id: t.jobId, criterion: 0, by_company_id: t.holder.co.id, by_person_id: t.holder.p.id }, { job_id: t.jobId, criterion: 1, by_company_id: t.holder.co.id, by_person_id: t.holder.p.id }]).execute();
    expect(await askChange({ jobId: t.jobId }, { actor: t.holder.actor })).toMatchObject({ ok: false, code: "same" });
    const ask = await askChange({ jobId: t.jobId, price: "120000", deadline: inDays(10), criteria: [{ text: "Indexer runs" }, { text: "Docs written in English" }, { text: "Handover call" }], note: "The bridge doubled in size" }, { actor: t.holder.actor });
    expect(ask.ok).toBe(true);
    expect(await askChange({ jobId: t.jobId, deadline: inDays(5) }, { actor: t.poster.actor })).toMatchObject({ ok: false, code: "pending" }); // one ask at a time
    expect(await decideChange({ changeId: changeId(ask), agree: true }, { actor: t.holder.actor })).toMatchObject({ ok: false, code: "own" });
    const pending = (await jobChangesOf(t.jobId, t.poster.actor))!;
    expect(pending[0]).toMatchObject({ state: "proposed", mine: false, note: "The bridge doubled in size", lines: [{ term: "price", from: "£1,000", to: "£1,200" }, { term: "deadline" }, { term: "checklist", from: "2 items", to: "3 items" }] });
    expect(await jobChangesOf(t.jobId, (await company()).actor)).toEqual([]); // nobody else reads them
    expect((await decideChange({ changeId: changeId(ask), agree: true }, { actor: t.poster.actor })).ok).toBe(true);
    const job = await jobRow(t.jobId);
    expect(BigInt(job.price)).toBe(120000n);
    expect((job.criteria as { text: string }[]).map((c) => c.text)).toEqual(["Indexer runs", "Docs written in English", "Handover call"]);
    expect((await db().selectFrom("criterion_ticks").select("criterion").where("job_id", "=", t.jobId).execute()).map((r) => r.criterion)).toEqual([0]); // the reworded one is ticked again
    const hold = (await holdForJob(t.jobId))!;
    expect(BigInt(hold.amount)).toBe(120000n + takeRate(120000n));
    const decided = await db().selectFrom("events").select("data").where("subject_id", "=", t.jobId).where("name", "=", "job.change_decided").executeTakeFirstOrThrow();
    expect(decided.data).toMatchObject({ decision: "agreed", changed: { price: { from: "100000", to: "120000" }, criteria: { from: 2, to: 3 } } });
    expect(await agreedChangesOf(t.jobId)).toEqual([expect.objectContaining({ lines: expect.arrayContaining([{ term: "price", from: "£1,000", to: "£1,200" }]) })]); // the receipt (item 15)
  });

  it("declined or taken back, nothing changes; a viewer cannot ask", async () => {
    const t = await taken();
    const a = await askChange({ jobId: t.jobId, deadline: inDays(9) }, { actor: t.poster.actor });
    expect(await withdrawChange({ changeId: changeId(a) }, { actor: t.holder.actor })).toMatchObject({ ok: false, code: "not-own" });
    expect((await withdrawChange({ changeId: changeId(a) }, { actor: t.poster.actor })).ok).toBe(true);
    const b = await askChange({ jobId: t.jobId, deadline: inDays(9) }, { actor: t.poster.actor });
    expect((await decideChange({ changeId: changeId(b), agree: false }, { actor: t.holder.actor })).ok).toBe(true);
    expect(await decideChange({ changeId: changeId(b), agree: true }, { actor: t.holder.actor })).toMatchObject({ ok: false, code: "decided" });
    expect((await jobRow(t.jobId)).deadline!.getTime()).toBeLessThan(inDays(2).getTime());
    expect((await jobChangesOf(t.jobId, t.holder.actor))!.map((c) => c.state)).toEqual(["declined", "withdrawn"]);
    const v = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), company_id: t.poster.co.id, person_id: v.id, role: "viewer" }).execute();
    expect((await askChange({ jobId: t.jobId, deadline: inDays(9) }, { actor: await actorFor(v.id, t.poster.co.id, "viewer") })).ok).toBe(false);
  });

  it("keeps the price once a payment is on its way or the money is held; the deadline still moves", async () => {
    // @spec Checklist 14 · the price changes only with both sides; held money is never re-priced quietly
    const t = await taken();
    const hold = (await holdForJob(t.jobId))!;
    const ref = (shows(await fundHold({ holdId: hold.id }, { actor: t.poster.actor })) as { reference: string }).reference;
    expect(await askChange({ jobId: t.jobId, price: "90000" }, { actor: t.poster.actor })).toMatchObject({ ok: false, code: "money-held", says: expect.stringContaining("on its way") });
    const op = await actorFor((await makePerson({ operator: true })).id);
    expect((await confirmReceipt({ holdId: hold.id, reference: ref }, { actor: op })).ok).toBe(true);
    expect(await askChange({ jobId: t.jobId, price: "90000" }, { actor: t.poster.actor })).toMatchObject({ ok: false, code: "money-held", says: expect.stringContaining("held at the current price") });
    const a = await askChange({ jobId: t.jobId, deadline: inDays(12) }, { actor: t.poster.actor });
    expect((await decideChange({ changeId: changeId(a), agree: true }, { actor: t.holder.actor })).ok).toBe(true);
    expect(BigInt((await holdForJob(t.jobId))!.amount)).toBe(100000n + takeRate(100000n));
  });

  it("once the work is handed in, nothing but a bonus may change", async () => {
    // @spec Checklist 14.4 · once handed in, the only change allowed is adding a bonus
    const t = await taken();
    const a = await askChange({ jobId: t.jobId, deadline: inDays(9) }, { actor: t.poster.actor });
    expect((await deliver({ jobId: t.jobId, note: "Done, see the docs" } as never, { actor: t.holder.actor })).ok).toBe(true);
    expect(await decideChange({ changeId: changeId(a), agree: true }, { actor: t.holder.actor })).toMatchObject({ ok: false, code: "delivered" });
    expect(await askChange({ jobId: t.jobId, deadline: inDays(9) }, { actor: t.holder.actor })).toMatchObject({ ok: false, code: "delivered" });
  });
});
