// The fee on work paid outside Pantara (Take-Rate §5.8: "the fee is on the full price however it is paid"): invoiced to the poster when the
// job is taken, gone if the holder hands it back undelivered, recorded paid or voided by an operator, and posting pauses while one is overdue.
import { describe, it, expect } from "vitest";
import { sql } from "kysely";
import { db, tx } from "@/core/db/client";
import { fmt, takeRate } from "@/core/money";
import "@/modules/money/events";
import { post } from "@/modules/jobs/acts/post";

import { handBack } from "@/modules/jobs/acts/move";
import { askChange, decideChange } from "@/modules/jobs/acts/changes";
import { recordOwedPaid, voidOwed, repriceOutsideFee } from "../acts/owed";
import { owedOf, owedForOps, OWED_DAYS } from "../owed";
import { outsideFeeOf } from "../queries";
import { actorFor, makeCompany, makePerson, shows, passInvestorCheck, passRaiserCheck, acceptNow } from "../../../../tests/setup/helpers";

async function fields() {
  await db().insertInto("fields").values([
    { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
    { id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11 },
  ]).onConflict((oc) => oc.doNothing()).execute();
}
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const outside = (over: Record<string, unknown> = {}) => ({ title: "Audit the bridge", description: "Paid by our own transfer.", fieldId: "PR", price: "2500000", currency: "USD", deadline: new Date(Date.now() + 7 * 86400_000), criteria: [{ text: "Report delivered" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });
const feesOn = (jobId: string) => db().selectFrom("invoices").selectAll().where("job_id", "=", jobId).where("kind", "=", "fee").orderBy("created_at").execute();

describe("the fee on work paid outside Pantara", () => {
  it("is invoiced to the poster when the job is taken, due in 14 days, at the take rate on the whole price", async () => {
    await fields();
    const poster = await company(); const worker = await company();
    const job = shows(await post(outside(), { actor: poster.actor }));
    expect(await feesOn(job.jobId)).toHaveLength(0); // nothing is owed while nobody holds it
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const [inv] = await feesOn(job.jobId);
    expect(inv).toMatchObject({ state: "issued", to_company_id: poster.co.id, hold_id: null, currency: "USD" });
    expect(BigInt(inv!.amount)).toBe(takeRate(2500000n)); // $25,000 → $2,100 (Take-Rate test vector)
    expect(BigInt(inv!.amount)).toBe(210000n);
    expect(Math.round((inv!.due_at!.getTime() - inv!.issued_at!.getTime()) / 86400_000)).toBe(OWED_DAYS);
    expect((await owedOf(poster.co.id)).map((o) => o.number)).toEqual([inv!.number]);
    const told = await db().selectFrom("notifications").select("title").where("person_id", "=", poster.p.id).where("kind", "=", "invoice.owed").execute();
    expect(told[0]!.title).toContain("$2,100");
  });

  it("goes when the holder hands it back undelivered", async () => {
    await fields();
    const poster = await company(); const a = await company();
    const job = shows(await post(outside(), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: a.actor }));
    shows(await handBack({ jobId: job.jobId, reason: "We cannot start this month." }, { actor: a.actor }));
    expect((await feesOn(job.jobId)).map((i) => i.state)).toEqual(["void"]);
  });

  it("never touches a held job or a raise: those pay their fee inside the hold, or the flat raise fee", async () => {
    await fields();
    const poster = await company(); const worker = await company();
    const held = shows(await post(outside({ paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 } }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: held.jobId }, { actor: worker.actor }));
    expect(await feesOn(held.jobId)).toHaveLength(0);
    await passRaiserCheck(poster.co.id); await passInvestorCheck(worker.co.id);
    const raise = shows(await post(outside({ fieldId: "CP", title: "Seed round" }), { actor: poster.actor }));
    expect(await feesOn(raise.jobId)).toHaveLength(0);
  });

  it("pauses posting once overdue; an operator records it paid (or voids it) and posting opens again", async () => {
    await fields();
    const poster = await company(); const worker = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    const job = shows(await post(outside(), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const [inv] = await feesOn(job.jobId);
    await db().updateTable("invoices").set({ due_at: new Date(Date.now() - 1000) }).where("id", "=", inv!.id).execute();
    const refused = await post(outside({ title: "Another audit" }), { actor: poster.actor });
    expect(refused).toMatchObject({ ok: false, code: "fee-overdue", href: "/money#owed" });
    if (!refused.ok) expect(refused.says).toContain(inv!.number);
    // the whole account's work acts pause, not posting alone (Take-Rate §5.5): taking another job waits too
    const other = await company(); const open = shows(await post(outside({ title: "Their audit" }), { actor: other.actor }));
    expect(await acceptNow({ jobId: open.jobId }, { actor: poster.actor })).toMatchObject({ ok: false, code: "fee-overdue" });
    // told once that it is paused, however often the daily job runs (0114)
    await import("../jobs");
    const paused = (globalThis as unknown as { __pantaraJobs: Map<string, (p: unknown) => Promise<void>> }).__pantaraJobs.get("money.owedPaused")!;
    await paused({}); await paused({});
    expect((await db().selectFrom("notifications").select("id").where("kind", "=", "invoice.paused").where("company_id", "=", poster.co.id).execute()).length).toBe(1);
    expect(await recordOwedPaid({ invoiceId: inv!.id, reference: "BACS 4471", amount: BigInt(inv!.amount) }, { actor: poster.actor })).toMatchObject({ ok: false }); // operators only
    shows(await recordOwedPaid({ invoiceId: inv!.id, reference: "BACS 4471", amount: BigInt(inv!.amount) }, { actor: op }));
    expect(await db().selectFrom("invoices").select(["state", "paid_ref"]).where("id", "=", inv!.id).executeTakeFirst()).toEqual({ state: "paid", paid_ref: "BACS 4471" });
    expect(await owedOf(poster.co.id)).toHaveLength(0);
    shows(await post(outside({ title: "Another audit" }), { actor: poster.actor }));
    expect(await voidOwed({ invoiceId: inv!.id, reason: "Paid already" }, { actor: op })).toMatchObject({ ok: false, code: "not-owed" }); // a paid one is not voided
  });
});

describe("live QA 15 Dec", () => {
  it("an agreed new price issues the unpaid outside fee again on it, keeping its due date (Q15-3)", async () => {
    // @spec QA 15 Dec Q15-3 · JC-13: £100 → £200 owes £24, not £12
    await fields();
    const poster = await company(); const worker = await company();
    const job = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const [first] = await feesOn(job.jobId);
    const ask = shows(await askChange({ jobId: job.jobId, price: "20000" }, { actor: worker.actor })) as { changeId: string };
    expect((await decideChange({ changeId: ask.changeId, agree: true }, { actor: poster.actor })).ok).toBe(true);
    const after = await feesOn(job.jobId);
    expect(after.map((i) => [i.state, BigInt(i.amount)])).toEqual([["void", takeRate(10000n)], ["issued", takeRate(20000n)]]);
    expect(after[1]!.due_at!.getTime()).toBe(first!.due_at!.getTime());
    expect((await owedOf(poster.co.id)).map((o) => o.amount)).toEqual([takeRate(20000n)]);
  });
});

describe("live QA 15 Dec, round 2", () => {
  it("an outside fee re-issued past its due date stays overdue and names the invoice it replaces; a paid one is raised and the poster told (Q15-3)", async () => {
    // @spec QA 15 Dec Q15-3, R-24 · Take-Rate §5.5: an overdue fee keeps the account paused
    await fields();
    const poster = await company(); const worker = await company();
    const job = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const [first] = await feesOn(job.jobId);
    await db().updateTable("invoices").set({ due_at: new Date(Date.now() - 86400_000) }).where("id", "=", first!.id).execute();
    const agree = async (price: string) => {
      const ask = shows(await askChange({ jobId: job.jobId, price }, { actor: worker.actor })) as { changeId: string };
      expect((await decideChange({ changeId: ask.changeId, agree: true }, { actor: poster.actor })).ok).toBe(true);
    };
    await agree("20000");
    const [was, second] = await feesOn(job.jobId);
    expect(second!.due_at!.getTime()).toBe(was!.due_at!.getTime());
    expect((await owedOf(poster.co.id))[0]).toMatchObject({ number: second!.number, overdue: true });
    const notice = await db().selectFrom("notifications").select("body").where("person_id", "=", poster.p.id).where("kind", "=", "invoice.owed").orderBy("created_at", "desc").executeTakeFirstOrThrow();
    expect(notice.body).toBe(`It replaces ${first!.number}, worked out again on the price both sides agreed. ${job.code} is paid outside Pantara, so its fee is invoiced to you: pay by bank transfer quoting ${second!.number} now: it was due ${was!.due_at!.toISOString().slice(0, 10)} and is overdue. The worker keeps the whole price.`);
    shows(await recordOwedPaid({ invoiceId: second!.id, reference: "BANK-1", amount: BigInt(second!.amount) }, { actor: await actorFor((await makePerson({ operator: true })).id) }));
    await agree("30000");
    expect((await feesOn(job.jobId)).map((i) => i.state)).toEqual(["void", "paid"]);
    const told = await db().selectFrom("notifications").select("title").where("person_id", "=", poster.p.id).where("kind", "=", "invoice.owed").orderBy("created_at", "desc").executeTakeFirstOrThrow();
    expect(told.title).toBe(`Pantara's fee for ${job.code} is now ${fmt(takeRate(30000n), "GBP")}`);
    expect((await db().selectFrom("faults").select("message").where("message", "like", `%${second!.number}%settle the difference by hand%`).execute()).length).toBe(1);
  });

  it("a fee voided with none issued again tells the poster it is cancelled: a price of nothing, or a job no longer paid outside (Q15-3)", async () => {
    // @spec QA 15 Dec Q15-3 · round 3: never voided in silence
    await fields();
    const poster = await company(); const worker = await company();
    const cancelled = async (set: Record<string, unknown>) => {
      const job = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
      shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
      const [inv] = await feesOn(job.jobId);
      await tx(async (t) => { await t.updateTable("jobs").set(set).where("id", "=", job.jobId).execute(); await repriceOutsideFee(t, job.jobId, crypto.randomUUID()); });
      expect((await feesOn(job.jobId)).map((i) => i.state)).toEqual(["void"]);
      const n = await db().selectFrom("notifications").select(["title", "body"]).where("person_id", "=", poster.p.id).where("kind", "=", "invoice.void").where("title", "like", `%${job.code}%`).executeTakeFirstOrThrow();
      expect(n.title).toBe(`Pantara's fee for ${job.code} is cancelled`);
      return { body: n.body, number: inv!.number };
    };
    const zero = await cancelled({ price: 0 });
    expect(zero.body).toBe(`${zero.number} is void; the agreed price leaves no fee.`);
    const held = await cancelled({ price: 20000, payment_terms: JSON.stringify({ hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }) });
    expect(held.body).toBe(`${held.number} is void; the job no longer owes a fee for work paid outside Pantara.`);
  });

  it("a transfer quoting a fee invoice issued again is booked on its replacement, quoting the old number (Q15-3)", async () => {
    // @spec QA 15 Dec Q15-3 · round 4
    await fields();
    const poster = await company(); const worker = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    const job = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const agree = async (price: string) => {
      const ask = shows(await askChange({ jobId: job.jobId, price }, { actor: worker.actor })) as { changeId: string };
      expect((await decideChange({ changeId: ask.changeId, agree: true }, { actor: poster.actor })).ok).toBe(true);
    };
    await agree("20000");
    const [old, live] = await feesOn(job.jobId);
    expect((await owedForOps()).find((o) => o.id === live!.id)?.replaces).toBe(old!.number);
    expect(await outsideFeeOf(job.jobId, poster.co.id)).toMatchObject({ number: live!.number, state: "issued", amount: takeRate(20000n) });
    expect(await outsideFeeOf(job.jobId, worker.co.id)).toBeNull();
    const r = await recordOwedPaid({ invoiceId: old!.id, reference: "BANK-OLD", amount: takeRate(20000n) }, { actor: op });
    expect(r).toMatchObject({ ok: true, says: `${old!.number} was replaced by ${live!.number} (${fmt(takeRate(20000n), "GBP")}). ${live!.number}: ${fmt(takeRate(20000n), "GBP")} recorded paid.` });
    expect((await feesOn(job.jobId)).map((i) => [i.state, i.paid_ref])).toEqual([["void", null], ["paid", `BANK-OLD (quoting ${old!.number})`]]);
  });

  it("a paid fee's notice never repeats word for word when a later price leaves the fee the same (Q15-3)", async () => {
    // @spec QA 15 Dec Q15-3 · round 4
    await fields();
    const poster = await company(); const worker = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    const job = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const agree = async (price: string) => {
      const ask = shows(await askChange({ jobId: job.jobId, price }, { actor: worker.actor })) as { changeId: string };
      expect((await decideChange({ changeId: ask.changeId, agree: true }, { actor: poster.actor })).ok).toBe(true);
    };
    shows(await recordOwedPaid({ invoiceId: (await feesOn(job.jobId))[0]!.id, reference: "BANK-1", amount: takeRate(10000n) }, { actor: op }));
    expect(takeRate(2000n)).toBe(takeRate(1000n));
    await agree("2000");
    await agree("1000");
    const told = await db().selectFrom("notifications").select("title").where("person_id", "=", poster.p.id).where("kind", "=", "invoice.owed").where("title", "like", "%is now%").execute();
    expect(told.map((n) => n.title)).toEqual([`Pantara's fee for ${job.code} is now ${fmt(takeRate(2000n), "GBP")}`]);
  });

  it("a fee voided with no replacement is refused for payment in plain words (Q15-3)", async () => {
    // @spec QA 15 Dec Q15-3, R-24
    await fields();
    const poster = await company(); const worker = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    const other = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: other.jobId }, { actor: worker.actor }));
    const [gone] = await feesOn(other.jobId);
    shows(await voidOwed({ invoiceId: gone!.id, reason: "Agreed with the client" }, { actor: op }));
    expect(await recordOwedPaid({ invoiceId: gone!.id, reference: "BANK-2", amount: 100n }, { actor: op })).toMatchObject({ ok: false, says: `${gone!.number} was cancelled (Agreed with the client) and nothing replaced it, so nothing is owed on it. If money arrived for it, return it to the company.` });
  });

  it("a fee recorded paid while a new price is being worked out stays paid: no void, no new invoice (R-20)", async () => {
    // @spec QA 15 Dec R-20 · two transactions on two connections
    await fields();
    const poster = await company(); const worker = await company();
    const job = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const [inv] = await feesOn(job.jobId);
    let release!: () => void; let held!: () => void;
    const gate = new Promise<void>((r) => { release = r; }); const locked = new Promise<void>((r) => { held = r; });
    const payer = db().transaction().execute(async (t) => {
      await t.selectFrom("invoices").select("id").where("id", "=", inv!.id).forUpdate().execute();
      await t.updateTable("invoices").set({ state: "paid", paid_at: new Date(), paid_ref: "BANK-A" }).where("id", "=", inv!.id).execute();
      held(); await gate;
    });
    await locked;
    await db().updateTable("jobs").set({ price: 20000 }).where("id", "=", job.jobId).execute();
    const reprice = tx((t) => repriceOutsideFee(t, job.jobId, crypto.randomUUID()));
    await new Promise((r) => setTimeout(r, 200));
    release(); await payer; await reprice;
    expect((await feesOn(job.jobId)).map((i) => [i.state, BigInt(i.amount), i.paid_ref])).toEqual([["paid", takeRate(10000n), "BANK-A"]]);
  });

  it("a transfer recorded while the fee is being issued again waits for it and lands on the replacement (R-20)", async () => {
    // @spec QA 15 Dec R-20 · recordOwedPaid takes the same owed:<job> lock as a reprice
    await fields();
    const poster = await company(); const worker = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    const job = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const [inv] = await feesOn(job.jobId);
    let release!: () => void; let held!: () => void;
    const gate = new Promise<void>((r) => { release = r; }); const locked = new Promise<void>((r) => { held = r; });
    const reprice = tx(async (t) => {
      await t.updateTable("jobs").set({ price: 20000 }).where("id", "=", job.jobId).execute();
      await repriceOutsideFee(t, job.jobId, crypto.randomUUID());
      held(); await gate;
    });
    await locked;
    const paying = recordOwedPaid({ invoiceId: inv!.id, reference: "BANK-B", amount: takeRate(20000n) }, { actor: op });
    await new Promise((r) => setTimeout(r, 200));
    release(); await reprice;
    expect((await paying).ok).toBe(true);
    expect((await feesOn(job.jobId)).map((i) => [i.state, BigInt(i.amount), i.paid_ref])).toEqual([["void", takeRate(10000n), null], ["paid", takeRate(20000n), `BANK-B (quoting ${inv!.number})`]]);
  });

  it("a transfer quoting a replaced invoice that falls short is not recorded paid; one paying over is, with the extra raised; one after the replacement is paid is raised as a possible duplicate (R-1, R-3)", async () => {
    // @spec QA 15 Dec round 5 · the operator states what arrived
    await fields();
    const poster = await company(); const worker = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    const job = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const ask = shows(await askChange({ jobId: job.jobId, price: "20000" }, { actor: worker.actor })) as { changeId: string };
    expect((await decideChange({ changeId: ask.changeId, agree: true }, { actor: poster.actor })).ok).toBe(true);
    const [old, live] = await feesOn(job.jobId);
    const gbp = (v: bigint) => fmt(v, "GBP");
    expect(await recordOwedPaid({ invoiceId: old!.id, reference: "BANK-S", amount: takeRate(10000n) }, { actor: op })).toMatchObject({ ok: false, code: "short",
      says: `${old!.number} was replaced by ${live!.number} (${gbp(takeRate(20000n))}). ${gbp(takeRate(10000n))} arrived but ${live!.number} asks ${gbp(takeRate(20000n))}: ${gbp(takeRate(20000n) - takeRate(10000n))} is still owed. Nothing is recorded paid; ask the company for the rest, then record the whole amount.` });
    expect((await feesOn(job.jobId))[1]!.state).toBe("issued");
    expect(await db().selectFrom("faults").select("id").where("route", "=", "money.recordOwedPaid").where("message", "like", `%quoting ${old!.number} arrived for ${live!.number}%short%`).execute()).toHaveLength(1);
    expect(await recordOwedPaid({ invoiceId: old!.id, reference: "BANK-O", amount: takeRate(20000n) + 500n }, { actor: op })).toMatchObject({ ok: true,
      says: `${old!.number} was replaced by ${live!.number} (${gbp(takeRate(20000n))}). ${live!.number}: ${gbp(takeRate(20000n))} recorded paid. ${gbp(500n)} more arrived than it asks: return it to the company.` });
    expect(await db().selectFrom("faults").select("id").where("route", "=", "money.recordOwedPaid").where("message", "like", `%return the ${gbp(500n)} paid over%`).execute()).toHaveLength(1);
    expect(await recordOwedPaid({ invoiceId: old!.id, reference: "BANK-D", amount: takeRate(10000n) }, { actor: op })).toMatchObject({ ok: true,
      says: `${old!.number} was replaced by ${live!.number} (${gbp(takeRate(20000n))}). ${live!.number} is already recorded paid; nothing changed. This transfer may be a second payment: return ${gbp(takeRate(10000n))} to the company.` });
    expect(await db().selectFrom("faults").select("id").where("route", "=", "money.recordOwedPaid").where("message", "like", `%may be a duplicate payment%`).where("message", "like", `%${live!.number}%`).execute()).toHaveLength(1);
  });

  it("a fee voided on a price of nothing is refused for payment in its own words, not the re-issue words (round 5)", async () => {
    // @spec QA 15 Dec round 5 item 2
    await fields();
    const poster = await company(); const worker = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    const job = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const [inv] = await feesOn(job.jobId);
    await tx(async (t) => { await t.updateTable("jobs").set({ price: 0 }).where("id", "=", job.jobId).execute(); await repriceOutsideFee(t, job.jobId, crypto.randomUUID()); });
    expect(await recordOwedPaid({ invoiceId: inv!.id, reference: "BANK-Z", amount: 1200n }, { actor: op })).toMatchObject({ ok: false,
      says: `${inv!.number} was cancelled (the price both sides agreed leaves no fee) and nothing replaced it, so nothing is owed on it. If money arrived for it, return it to the company.` });
  });

  it("an operator's void waits for the owed:<job> lock a reprice holds (round 5)", async () => {
    // @spec QA 15 Dec round 5 item 4 · voidOwed and a reprice one at a time
    await fields();
    const poster = await company(); const worker = await company(); const op = await actorFor((await makePerson({ operator: true })).id);
    const job = shows(await post(outside({ price: "10000", currency: "GBP" }), { actor: poster.actor }));
    shows(await acceptNow({ jobId: job.jobId }, { actor: worker.actor }));
    const [inv] = await feesOn(job.jobId);
    let release!: () => void; let held!: () => void;
    const gate = new Promise<void>((r) => { release = r; }); const locked = new Promise<void>((r) => { held = r; });
    const holder = tx(async (t) => { await sql`select pg_advisory_xact_lock(hashtext(${`owed:${job.jobId}`}))`.execute(t); held(); await gate; });
    await locked;
    let ended = false;
    const voiding = voidOwed({ invoiceId: inv!.id, reason: "Agreed with the client" }, { actor: op }).then((r) => { ended = true; return r; });
    await new Promise((r) => setTimeout(r, 300));
    expect(ended).toBe(false);
    release(); await holder;
    expect((await voiding).ok).toBe(true);
    await tx(async (t) => { await t.updateTable("jobs").set({ price: 20000 }).where("id", "=", job.jobId).execute(); await repriceOutsideFee(t, job.jobId, crypto.randomUUID()); });
    expect((await feesOn(job.jobId)).map((i) => i.state)).toEqual(["void"]);
  });
});
