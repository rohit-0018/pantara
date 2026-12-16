import { describe, it, expect } from "vitest";
import { sql, Kysely, PostgresDialect } from "kysely";
import { Pool } from "pg";
import { db, tx, setDb } from "@/core/db/client";
import type { DB } from "@/core/db/types";
import { env } from "@/core/env";
import { onEvent, afterEvent } from "@/core/events";
import { enqueue, runOnce } from "@/core/jobs";
import { feeFor, fmt, takeRate } from "@/core/money";
import { signStripePayloadForTests, verifyStripeSignature, setRailForTests, manualRail, type PaymentRail, type RailHold } from "@/core/ports/rail";
import "../jobs";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import "@/modules/jobs/events";
import { handBack, deliver, confirm, dispute } from "@/modules/jobs/acts/move";
import { withdraw, edit } from "@/modules/jobs/acts/post";
import { fundHold, markSent, unmarkSent, confirmReceipt, receiveLate, dismissLate } from "../acts/fund";
import { workList } from "@/modules/jobs/queries";
import { stagesOf } from "../ui/money/stage";
import { recordRelease, recordRefund, decideDispute, DECIDED_LINE } from "../acts/settle";
import { typicalPrice, stats, jobsBehind } from "@/modules/prices/queries";
import { addPayoutDestination, removePayoutDestination, requestPayout, recordPayout } from "../acts/payouts";
import { ledgerBalanced } from "../acts/ledger";
import { storeWebhook } from "../acts/webhooks";
import { strayPlanPayments } from "../queries";
import { strayLine } from "../ui/money/job-lines";
import { processWebhook, sweepWebhooks } from "../jobs";
import { dashboard, holdForJob, invoicesOf, opsMoney, invoiceByNumber, holdListPage, MONEY_LIST, UNOPENED, moneyFigures, holdsOf, payoutsOf, invoiceForJob } from "../queries";
import { availableBalance } from "../acts/payouts";
import { moneyBoard } from "../money-queries";
import { jobByCode } from "@/modules/jobs/queries";
import { toolByName } from "@/modules/assistant/tools";
import { opsBoard } from "@/modules/admin/queries";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HoldList, paidPick } from "../ui/HoldList";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson();
  const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
}
async function postAndAccept(poster: Actor, holder: Actor, over: Record<string, unknown> = {}) {
  const out = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "100000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over }, { actor: poster }));
  const a = await acceptNow({ jobId: out.jobId }, { actor: holder });
  if (!a.ok) throw new Error(a.says);
  return out;
}
const balanced = async () => { const b = await ledgerBalanced(db()); expect(b.offending).toEqual([]); };
async function operator() { return actorFor((await makePerson({ operator: true })).id); }

describe("fee", () => {
  it("rounds half to even on price × bps / 10000", () => {
    // design/08 §Edge cases
    expect(feeFor(1n, 250)).toBe(0n);
    expect(feeFor(3n, 250)).toBe(0n);
    expect(feeFor(999n, 250)).toBe(25n);
    expect(feeFor(100n, 250)).toBe(2n);
    expect(feeFor(300n, 250)).toBe(8n);
    expect(feeFor(100000n, 250)).toBe(2500n);
  });
});

describe("the payer says the transfer is sent (0055)", () => {
  it("a reference is only the details; saying it is sent hands the step to the operator on Money, Work and the queue, and holds nothing", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const other = await company();
    const { jobId, code } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    expect(await markSent({ holdId: hold.id }, { actor: poster.actor })).toMatchObject({ ok: false, code: "no-reference" }); // nothing to quote yet
    await fundHold({ holdId: hold.id }, { actor: poster.actor });
    const row = async () => (await holdsOf(poster.co.id)).find((h) => h.id === hold.id)!;
    expect(stagesOf(await row()).find((x) => x.mark === "now")?.key).toBe("paid"); // details out, nothing said: still the payer's step
    expect((await workList(poster.co.id)).rows.find((r) => r.code === code)!.move).toMatch(/^fund /);
    expect(await markSent({ holdId: hold.id }, { actor: holder.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await markSent({ holdId: hold.id }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await markSent({ holdId: hold.id }, { actor: poster.actor })).ok).toBe(true);
    expect((await markSent({ holdId: hold.id }, { actor: poster.actor })).ok).toBe(true); // twice changes nothing
    expect(await db().selectFrom("events").select("id").where("name", "=", "hold.payer_sent").where("subject_id", "=", hold.id).execute()).toHaveLength(1);
    const r = await row();
    expect(r.state).toBe("pending"); // a claim, never money
    expect(r.payer_sent_at).not.toBeNull();
    expect(stagesOf(r).find((x) => x.mark === "now")?.key).toBe("seen");
    const mine = (await workList(poster.co.id)).rows.find((x) => x.code === code)!;
    expect(mine.move).toBeNull();
    expect(mine.waitsOn).toBe("an operator to see your transfer arrive");
    expect((await workList(holder.co.id)).rows.find((x) => x.code === code)!.fundingNote).toMatch(/says .* is sent; nothing is held until an operator sees it arrive/);
    expect(await db().selectFrom("notifications").select("kind").where("person_id", "=", holder.p.id).where("kind", "=", "hold.payer_sent").execute()).toHaveLength(1);
    // taken back while nothing arrived: the payer's step again, the holder told it is not on its way; only the payer may
    expect(await unmarkSent({ holdId: hold.id }, { actor: holder.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await unmarkSent({ holdId: hold.id }, { actor: poster.actor })).ok).toBe(true);
    expect((await row()).payer_sent_at).toBeNull();
    expect(stagesOf(await row()).find((x) => x.mark === "now")?.key).toBe("paid");
    expect((await workList(poster.co.id)).rows.find((x) => x.code === code)!.move).toMatch(/^fund /);
    expect(await db().selectFrom("notifications").select("kind").where("person_id", "=", holder.p.id).where("kind", "=", "hold.payer_unsent").execute()).toHaveLength(1);
    expect((await markSent({ holdId: hold.id }, { actor: poster.actor })).ok).toBe(true); // and said again once it has gone
    const q = await opsMoney();
    expect(q.receipts[0]!.id).toBe(hold.id); // said to be sent: first in the queue
    const reference = r.rail_ref!;
    expect((await confirmReceipt({ holdId: hold.id, reference }, { actor: await operator() })).ok).toBe(true);
    expect(await markSent({ holdId: hold.id }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-pending" });
    expect(await unmarkSent({ holdId: hold.id }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-pending" }); // it arrived: nothing to take back
  });
});

describe("a transfer said to be sent on a job that ended before it arrived (review 2026-10-25 #1)", () => {
  it("stays in the operator's queue: arrived → recorded and owed straight back; never arrived → cleared; the payer is told each time", async () => {
    await fields();
    const op = await operator();
    for (const arrives of [true, false]) {
      const poster = await company(); const holder = await company();
      const { jobId } = await postAndAccept(poster.actor, holder.actor);
      const hold = (await holdForJob(jobId))!;
      await fundHold({ holdId: hold.id }, { actor: poster.actor });
      expect((await markSent({ holdId: hold.id }, { actor: poster.actor })).ok).toBe(true);
      expect((await handBack({ jobId, reason: "Overcommitted" }, { actor: holder.actor })).ok).toBe(true); // the job ends before the money arrives
      expect((await holdForJob(jobId))!.state).toBe("cancelled");
      expect(await db().selectFrom("notifications").select("kind").where("person_id", "=", poster.p.id).where("kind", "=", "hold.cancelled_after_sent").execute()).toHaveLength(1);
      expect((await opsMoney()).lateClaims.map((h) => h.id)).toContain(hold.id); // not lost from the queue
      expect(await receiveLate({ holdId: hold.id, reference: "X-1" }, { actor: poster.actor })).toMatchObject({ ok: false });
      if (arrives) {
        expect((await receiveLate({ holdId: hold.id, reference: "BANK-LATE-1" }, { actor: op })).ok).toBe(true);
        const after = (await holdForJob(jobId))!;
        expect(after.state).toBe("refunded"); // owed back, never held for anyone
        expect((await opsMoney()).refunds.map((h) => h.id)).toContain(hold.id);
        expect((await recordRefund({ holdId: hold.id, reference: "RF-LATE-1" }, { actor: op })).ok).toBe(true); // and sent back: the refund closes
        expect((await opsMoney()).refunds.map((h) => h.id)).not.toContain(hold.id);
        await balanced();
      } else {
        expect((await dismissLate({ holdId: hold.id }, { actor: op })).ok).toBe(true);
        expect((await holdForJob(jobId))!.payer_sent_at).toBeNull();
        expect(await db().selectFrom("notifications").select("kind").where("person_id", "=", poster.p.id).where("kind", "=", "hold.late_dismissed").execute()).toHaveLength(1);
      }
      expect((await opsMoney()).lateClaims.map((h) => h.id)).not.toContain(hold.id);
      expect(await dismissLate({ holdId: hold.id }, { actor: op })).toMatchObject({ ok: false, code: "not-late" }); // once only
    }
  });
});

const paid: string[] = []; const committed: string[] = [];
onEvent("job.paid", "test.paid", async (e) => { paid.push(e.subjectId); });
afterEvent("job.paid", "test.committed", async (e) => { committed.push(e.subjectId); });

describe("held funds on the manual rail", () => {
  it("accept creates a pending hold; funding is a reference the operator confirms; both confirmations release; the operator's reference settles, invoices and the ledger follow", async () => {
    // SCOPE p4 "Held funds"; design/08 §The lifecycle; review 13 A2, A5
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId, code } = await postAndAccept(poster.actor, holder.actor);
    const hold = await holdForJob(jobId);
    expect(hold).toMatchObject({ state: "pending", amount: 112000n, fee_held_minor: "12000", payer_company_id: poster.co.id, payee_company_id: holder.co.id, rail: "manual" }); // £1,000 and the take rate on top: 12% (Take-Rate §3)
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", poster.p.id).execute()).map((n) => n.kind)).toContain("hold.created");
    expect(await db().selectFrom("notifications").select(["href", "body"]).where("person_id", "=", poster.p.id).where("kind", "=", "hold.created").executeTakeFirst()).toEqual({ href: `/jobs/${code}`, body: expect.stringMatching(/^Fund it on Money; the job page links there/) }); // the job shows the funding state; /money#fund forgets it once paid (24 T-10); one place to fund, said the same on both (27 R-5)
    expect(await fundHold({ holdId: hold!.id }, { actor: holder.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    const f = await fundHold({ holdId: hold!.id }, { actor: poster.actor });
    expect(f.ok).toBe(true);
    const reference = (shows(f) as { reference: string | null }).reference!;
    expect(reference).toMatch(new RegExp(`^PT-${code}-`));
    expect((await opsMoney()).receipts.map((h) => h.id)).toEqual([hold!.id]);
    expect(await confirmReceipt({ holdId: hold!.id, reference }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-found" });
    const op = await operator();
    expect((await confirmReceipt({ holdId: hold!.id, reference }, { actor: op })).ok).toBe(true);
    expect((await holdForJob(jobId))!.state).toBe("held");
    await balanced();
    expect((await dashboard(poster.co.id)).totals.held).toEqual({ GBP: 112000n });

    await deliver({ jobId }, { actor: holder.actor });
    expect((await dashboard(holder.co.id)).owed.map((h) => h.code)).toEqual([code]);
    await confirm({ jobId }, { actor: holder.actor });
    expect((await holdForJob(jobId))!.state).toBe("held");
    await db().updateTable("jobs").set({ delivered_at: new Date(Date.now() - 8 * 86400_000) }).where("id", "=", jobId).execute(); // a week on with one tick: the operator sees it waiting
    expect((await opsMoney()).waiting.map((h) => h.id)).toContain(hold!.id);
    await confirm({ jobId }, { actor: poster.actor });
    const released = await holdForJob(jobId);
    expect(released).toMatchObject({ state: "released", releasePending: true, job_state: "confirmed" });
    expect(BigInt(released!.fee_minor!)).toBe(12000n);
    expect(BigInt(released!.payee_minor!)).toBe(100000n); // the worker keeps the whole price
    await balanced();
    await runOnce(10_000, "test"); // money.release: manual rail → waits for an operator
    // an hour on with no reference, reconcile leaves a manual hold alone: it waits in Releases to confirm, not on the rail
    const releaseRows = async () => (await db().selectFrom("jobs_queue").select("id").where("kind", "=", "money.release").where(sql<boolean>`payload->>'holdId' = ${hold!.id}`).execute()).length;
    const before = await releaseRows();
    await db().updateTable("holds").set({ released_at: new Date(Date.now() - 2 * 3600_000) }).where("id", "=", hold!.id).execute();
    await enqueue("rails.reconcile"); await runOnce(10_000, "test");
    expect(await releaseRows()).toBe(before);
    expect(await db().selectFrom("faults").select("id").where("route", "=", "job:rails.reconcile").executeTakeFirst()).toBeUndefined();
    expect((await holdForJob(jobId))!.rail_release_ref).toBeNull(); // still the operator's to record
    expect((await holdForJob(jobId))!.releasePending).toBe(true);
    expect((await jobByCode(code, poster.actor))!.state).toBe("confirmed");
    expect((await opsMoney()).releases.map((h) => h.id)).toEqual([hold!.id]);
    expect((await opsMoney()).waiting.map((h) => h.id)).not.toContain(hold!.id); // released: no longer waiting on anybody
    expect((await dashboard(holder.co.id)).owed[0]!.releasePending).toBe(true);

    expect((await recordRelease({ holdId: hold!.id, reference: "TRF-1" }, { actor: op })).ok).toBe(true);
    expect((await jobByCode(code, poster.actor))!.state).toBe("paid");
    const inv = await invoicesOf(holder.co.id);
    const feeNo = (await invoicesOf(poster.co.id)).find((i) => i.kind === "fee")!.number;
    expect(await invoiceByNumber(feeNo, null, false)).toBeNull(); // a fee invoice has no from-company; a viewer with no company reads nothing
    expect(await invoiceByNumber(feeNo, poster.co.id, false)).not.toBeNull(); // the buyer, who pays the take rate (Take-Rate §3), reads it
    expect(inv.map((i) => [i.kind, i.amount])).toEqual([["work", 100000n]]);
    expect((await invoicesOf(poster.co.id)).map((i) => [i.kind, i.amount])).toEqual(expect.arrayContaining([["work", 100000n], ["fee", 12000n]]));
    expect(inv.find((i) => i.kind === "work")!.number).toMatch(/^INV-\d{4}-\d{5}$/);
    const d = await dashboard(holder.co.id);
    expect(d.totals.settled).toEqual({ GBP: 100000n });
    expect(d.available).toEqual({ GBP: 100000n });
    expect((await dashboard(poster.co.id)).totals.settled).toEqual({ GBP: 112000n });
    expect((await dashboard(poster.co.id)).available).toEqual({}); // paying for work never puts the payer in debt on their own balance
    // listeners react to job.paid even though settling is not an act (the paying component, project progress, the price snapshot hang on it)
    expect((await db().selectFrom("events").select("name").where("name", "=", "job.paid").where("subject_id", "=", jobId).execute()).length).toBe(1);
    expect(paid).toEqual([jobId]);
    expect(committed).toEqual([jobId]); // and the after-commit listeners ran once the transaction closed
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", holder.p.id).execute()).map((n) => n.kind)).toContain("job.paid");
    // the notice opens the invoice itself, not the Money page (gap P4-8)
    expect((await db().selectFrom("notifications").select("href").where("person_id", "=", holder.p.id).where("kind", "=", "job.paid").executeTakeFirstOrThrow()).href).toBe(`/money/invoices/${inv.find((i) => i.kind === "work")!.number}`);
    expect((await db().selectFrom("admin_actions").select("action").orderBy("at").execute()).map((a) => a.action)).toEqual(expect.arrayContaining(["money.confirmReceipt", "money.recordRelease"]));
    await balanced();
    // a second operator: another reference is refused with the stored one; the same reference changes nothing and audits nothing (24 L-21)
    expect(await recordRelease({ holdId: hold!.id, reference: "TRF-2" }, { actor: op })).toMatchObject({ ok: false, code: "already-confirmed", says: "Already confirmed with reference TRF-1." });
    const again = await recordRelease({ holdId: hold!.id, reference: "TRF-1" }, { actor: op });
    expect(again).toMatchObject({ ok: true }); if (again.ok) expect(again.says).toContain("nothing changed");
    expect((await holdForJob(jobId))!.rail_release_ref).toBe("TRF-1");
    expect((await db().selectFrom("admin_actions").select("id").where("action", "=", "money.recordRelease").where("subject_id", "=", hold!.id).execute()).length).toBe(1);
  });

  it("a job delivered before its hold was funded is in the operator's queue until the payer pays", async () => {
    // design/08 §Disagreement: nothing releases an unfunded hold; the operator must at least see it
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    await deliver({ jobId }, { actor: holder.actor });
    expect((await opsMoney()).unfunded.map((h) => h.id)).toContain(hold.id);
    const f = await fundHold({ holdId: hold.id }, { actor: poster.actor });
    const reference = (shows(f) as { reference: string | null }).reference!;
    expect((await confirmReceipt({ holdId: hold.id, reference }, { actor: await operator() })).ok).toBe(true);
    expect((await opsMoney()).unfunded.map((h) => h.id)).not.toContain(hold.id);
    await balanced();
  });

  it("a funded hold is refunded when the holder hands back; an unfunded one is cancelled on withdrawal", async () => {
    // design/08 §The lifecycle (refund, cancel)
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    const op = await operator();
    await fundHold({ holdId: hold.id }, { actor: poster.actor });
    await confirmReceipt({ holdId: hold.id, reference: "R1" }, { actor: op });
    expect((await handBack({ jobId, reason: "Overcommitted" }, { actor: holder.actor })).ok).toBe(true);
    expect((await holdForJob(jobId))!.state).toBe("refunded");
    await balanced();
    expect((await opsMoney()).refunds.map((h) => h.id)).toEqual([hold.id]);
    expect((await recordRefund({ holdId: hold.id, reference: "RF-1" }, { actor: op })).ok).toBe(true);
    expect((await holdForJob(jobId))!.rail_release_ref).toBe("RF-1");
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", poster.p.id).execute()).map((n) => n.kind)).toContain("hold.refunded");

    const second = shows(await post({ title: "Second", description: "", fieldId: "PR", price: "5000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    expect((await holdForJob(second.jobId))).toMatchObject({ state: "pending", payee_company_id: null });
    await withdraw({ jobId: second.jobId, reason: "Not needed" }, { actor: poster.actor });
    expect((await holdForJob(second.jobId))!.state).toBe("cancelled");
    await balanced();
  });

  it("a dispute freezes the hold; the operator's split must fit; both parties are told; the ledger balances", async () => {
    // design/08 §Disputes; SPEC §Administration · U3
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId, code } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    const op = await operator();
    await fundHold({ holdId: hold.id }, { actor: poster.actor });
    await confirmReceipt({ holdId: hold.id, reference: "R2" }, { actor: op });
    await deliver({ jobId }, { actor: holder.actor });
    await dispute({ jobId, reason: "Half the events are missing" }, { actor: poster.actor });
    expect((await holdForJob(jobId))!.state).toBe("frozen");
    expect(await decideDispute({ holdId: hold.id, decision: "split", payeeMinor: "100001", reason: "x reason" }, { actor: op })).toMatchObject({ ok: false, code: "exceeds-hold" });
    expect(await decideDispute({ holdId: hold.id, decision: "split", reason: "x reason" }, { actor: op })).toMatchObject({ ok: false, code: "input" });
    expect((await decideDispute({ holdId: hold.id, decision: "split", payeeMinor: "60000", reason: "Six of ten criteria met" }, { actor: op })).ok).toBe(true);
    const h = await holdForJob(jobId);
    expect(h).toMatchObject({ state: "split", job_state: "confirmed", releasePending: true });
    await balanced();
    const entries = await db().selectFrom("ledger_entries").select(["company_id", "amount", "kind"]).where("hold_id", "=", hold.id).where("ref", "=", `split:${hold.id}`).execute();
    // the take rate: £600 released keeps its £72 fee; the £400 refunded takes its share of the £120 fee back with it (Take-Rate §3)
    expect(entries.find((e) => e.company_id === holder.co.id && e.kind === "split")!.amount.toString()).toBe("60000");
    expect(entries.find((e) => e.company_id === poster.co.id && e.kind === "split")!.amount.toString()).toBe((112000n - 60000n - takeRate(60000n)).toString());
    await recordRelease({ holdId: hold.id, reference: "TRF-S" }, { actor: op });
    expect((await jobByCode(code, poster.actor))!.state).toBe("paid");
    for (const who of [poster.p.id, holder.p.id]) expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", who).execute()).map((n) => n.kind)).toContain("dispute.decided");
    // in money, never the raw enum (26 N-19)
    const decided = await db().selectFrom("notifications").select(["title", "body"]).where("person_id", "=", holder.p.id).where("kind", "=", "dispute.decided").executeTakeFirstOrThrow();
    expect(decided.title).toBe(`${code}: the dispute was decided`);
    expect(decided.body).toMatch(/^£600 goes to .+ and £448 back to .+\. The reason given: Six of ten criteria met\.$/);
    await balanced();
  });

  it("an operator's decision is marked on the job: a split is not a settled price, and a refund prints no reason to the public (verify-CD MUST-1, MUST-2)", async () => {
    // design/08 §Disputes; 0024_decided_jobs
    await db().insertInto("fields").values({ id: "DZ", name: "Decided Zone", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 99 }).onConflict((oc) => oc.doNothing()).execute();
    const poster = await company(); const holder = await company();
    const op = await operator();
    const disputed = async () => {
      const { jobId, code } = await postAndAccept(poster.actor, holder.actor, { fieldId: "DZ" });
      const hold = (await holdForJob(jobId))!;
      await fundHold({ holdId: hold.id }, { actor: poster.actor });
      await confirmReceipt({ holdId: hold.id, reference: `R-${code}` }, { actor: op });
      await deliver({ jobId }, { actor: holder.actor });
      await dispute({ jobId, reason: "Half the events are missing" }, { actor: poster.actor });
      return { jobId, code, hold };
    };
    const split = await disputed();
    expect((await decideDispute({ holdId: split.hold.id, decision: "split", payeeMinor: "60000", reason: "Six of ten criteria met" }, { actor: op })).ok).toBe(true);
    await recordRelease({ holdId: split.hold.id, reference: "TRF-DZ" }, { actor: op });
    const sj = await db().selectFrom("jobs").select(["state", "decided_by_operator"]).where("id", "=", split.jobId).executeTakeFirstOrThrow();
    expect(sj).toEqual({ state: "paid", decided_by_operator: true });
    const t = await typicalPrice("DZ");
    expect(t.n).toBe(0);
    expect(t.sample).not.toContain(split.code);
    expect((await stats({ field: "DZ" })).flatMap((r) => r.sample)).not.toContain(split.code);
    expect((await jobsBehind("DZ")).jobs.map((j) => j.code)).not.toContain(split.code);

    const refund = await disputed();
    expect((await decideDispute({ holdId: refund.hold.id, decision: "refund", reason: "SECRETREASON nothing delivered" }, { actor: op })).ok).toBe(true);
    const rj = await db().selectFrom("jobs").select(["state", "decided_by_operator", "withdrawn_reason"]).where("id", "=", refund.jobId).executeTakeFirstOrThrow();
    expect(rj).toEqual({ state: "handed_back", decided_by_operator: true, withdrawn_reason: DECIDED_LINE });
    expect(rj.withdrawn_reason).not.toMatch(/SECRETREASON/);
    expect((await holdForJob(refund.jobId))!.decision_reason).toMatch(/SECRETREASON/); // the two sides and operators still read it
    // a job both sides confirmed is not marked
    const plain = await postAndAccept(poster.actor, holder.actor, { fieldId: "DZ", paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 } });
    await deliver({ jobId: plain.jobId }, { actor: holder.actor });
    await confirm({ jobId: plain.jobId }, { actor: holder.actor }); await confirm({ jobId: plain.jobId }, { actor: poster.actor });
    expect((await db().selectFrom("jobs").select("decided_by_operator").where("id", "=", plain.jobId).executeTakeFirstOrThrow()).decided_by_operator).toBe(false);
    await balanced();
  });

  it("funded from posting: the hold learns its payee at acceptance, the price is fixed while held, a split counts only what left the payer, and nothing is payable before the operator confirms the release (QA row 26)", async () => {
    // design/22 E1, E6, E8 (tester round, 2026-10-17)
    await fields();
    const poster = await company(); const holder = await company();
    const out = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "100000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    const hold = (await holdForJob(out.jobId))!;
    const op = await operator();
    await fundHold({ holdId: hold.id }, { actor: poster.actor });
    await confirmReceipt({ holdId: hold.id, reference: "R-POST" }, { actor: op });
    expect(await edit({ jobId: out.jobId, price: "120000" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "funded" });
    expect((await acceptNow({ jobId: out.jobId }, { actor: holder.actor })).ok).toBe(true);
    expect((await holdForJob(out.jobId))!.payee_company_id).toBe(holder.co.id);
    expect((await dashboard(holder.co.id)).heldForYou.map((h) => h.id)).toEqual([hold.id]);
    await deliver({ jobId: out.jobId }, { actor: holder.actor });
    await dispute({ jobId: out.jobId, reason: "Half the events are missing" }, { actor: poster.actor });
    const toSend = async () => (await opsBoard()).steps.to_send?.byCurrency.find((c) => c.currency === "GBP")?.minor ?? 0n;
    const toSend0 = await toSend();
    await decideDispute({ holdId: hold.id, decision: "split", payeeMinor: "60000", reason: "Six of ten criteria met" }, { actor: op });
    expect(await toSend() - toSend0).toBe(60000n + takeRate(60000n)); // the released part and the fee kept on it
    const row = renderToStaticMarkup(createElement(HoldList, { id: "settled", title: "Paid", rows: (await moneyBoard(poster.co.id)).beingSent, tz: "UTC", empty: { say: "" }, tone: { solid: "", deep: "" }, pick: paidPick }));
    expect(row.replace(/<[^>]+>/g, " ")).toMatch(/£\s+672\s*$/); // what left the payer: the £600 released and its £72 fee
    expect((await toolByName("my_money")!.run({}, poster.actor))!.text).toContain("Released, being confirmed: £672");
    expect((await toolByName("my_money")!.run({}, holder.actor))!.text).toContain("Released, being confirmed: £600"); // the worker keeps the whole price
    expect((await toolByName("job_status")!.run({ code: out.code }, poster.actor))!.text).toContain("£1,120 split: £672 released with Pantara's fee on it, £448 back to you");
    expect((await toolByName("job_status")!.run({ code: out.code }, holder.actor))!.text).toContain("£1,120 split: £600 to you, £448 back to the poster");
    expect((await toolByName("job_status")!.run({ code: out.code }, op))!.text).toMatch(/^J-\S+ "Index the bridge" is Both ticked: .+ posted it, taken by .+; £1,120 split\. Next: an operator decided the dispute; the money is being released\.$/);
    const gbp = shows(await addPayoutDestination({ label: "GBP account", currency: "GBP", details: "12-34-56 12345678" }, { actor: holder.actor })).destinationId;
    expect(await requestPayout({ destinationId: gbp, amount: "100" }, { actor: holder.actor })).toMatchObject({ ok: false, code: "insufficient" }); // released, not yet confirmed
    expect((await dashboard(holder.co.id)).available.GBP ?? 0n).toBe(0n);
    const sent0 = (await opsBoard()).steps.sent?.byCurrency.find((c) => c.currency === "GBP")?.minor ?? 0n;
    await recordRelease({ holdId: hold.id, reference: "TRF-POST" }, { actor: op });
    expect(((await opsBoard()).steps.sent?.byCurrency.find((c) => c.currency === "GBP")?.minor ?? 0n) - sent0).toBe(60000n + takeRate(60000n));
    expect((await dashboard(poster.co.id)).direction.paidOut).toEqual({ GBP: 60000n + takeRate(60000n) }); // £600 and its £72 fee of the £1,120 left the payer; £448 came back
    expect((await dashboard(holder.co.id)).available).toEqual({ GBP: 60000n }); // the worker keeps the whole share
    const usdc = shows(await addPayoutDestination({ label: "Wallet", currency: "USDC", details: "0xabc0000000000000000000000000000000000def" }, { actor: holder.actor })).destinationId;
    expect((await db().selectFrom("payout_destinations").select("rail").where("id", "=", usdc).executeTakeFirstOrThrow()).rail).toBe("usdc");
    await balanced();
  });

  it("a hold not yet paid in follows a new price, never a new currency or new terms (review 2026-10-17 M2, S1)", async () => {
    await fields();
    const poster = await company();
    const out = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "100000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    expect(await edit({ jobId: out.jobId, currency: "USDC" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "hold-terms" });
    expect(await edit({ jobId: out.jobId, paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 } }, { actor: poster.actor })).toMatchObject({ ok: false, code: "hold-terms" });
    expect((await edit({ jobId: out.jobId, price: "120000" }, { actor: poster.actor })).ok).toBe(true);
    expect((await holdForJob(out.jobId))!).toMatchObject({ state: "pending", amount: 120000n + takeRate(120000n), fee_held_minor: takeRate(120000n).toString(), currency: "GBP" }); // the fee follows the new price
    await fundHold({ holdId: (await holdForJob(out.jobId))!.id }, { actor: poster.actor }); // the payer now holds a reference for £1,200
    expect(await edit({ jobId: out.jobId, price: "90000" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "instructions-given" });
  });

  it("payouts: a destination pays out only its own currency and only what is available; settling books the ledger", async () => {
    // review 13 C3, C4
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    const op = await operator();
    await fundHold({ holdId: hold.id }, { actor: poster.actor });
    await confirmReceipt({ holdId: hold.id, reference: "R3" }, { actor: op });
    await deliver({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: poster.actor });
    await recordRelease({ holdId: hold.id, reference: "TRF-P" }, { actor: op });
    const eur = shows(await addPayoutDestination({ label: "EUR account", currency: "EUR", details: "DE89370400440532013000" }, { actor: holder.actor })).destinationId;
    const gbp = shows(await addPayoutDestination({ label: "GBP account", currency: "GBP", details: "12-34-56 12345678" }, { actor: holder.actor })).destinationId;
    const wrong = await requestPayout({ destinationId: eur, amount: "1000" }, { actor: holder.actor });
    expect(wrong.ok).toBe(false); if (!wrong.ok) expect(wrong.says).toContain("no conversion");
    expect(await requestPayout({ destinationId: gbp, amount: "100001" }, { actor: holder.actor })).toMatchObject({ ok: false, code: "insufficient" });
    const p = shows(await requestPayout({ destinationId: gbp, amount: "90000" }, { actor: holder.actor })).payoutId;
    expect((await dashboard(holder.co.id)).available).toEqual({ GBP: 10000n });
    const stored = await db().selectFrom("payout_destinations").select("rail_ref").where("id", "=", gbp).executeTakeFirstOrThrow();
    expect(stored.rail_ref).not.toBe("12-34-56 12345678"); // at rest the account details are ciphertext (security review M6)
    expect((await opsMoney()).payouts.map((x) => [x.id, x.destination])).toEqual([[p, "12-34-56 12345678"]]); // the operator who sends it reads them
    // stored under another key it is said so, never shown as ciphertext posing as the account (26 Q-18)
    const [iv, tag, body] = stored.rail_ref.split(".");
    await db().updateTable("payout_destinations").set({ rail_ref: `${iv}.${tag!.slice(0, 5)}${tag![5] === "A" ? "B" : "A"}${tag!.slice(6)}.${body}` }).where("id", "=", gbp).execute();
    expect((await opsMoney()).payouts.find((x) => x.id === p)!.destination).toBe(UNOPENED);
    await db().updateTable("payout_destinations").set({ rail_ref: stored.rail_ref }).where("id", "=", gbp).execute();
    expect((await recordPayout({ payoutId: p, reference: "PO-1", state: "settled" }, { actor: op })).ok).toBe(true);
    expect((await db().selectFrom("notifications").select("title").where("person_id", "=", holder.p.id).where("kind", "=", "payout.settled").executeTakeFirstOrThrow()).title).toBe("Your payout of £900 was paid out"); // a sentence, not "payout settled" (26 N-19)
    expect((await dashboard(holder.co.id)).available).toEqual({ GBP: 10000n });
    await balanced();
  });

  it("removing a destination: only a live one of your own, never while a payout to it is on its way; a manager is told payouts are the owner's (26 Q-2, Q-24, Q-26)", async () => {
    // @spec §People inside a company (manager posts, accepts, messages); design/26-gaps/quality Q-2, Q-26
    await fields();
    const poster = await company(); const holder = await company(); const other = await company();
    const dest = shows(await addPayoutDestination({ label: "GBP account", currency: "GBP", details: "12-34-56 12345678" }, { actor: holder.actor })).destinationId;
    const manager = await actorFor(holder.p.id, holder.co.id, "manager");
    for (const o of [await addPayoutDestination({ label: "Mine", currency: "GBP", details: "11-22-33 44556677" }, { actor: manager }), await removePayoutDestination({ destinationId: dest }, { actor: manager }), await requestPayout({ destinationId: dest, amount: "1" }, { actor: manager })])
      expect(o).toMatchObject({ ok: false, code: "not-allowed", says: "Only an owner can manage payouts and where money is paid." });
    expect(await removePayoutDestination({ destinationId: dest }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" }); // someone else's
    expect(await removePayoutDestination({ destinationId: crypto.randomUUID() }, { actor: holder.actor })).toMatchObject({ ok: false, code: "not-found" });
    // a payout requested to it holds it in place until that payout is done
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!; const op = await operator();
    await fundHold({ holdId: hold.id }, { actor: poster.actor }); await confirmReceipt({ holdId: hold.id, reference: "R-RM" }, { actor: op });
    await deliver({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: poster.actor });
    await recordRelease({ holdId: hold.id, reference: "TRF-RM" }, { actor: op });
    const p = shows(await requestPayout({ destinationId: dest, amount: "1000" }, { actor: holder.actor })).payoutId;
    expect(await removePayoutDestination({ destinationId: dest }, { actor: holder.actor })).toMatchObject({ ok: false, code: "payout-open" });
    await recordPayout({ payoutId: p, reference: "PO-RM", state: "settled" }, { actor: op });
    expect(await removePayoutDestination({ destinationId: dest }, { actor: holder.actor })).toMatchObject({ ok: true });
    expect((await db().selectFrom("payout_destinations").select("removed_at").where("id", "=", dest).executeTakeFirstOrThrow()).removed_at).not.toBeNull();
    expect(await db().selectFrom("events").select("name").where("subject_id", "=", holder.co.id).where("name", "=", "payout_destination.removed").execute()).toHaveLength(1);
    expect(await removePayoutDestination({ destinationId: dest }, { actor: holder.actor })).toMatchObject({ ok: false, code: "not-found" }); // already gone
  });

  it("RAIL_CRYPTO=off takes USDC off new jobs, new payment kinds and new payout destinations; a job already in USDC may still be edited (26 Q-5)", async () => {
    await fields();
    const me = await company();
    const usdcJob = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "100000", currency: "USDC", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["usdc"], upfrontPct: 0 }, visibility: "public" }, { actor: me.actor }));
    const e = env(); const was = e.RAIL_CRYPTO; e.RAIL_CRYPTO = "off";
    try {
      const body = { title: "Index the bridge", description: "", fieldId: "PR", price: "100000", deadline: tomorrow(), criteria: [{ text: "Done" }], visibility: "public" as const };
      expect(await post({ ...body, currency: "USDC", paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 } }, { actor: me.actor })).toMatchObject({ ok: false, code: "rail-off" });
      expect(await post({ ...body, currency: "GBP", paymentTerms: { hold: "none", kinds: ["fiat", "usdc"], upfrontPct: 0 } }, { actor: me.actor })).toMatchObject({ ok: false, code: "rail-off" });
      const gbp = shows(await post({ ...body, currency: "GBP", paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 } }, { actor: me.actor }));
      expect(await edit({ jobId: gbp.jobId, currency: "USDC" }, { actor: me.actor })).toMatchObject({ ok: false, code: "rail-off" });
      expect(await edit({ jobId: usdcJob.jobId, price: "120000" }, { actor: me.actor })).toMatchObject({ ok: true });
      expect(await addPayoutDestination({ label: "Wallet", currency: "USDC", details: "0x1111111111111111111111111111111111111111" }, { actor: me.actor })).toMatchObject({ ok: false, code: "rail-off" });
    } finally { e.RAIL_CRYPTO = was; }
  });
});

describe("stripe webhooks", () => {
  it("signatures verify; a stored event is processed once however often it arrives; an unknown hold is stored with an error, never dropped", async () => {
    // design/08 §Edge cases; review 13 A4
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    const secret = "whsec_test";
    const payload = JSON.stringify({ id: "evt_1", type: "checkout.session.completed", data: { object: { id: "cs_1", payment_status: "paid", payment_intent: "pi_1", amount_total: Number(hold.amount), currency: "gbp", metadata: { hold_id: hold.id } } } });
    expect(verifyStripeSignature(payload, signStripePayloadForTests(payload, secret), secret)).toBe(true);
    expect(verifyStripeSignature(payload, signStripePayloadForTests(payload, "whsec_other"), secret)).toBe(false);
    expect(verifyStripeSignature(payload, signStripePayloadForTests(payload, secret, Date.now() - 600_000), secret)).toBe(false);
    const first = await storeWebhook("stripe", "evt_1", "checkout.session.completed", payload);
    const again = await storeWebhook("stripe", "evt_1", "checkout.session.completed", payload);
    expect(again).toEqual({ id: first.id, duplicate: true, processed: false });
    await processWebhook(first.id);
    await processWebhook(first.id);
    const h = await holdForJob(jobId);
    expect(h).toMatchObject({ state: "held", rail_ref: "pi_1" });
    expect((await db().selectFrom("ledger_entries").select("id").where("hold_id", "=", hold.id).execute()).length).toBe(2);
    await balanced();
    // after release the payee owes what they received and the fee returns (a chargeback while held: "card chargebacks (27 M-4 to M-7)")
    const dispute = (id: string) => storeWebhook("stripe", id, "charge.dispute.created", JSON.stringify({ id, type: "charge.dispute.created", data: { object: { id: `dp_${id}`, payment_intent: "pi_1", metadata: { hold_id: hold.id } } } }));
    await db().updateTable("holds").set({ state: "released", rail_release_ref: "tr_1", payee_minor: 100000n, fee_minor: 12000n, released_at: new Date() }).where("id", "=", hold.id).execute();
    await processWebhook((await dispute("evt_d2")).id);
    const cb = await db().selectFrom("ledger_entries").select(["account", "amount"]).where("ref", "=", `chargeback:${hold.id}`).execute();
    expect(cb.map((e) => [e.account.split(":")[0], BigInt(e.amount)])).toEqual(expect.arrayContaining([["external", 112000n], ["company", -100000n], ["platform", -12000n]]));
    expect((await dashboard(holder.co.id)).available).toEqual({ GBP: -100000n });
    await balanced();
    const orphan = await storeWebhook("stripe", "evt_2", "payment_intent.succeeded", JSON.stringify({ id: "evt_2", type: "payment_intent.succeeded", data: { object: { id: "pi_2", metadata: {} } } }));
    await expect(processWebhook(orphan.id)).rejects.toThrow();
    const row = await db().selectFrom("rail_webhooks").select(["processed_at", "error"]).where("id", "=", orphan.id).executeTakeFirstOrThrow();
    expect(row.processed_at).toBeNull();
    expect(row.error).toContain("hold_id");
  });

  it("a payment that does not match the hold's amount or currency leaves it pending with a fault; a changed price voids the old checkout reference", async () => {
    // security review 2026-10-15 H1
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    const short = await storeWebhook("stripe", "evt_short", "checkout.session.completed", JSON.stringify({ id: "evt_short", type: "checkout.session.completed", data: { object: { id: "cs_s", payment_status: "paid", payment_intent: "pi_s", amount_total: 100, currency: "gbp", metadata: { hold_id: hold.id } } } }));
    await processWebhook(short.id);
    expect((await holdForJob(jobId))!.state).toBe("pending");
    expect((await db().selectFrom("events").select("data").where("name", "=", "payment.unmatched").where(sql<boolean>`data->>'ref' = 'pi_s'`).executeTakeFirstOrThrow()).data).toMatchObject({ refund: true }); // same currency, short: refunded, no operator line (QA 15 Dec R-1)
    const wrongCur = await storeWebhook("stripe", "evt_cur", "checkout.session.completed", JSON.stringify({ id: "evt_cur", type: "checkout.session.completed", data: { object: { id: "cs_c", payment_status: "paid", payment_intent: "pi_c", amount_total: Number(hold.amount), currency: "usd", metadata: { hold_id: hold.id } } } }));
    await processWebhook(wrongCur.id);
    expect((await holdForJob(jobId))!.state).toBe("pending");
    expect((await db().selectFrom("faults").select("message").where("route", "=", "webhook:stripe").orderBy("at", "desc").executeTakeFirst())?.message).toContain("left pending");
    const exact = await storeWebhook("stripe", "evt_ok", "checkout.session.completed", JSON.stringify({ id: "evt_ok", type: "checkout.session.completed", data: { object: { id: "cs_ok", payment_status: "paid", payment_intent: "pi_ok", amount_total: Number(hold.amount), currency: "gbp", metadata: { hold_id: hold.id } } } }));
    await processWebhook(exact.id);
    expect((await holdForJob(jobId))!).toMatchObject({ state: "held", rail_ref: "pi_ok" });
    await balanced();
  });

  it("a webhook that raises a fault with one pooled connection finishes, and the fault is written after the transaction (24 L-2)", async () => {
    // design/24-gaps/reliability L-2
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    const short = await storeWebhook("stripe", "evt_l2_short", "checkout.session.completed", JSON.stringify({ id: "evt_l2_short", type: "checkout.session.completed", data: { object: { id: "cs_l2", payment_status: "paid", payment_intent: "pi_l2", amount_total: 1, currency: "gbp", metadata: { hold_id: hold.id } } } }));
    const held = await storeWebhook("stripe", "evt_l2_dp", "charge.dispute.created", JSON.stringify({ id: "evt_l2_dp", type: "charge.dispute.created", data: { object: { id: "dp_l2", metadata: { hold_id: hold.id } } } }));
    const normal = db();
    const one = new Kysely<DB>({ dialect: new PostgresDialect({ pool: new Pool({ connectionString: env().DATABASE_URL, max: 1 }) }) });
    setDb(one, env().DATABASE_URL);
    const inTime = (p: Promise<unknown>) => Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("waited on itself")), 5000))]);
    try {
      await inTime(processWebhook(short.id));
      await inTime(processWebhook(held.id));
    } finally { setDb(normal, env().DATABASE_URL); await one.destroy(); }
    const msgs = (await db().selectFrom("faults").select("message").where("route", "=", "webhook:stripe").where("message", "like", `%${hold.id}%`).execute()).map((f) => f.message);
    expect(msgs).toEqual(expect.arrayContaining([expect.stringContaining("nothing booked")]));
    expect((await db().selectFrom("rail_webhooks").select("processed_at").where("id", "in", [short.id, held.id]).execute()).every((w) => w.processed_at)).toBe(true);
    expect((await holdForJob(jobId))!.state).toBe("pending");
  });

  it("a USDC job holds on the usdc rail: instructions name the coin and the memo, the operator confirms the transfer, release waits on the operator", async () => {
    // SCOPE p4 "Payments: crypto and neobank options built into the core flow"; design/08 §Rails
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId, code } = await postAndAccept(poster.actor, holder.actor, { currency: "USDC", price: "250000000", paymentTerms: { hold: "on_accept", kinds: ["usdc"], upfrontPct: 0 } });
    const hold = (await holdForJob(jobId))!;
    expect(hold).toMatchObject({ rail: "usdc", currency: "USDC", amount: 250000000n, state: "pending" });
    const f = await fundHold({ holdId: hold.id }, { actor: poster.actor });
    expect(f.ok).toBe(true); if (f.ok) { expect(f.says).toContain("USDC"); expect(f.says).toContain(`PT-${code}-`); }
    const reference = (shows(f) as { reference: string | null }).reference!;
    expect((await opsMoney()).receipts.map((h) => h.id)).toContain(hold.id); // the operator can see it to confirm it
    expect((await confirmReceipt({ holdId: hold.id, reference: `${reference} 0xabc123` }, { actor: await operator() })).ok).toBe(true);
    expect((await holdForJob(jobId))!.state).toBe("held");
    await balanced();
  });
});

/** A Stripe-like rail: one session per idempotency key, a checkout that can be looked up, refunds by payment reference. */
function fakeStripe(opts: { during?: () => Promise<void> } = {}) {
  const sessions = new Map<string, { id: string; amount: bigint; open: boolean }>();
  const made: string[] = []; const refunded: string[] = [];
  const port: PaymentRail = {
    ...manualRail, name: "stripe",
    async createHold(h: RailHold, o) {
      await opts.during?.();
      const key = o.idempotencyKey ?? crypto.randomUUID();
      if (!sessions.has(key)) { sessions.set(key, { id: `cs_${sessions.size + 1}`, amount: h.amount, open: true }); made.push(key); }
      const s = sessions.get(key)!;
      return { status: "redirect", href: `https://pay.test/${s.id}`, ref: s.id };
    },
    async checkout(ref) { const s = [...sessions.values()].find((x) => x.id === ref); return s ? { open: s.open, href: `https://pay.test/${s.id}`, amount: s.amount } : { open: false, href: null, amount: null }; },
    async refundPayment(ref) { refunded.push(ref); return { status: "done", ref: `re_${ref}` }; },
  };
  return { port, sessions, made, refunded };
}

describe("reliability review 24 (money)", () => {
  const paidEvent = (id: string, holdId: string, pi: string, amount: number) => storeWebhook("stripe", id, "checkout.session.completed", JSON.stringify({ id, type: "checkout.session.completed", data: { object: { id: `cs_${id}`, payment_status: "paid", payment_intent: pi, amount_total: amount, currency: "gbp", metadata: { hold_id: holdId } } } }));

  it("funding twice hands out the same open checkout; a second paid checkout is recorded, refunded and raised, never kept (L-3)", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    await db().updateTable("jobs_queue").set({ done_at: new Date() }).where("kind", "=", "money.refundPayment").where("done_at", "is", null).execute(); // refunds queued by earlier tests in this file
    const fake = fakeStripe();
    setRailForTests(fake.port);
    try {
      const [a, b] = await Promise.all([fundHold({ holdId: hold.id }, { actor: poster.actor }), fundHold({ holdId: hold.id }, { actor: poster.actor })]);
      expect(a.ok && b.ok).toBe(true);
      expect(a.ok && b.ok && a.href === b.href).toBe(true); // a double click: one session, by the idempotency key
      const c = await fundHold({ holdId: hold.id }, { actor: poster.actor });
      expect(c).toMatchObject({ ok: true, href: "https://pay.test/cs_1" }); // a later press reuses the open one
      expect(fake.made.length).toBe(1);
      fake.sessions.forEach((s) => { s.open = false; }); // expired: the next press makes a new one under a new key
      expect(await fundHold({ holdId: hold.id }, { actor: poster.actor })).toMatchObject({ ok: true, href: "https://pay.test/cs_2" });
      expect((await holdForJob(jobId))!.rail_ref).toBe("cs_2");

      await processWebhook((await paidEvent("evt_p1", hold.id, "pi_first", Number(hold.amount))).id);
      expect(await holdForJob(jobId)).toMatchObject({ state: "held", rail_ref: "pi_first" });
      const second = await paidEvent("evt_p2", hold.id, "pi_second", Number(hold.amount));
      await processWebhook(second.id);
      expect(await holdForJob(jobId)).toMatchObject({ state: "held", rail_ref: "pi_first" });
      expect((await db().selectFrom("rail_webhooks").select("processed_at").where("id", "=", second.id).executeTakeFirstOrThrow()).processed_at).not.toBeNull();
      expect((await db().selectFrom("events").select("data").where("name", "=", "payment.unmatched").where("subject_id", "=", hold.id).execute()).length).toBe(1);
      expect(await db().selectFrom("faults").select("message").where("message", "like", "%pi_second%").executeTakeFirst()).toBeUndefined(); // refunded automatically: no operator line (QA 15 Dec R-1)
      // the same payment's other event (intent succeeded) is not a second payment
      const twin = await storeWebhook("stripe", "evt_p1b", "payment_intent.succeeded", JSON.stringify({ id: "evt_p1b", type: "payment_intent.succeeded", data: { object: { id: "pi_first", amount_received: Number(hold.amount), currency: "gbp", metadata: { hold_id: hold.id } } } }));
      await processWebhook(twin.id);
      expect((await db().selectFrom("events").select("id").where("name", "=", "payment.unmatched").where("subject_id", "=", hold.id).execute()).length).toBe(1);
      await runOnce(10_000, "test");
      expect(fake.refunded).toEqual(["pi_second"]);
      expect((await db().selectFrom("events").select("id").where("name", "=", "payment.refunded").where("subject_id", "=", hold.id).execute()).length).toBe(1);
      expect((await db().selectFrom("ledger_entries").select("id").where("hold_id", "=", hold.id).execute()).length).toBe(2); // booked once
      await balanced();
    } finally { setRailForTests(null); }
  });

  it("a price edited while the payment page is being made refuses the fund instead of storing a checkout for the old amount (L-15)", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const out = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "100000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    const hold = (await holdForJob(out.jobId))!;
    let once = false;
    const fake = fakeStripe({ during: async () => { if (once) return; once = true; expect((await edit({ jobId: out.jobId, price: "120000" }, { actor: poster.actor })).ok).toBe(true); } });
    setRailForTests(fake.port);
    try {
      // the rail is called with no row locked, so the edit is not blocked behind it; the fund then sees the new amount and stops
      expect(await fundHold({ holdId: hold.id }, { actor: poster.actor })).toMatchObject({ ok: false, code: "price-changed" });
      expect(await holdForJob(out.jobId)).toMatchObject({ amount: 120000n + takeRate(120000n), rail_ref: null, state: "pending" });
      expect(await fundHold({ holdId: hold.id }, { actor: poster.actor })).toMatchObject({ ok: true });
      expect(fake.sessions.size).toBe(2);
      expect([...fake.sessions.values()].map((s) => s.amount)).toEqual([100000n + takeRate(100000n), 120000n + takeRate(120000n)]); // the checkout asks for the price and the fee
      void holder;
    } finally { setRailForTests(null); }
  });

  it("a second operator confirming a receipt: the same reference is a no-op without a second audit row, another is refused (L-21)", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    const op = await operator(); const op2 = await operator();
    expect((await confirmReceipt({ holdId: hold.id, reference: "BANK-1" }, { actor: op })).ok).toBe(true);
    const same = await confirmReceipt({ holdId: hold.id, reference: "BANK-1" }, { actor: op2 });
    expect(same).toMatchObject({ ok: true }); if (same.ok) expect(same.says).toContain("already recorded");
    expect(await confirmReceipt({ holdId: hold.id, reference: "BANK-2" }, { actor: op2 })).toMatchObject({ ok: false, code: "already-held" });
    expect((await db().selectFrom("admin_actions").select("id").where("action", "=", "money.confirmReceipt").where("subject_id", "=", hold.id).execute()).length).toBe(1);
    expect((await holdForJob(jobId))!.rail_ref).toBe("BANK-1");
    await balanced();
  });

  it("a stored webhook that was never applied is applied on Stripe's retry and by the sweep (L-9)", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    const payload = JSON.stringify({ id: "evt_l9", type: "checkout.session.completed", data: { object: { id: "cs_l9", payment_status: "paid", payment_intent: "pi_l9", amount_total: Number(hold.amount), currency: "gbp", metadata: { hold_id: hold.id } } } });
    const first = await storeWebhook("stripe", "evt_l9", "checkout.session.completed", payload); // stored; processing and the queue then failed
    expect(await storeWebhook("stripe", "evt_l9", "checkout.session.completed", payload)).toEqual({ id: first.id, duplicate: true, processed: false });
    await db().updateTable("rail_webhooks").set({ received_at: new Date(Date.now() - 10 * 60_000) }).where("id", "=", first.id).execute();
    await sweepWebhooks();
    expect((await db().selectFrom("jobs_queue").select("id").where("kind", "=", "rails.process").where(sql<boolean>`payload->>'webhookId' = ${first.id}`).execute()).length).toBe(1);
    await sweepWebhooks(); // one waiting row is enough
    expect((await db().selectFrom("jobs_queue").select("id").where("kind", "=", "rails.process").where(sql<boolean>`payload->>'webhookId' = ${first.id}`).execute()).length).toBe(1);
    await runOnce(10_000, "test");
    expect(await holdForJob(jobId)).toMatchObject({ state: "held", rail_ref: "pi_l9" });
    expect(await storeWebhook("stripe", "evt_l9", "checkout.session.completed", payload)).toEqual({ id: first.id, duplicate: true, processed: true });
  });

  it("a plan paid after it was cancelled, or a payment naming no known hold, is a fault and marked processed, not retried into silence (L-19)", async () => {
    const owner = await company();
    const subId = crypto.randomUUID();
    await db().insertInto("subscriptions").values({ id: subId, company_id: owner.co.id, plan_code: "standard", state: "cancelled", rail: "stripe", cancelled_at: new Date() }).execute();
    const fake = fakeStripe();
    setRailForTests(fake.port);
    try {
      const w = await paidEvent("evt_plan", subId, "pi_plan", 1000);
      await processWebhook(w.id);
      await processWebhook((await storeWebhook("stripe", "evt_plan_pi", "payment_intent.succeeded", JSON.stringify({ id: "evt_plan_pi", type: "payment_intent.succeeded", data: { object: { id: "pi_plan", amount_received: 1000, currency: "gbp", metadata: { hold_id: subId } } } }))).id);
      expect((await db().selectFrom("rail_webhooks").select("processed_at").where("id", "=", w.id).executeTakeFirstOrThrow()).processed_at).not.toBeNull();
      expect((await db().selectFrom("subscriptions").select("state").where("id", "=", subId).executeTakeFirstOrThrow()).state).toBe("cancelled");
      expect((await db().selectFrom("events").select("data").where("name", "=", "payment.unmatched").where(sql<boolean>`data->>'ref' = 'pi_plan'`).executeTakeFirstOrThrow()).data).toMatchObject({ why: expect.stringContaining("cancelled") });
      await runOnce(10_000, "test");
      expect(fake.refunded).toEqual(["pi_plan"]);
      expect((await db().selectFrom("notifications").select(["title", "body"]).where("person_id", "=", owner.p.id).where("kind", "=", "payment.unmatched").execute())).toEqual([{ title: `${fmt(1000n, "GBP")} paid for your plan was not taken`, body: "The plan was cancelled before the payment came in, so it is being returned to the card that paid." }]);
      expect((await strayPlanPayments(owner.co.id, false)).map(strayLine)).toEqual([`${fmt(1000n, "GBP")} paid that was not taken was returned to your card`]);
      const invId = crypto.randomUUID();
      await db().insertInto("investor_subscriptions").values({ id: invId, company_id: owner.co.id, plan_code: "investor", state: "cancelled", rail: "stripe", cancelled_at: new Date() }).execute();
      await processWebhook((await paidEvent("evt_inv", invId, "pi_inv", 19900)).id);
      expect(await db().selectFrom("notifications").select(["title", "href"]).where("person_id", "=", owner.p.id).where("title", "like", "%investor plan%").execute()).toEqual([{ title: `${fmt(19900n, "GBP")} paid for your investor plan was not taken`, href: "/premium?for=investor" }]);
      expect((await strayPlanPayments(owner.co.id, true)).map((x) => x.state)).toEqual(["returning"]);
      const ghostId = crypto.randomUUID();
      const ghost = await paidEvent("evt_ghost", ghostId, "pi_ghost", 1000);
      await processWebhook(ghost.id); // resolves: nothing to retry
      await processWebhook((await storeWebhook("stripe", "evt_ghost_pi", "payment_intent.succeeded", JSON.stringify({ id: "evt_ghost_pi", type: "payment_intent.succeeded", data: { object: { id: "pi_ghost", amount_received: 1000, currency: "gbp", metadata: { hold_id: ghostId } } } }))).id);
      expect(await db().selectFrom("faults").select("id").where("message", "like", "%pi_ghost%").execute()).toHaveLength(1);
      expect((await db().selectFrom("rail_webhooks").select("processed_at").where("id", "=", ghost.id).executeTakeFirstOrThrow()).processed_at).not.toBeNull();
      expect((await db().selectFrom("faults").select("message").where("message", "like", "%pi_ghost%").executeTakeFirst())?.message).toContain("does not exist");
      await runOnce(10_000, "test");
      expect(fake.refunded).toEqual(["pi_plan", "pi_inv"]); // never refunded blind: it may be another environment's payment
    } finally { setRailForTests(null); }
  });

  it("a chargeback waits for a payout request holding the company's lock; a payout moves forward only (L-20)", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    const op = await operator();
    await confirmReceipt({ holdId: hold.id, reference: "R-L20" }, { actor: op });
    await deliver({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: poster.actor });
    await recordRelease({ holdId: hold.id, reference: "TRF-L20" }, { actor: op });
    const cb = await storeWebhook("stripe", "evt_cb", "charge.dispute.created", JSON.stringify({ id: "evt_cb", type: "charge.dispute.created", data: { object: { id: "dp_1", metadata: { hold_id: hold.id } } } }));
    let release!: () => void;
    const held = new Promise<void>((r) => { release = r; });
    const locker = db().transaction().execute(async (t) => { await sql`select pg_advisory_xact_lock(hashtext(${holder.co.id}))`.execute(t); await held; });
    await new Promise((r) => setTimeout(r, 100));
    const booking = processWebhook(cb.id);
    await new Promise((r) => setTimeout(r, 300));
    expect((await db().selectFrom("ledger_entries").select("id").where("ref", "=", `chargeback:${hold.id}`).execute()).length).toBe(0); // waiting on the lock
    release(); await locker; await booking;
    expect((await db().selectFrom("ledger_entries").select("id").where("ref", "=", `chargeback:${hold.id}`).execute()).length).toBe(3);
    await balanced();

    const dest = shows(await addPayoutDestination({ label: "GBP account", currency: "GBP", details: "12-34-56 12345678" }, { actor: poster.actor })).destinationId;
    await db().insertInto("ledger_entries").values([{ id: crypto.randomUUID(), account: `company:${poster.co.id}`, company_id: poster.co.id, amount: 5000n, currency: "GBP", kind: "adjustment", ref: `t:${poster.co.id}` }, { id: crypto.randomUUID(), account: "platform:fees", company_id: null, amount: -5000n, currency: "GBP", kind: "adjustment", ref: `t:${poster.co.id}` }]).execute();
    const p = shows(await requestPayout({ destinationId: dest, amount: "5000" }, { actor: poster.actor })).payoutId;
    expect((await recordPayout({ payoutId: p, reference: "PO-SENT", state: "sent" }, { actor: op })).ok).toBe(true);
    expect(await recordPayout({ payoutId: p, reference: "PO-AGAIN", state: "sent" }, { actor: op })).toMatchObject({ ok: false, code: "bad-transition" });
    expect((await db().selectFrom("payouts").select("rail_ref").where("id", "=", p).executeTakeFirstOrThrow()).rail_ref).toBe("PO-SENT");
    expect((await recordPayout({ payoutId: p, reference: "PO-DONE", state: "settled" }, { actor: op })).ok).toBe(true);
    await balanced();
  });

  it("ledger rows are append-only in the database itself (L-24)", async () => {
    const owner = await company();
    const ref = `t:${crypto.randomUUID()}`;
    await tx((t) => import("../acts/ledger").then(({ book }) => book(t, ref, "GBP", [{ account: `company:${owner.co.id}`, companyId: owner.co.id, amount: 100n, kind: "adjustment" }, { account: "platform:fees", amount: -100n, kind: "adjustment" }])));
    await expect(db().updateTable("ledger_entries").set({ amount: 999n }).where("ref", "=", ref).execute()).rejects.toThrow(/never edited or deleted/);
    await expect(db().deleteFrom("ledger_entries").where("ref", "=", ref).execute()).rejects.toThrow(/never edited or deleted/);
    expect((await db().selectFrom("ledger_entries").select("amount").where("ref", "=", ref).execute()).map((e) => BigInt(e.amount)).sort()).toEqual([-100n, 100n]);
  });
});

describe("money figures beyond one page of holds (25 F-3)", () => {
  // 520 holds paid in by one company, plus some for it and a few released: every figure is the whole, every list a page
  it("sums every hold in SQL, counts every list, and caps and pages each list", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const jobs: { id: string; code: string; company_id: string; holder_company_id: string; title: string; field_id: string; price: number; currency: string; state: string; posted_at: Date; accepted_at: Date }[] = [];
    const holds: { id: string; job_id: string; payer_company_id: string; payee_company_id: string; amount: number; currency: string; rail: string; state: string; rail_release_ref?: string; payee_minor?: number; fee_minor?: number; created_at: Date }[] = [];
    const t0 = Date.now() - 86400_000;
    const add = (i: number, state: string, jobState: string, payer: string, payee: string, over: Partial<(typeof holds)[number]> = {}) => {
      const id = crypto.randomUUID();
      jobs.push({ id, code: `J-MX${String(i).padStart(3, "0")}${id.slice(-3).toUpperCase().replace(/[^A-Z0-9]/g, "X")}` /* the index keeps 600 codes apart: six random characters collided about once in a hundred runs */, company_id: payer, holder_company_id: payee, title: `Bulk ${i}`, field_id: "PR", price: 1000, currency: "GBP", state: jobState, posted_at: new Date(t0), accepted_at: new Date(t0) });
      holds.push({ id: crypto.randomUUID(), job_id: id, payer_company_id: payer, payee_company_id: payee, amount: 1000, currency: "GBP", rail: "manual", state, created_at: new Date(t0 + i * 1000), ...over });
    };
    for (let i = 0; i < 520; i++) add(i, "held", "accepted", poster.co.id, holder.co.id);
    for (let i = 520; i < 580; i++) add(i, "pending", "accepted", poster.co.id, holder.co.id);
    for (let i = 580; i < 600; i++) add(i, "released", "paid", poster.co.id, holder.co.id, { rail_release_ref: `R-${i}`, payee_minor: 975, fee_minor: 25 });
    await db().insertInto("jobs").values(jobs).execute();
    await db().insertInto("holds").values(holds).execute();

    const p = await dashboard(poster.co.id);
    expect(p.direction.paidInHeld).toEqual({ GBP: 520_000n }); // past 500 holds the old JS sums stopped at the 500th
    expect(p.totals.held).toEqual({ GBP: 520_000n });
    expect(p.direction.toFund).toEqual({ GBP: 60_000n });
    expect(p.totals.owing).toEqual({ GBP: 60_000n });
    expect(p.direction.paidOut).toEqual({ GBP: 20_000n });
    expect(p.n).toMatchObject({ all: 600, paidInHeld: 520, toFund: 60, paidOut: 20, paid: 20 });
    expect(p.paidInHeld).toHaveLength(MONEY_LIST); expect(p.toFund).toHaveLength(MONEY_LIST); expect(p.settled).toHaveLength(20);
    expect(p.paidInHeld[0]!.title).toBe("Bulk 519"); // newest first

    const h = await dashboard(holder.co.id);
    expect(h.direction.heldForYouNow).toEqual({ GBP: 520_000n });
    expect(h.direction.received).toEqual({ GBP: 19_500n });
    expect(h.totals.settled).toEqual({ GBP: 19_500n });
    expect(h.n.heldForYouNow).toBe(520); expect(h.heldForYouNow).toHaveLength(MONEY_LIST);

    const board = await moneyBoard(poster.co.id);
    expect(board.positions).toEqual([expect.objectContaining({ currency: "GBP", held: 520_000n, owing: 60_000n, paidOut: 20_000n, jobs: 600 })]);
    expect(board.where[0]!.parts.find((x) => x.key === "paidIn")).toEqual({ key: "paidIn", value: 520_000n, n: 520 });
    expect(board.cascade?.title).toBe("Bulk 599");

    // "see all": every hold of a list is reached, a page at a time, each once
    const seen = new Set<string>(); let before: string | undefined; let pages = 0;
    do { const pg = await holdListPage(poster.co.id, "paidInHeld", { before }); pg.rows.forEach((r) => seen.add(r.id)); before = pg.next ?? undefined; pages++; expect(pg.rows.length).toBeLessThanOrEqual(MONEY_LIST); } while (before);
    expect(seen.size).toBe(520); expect(pages).toBe(Math.ceil(520 / MONEY_LIST));
    expect((await holdListPage(holder.co.id, "paidInHeld")).rows).toEqual([]); // the holder paid nothing in
  });
});

describe("every money figure from one hold per state and rail (26 Q-25)", () => {
  it("seeds a hold in each state, released both confirmed and not, a split and a USDC hold, and checks each figure for payer and payee", async () => {
    await fields();
    const P = await company(); const Q = await company();
    const t0 = Date.now() - 86400_000; let i = 0;
    const jobs: Record<string, unknown>[] = []; const holds: Record<string, unknown>[] = [];
    const add = (name: string, state: string, jobState: string, amount: number, over: Record<string, unknown> = {}) => {
      const id = crypto.randomUUID(); i++;
      jobs.push({ id, code: `J-FG${id.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: P.co.id, holder_company_id: Q.co.id, title: name, field_id: "PR", price: amount, currency: over.currency ?? "GBP", state: jobState, posted_at: new Date(t0), accepted_at: new Date(t0) });
      holds.push({ id: crypto.randomUUID(), job_id: id, payer_company_id: P.co.id, payee_company_id: Q.co.id, amount, currency: "GBP", rail: "manual", state, created_at: new Date(t0 + i * 1000), ...over });
      return id;
    };
    add("pending", "pending", "accepted", 1);
    add("held", "held", "accepted", 10);
    add("frozen", "frozen", "disputed", 100);
    const sending = add("released, not confirmed", "released", "confirmed", 1000, { payee_minor: 975, fee_minor: 25 });
    const done = add("released, confirmed", "released", "paid", 10000, { payee_minor: 9750, fee_minor: 250, rail_release_ref: "TRF-E" });
    add("split, confirmed", "split", "paid", 100000, { payee_minor: 40000, fee_minor: 1000, rail_release_ref: "TRF-F" });
    add("refunded, not confirmed", "refunded", "handed_back", 1000000);
    add("refunded, confirmed", "refunded", "handed_back", 10000000, { rail_release_ref: "TRF-H" });
    add("usdc held", "held", "accepted", 7, { currency: "USDC", rail: "usdc" });
    await db().insertInto("jobs").values(jobs as never).execute();
    await db().insertInto("holds").values(holds as never).execute();

    const p = (await moneyFigures(P.co.id)).sum;
    expect(p).toMatchObject({
      all: { GBP: 11111111n, USDC: 7n }, toFund: { GBP: 1n }, paidIn: { GBP: 1110n, USDC: 7n }, paidInHeld: { GBP: 110n, USDC: 7n }, sendingFromYou: { GBP: 1000n },
      paidOut: { GBP: 51000n }, held: { GBP: 110n, USDC: 7n }, settled: { GBP: 51000n }, paid: { GBP: 111000n }, refunds: { GBP: 11000000n }, refundPending: { GBP: 1000000n },
      owing: { GBP: 1n },
    });
    for (const k of ["toTick", "heldForYou", "received", "unconfirmedToYou"] as const) expect(p[k], k).toEqual({});
    const q = (await moneyFigures(Q.co.id)).sum;
    expect(q).toMatchObject({
      heldForYou: { GBP: 1085n, USDC: 7n }, heldForYouNow: { GBP: 110n, USDC: 7n }, sendingToYou: { GBP: 975n }, received: { GBP: 49750n }, unconfirmedToYou: { GBP: 975n },
      owed: { GBP: 1075n }, settled: { GBP: 49750n }, beingSent: { GBP: 975n },
    });
    for (const k of ["toFund", "paidOut", "paidInHeld", "refundPending"] as const) expect(q[k], k).toEqual({});
    // the "released, not confirmed" rule is one: the payable balance leaves out exactly what the figure calls unconfirmed
    expect(await tx((t) => availableBalance(t, Q.co.id, "GBP"))).toBe(-975n);
    const mine = await holdsOf(P.co.id);
    expect(mine).toHaveLength(9);
    expect(mine.filter((h) => h.releasePending).map((h) => h.title)).toEqual(["released, not confirmed"]);
    expect(mine.filter((h) => h.refundPending).map((h) => h.title)).toEqual(["refunded, not confirmed"]);
    expect((await holdForJob(sending))!.releasePending).toBe(true); expect((await holdForJob(done))!.releasePending).toBe(false);
    // payouts and the work invoice read back what was written
    const dest = crypto.randomUUID();
    await db().insertInto("payout_destinations").values({ id: dest, company_id: Q.co.id, rail: "manual", label: "GBP account", masked: "…5678", rail_ref: "x", currency: "GBP" }).execute();
    await db().insertInto("payouts").values({ id: crypto.randomUUID(), company_id: Q.co.id, amount: 500, currency: "GBP", rail: "manual", destination_id: dest }).execute();
    expect(await payoutsOf(Q.co.id)).toEqual([expect.objectContaining({ amount: 500n, currency: "GBP", state: "requested", label: "GBP account", masked: "…5678" })]);
    expect(await payoutsOf(P.co.id)).toEqual([]);
    await db().insertInto("invoices").values({ id: crypto.randomUUID(), job_id: done, number: `INV-Q25-${done.slice(-6)}`, amount: 10000, currency: "GBP", to_company_id: P.co.id }).execute();
    expect(await invoiceForJob(done)).toEqual({ number: `INV-Q25-${done.slice(-6)}`, amount: expect.anything(), currency: "GBP" });
    expect(await invoiceForJob(sending)).toBeUndefined();
  });
});

describe("a dispute with nothing held (27 S-1)", () => {
  it("no hold: the poster is not told of frozen money; the operator lists it, refuses a split and decides whose account stands; no ledger moves", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator();
    const { jobId, code } = await postAndAccept(poster.actor, holder.actor, { paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 } });
    await deliver({ jobId }, { actor: holder.actor });
    const said = await dispute({ jobId, reason: "Half the events are missing" }, { actor: poster.actor });
    expect(said.ok && said.says).toBe("Disputed with your reason. Nothing is held on this job; an operator reads both sides and decides whose account of the work stands.");
    expect((await opsMoney()).disputedJobs).toEqual([expect.objectContaining({ id: jobId, code, hold_state: null, reason: "Half the events are missing" })]);
    expect(await decideDispute({ jobId, decision: "split", payeeMinor: "500", reason: "Half met" }, { actor: op })).toMatchObject({ ok: false, code: "nothing-held" });
    expect((await decideDispute({ jobId, decision: "release", reason: "The events are all there" }, { actor: op })).ok).toBe(true);
    expect(await db().selectFrom("jobs").select(["state", "decided_by_operator"]).where("id", "=", jobId).executeTakeFirstOrThrow()).toEqual({ state: "confirmed", decided_by_operator: true });
    expect((await opsMoney()).disputedJobs.map((j) => j.id)).not.toContain(jobId);
    expect(await db().selectFrom("ledger_entries").select("id").where("job_id", "=", jobId).execute()).toEqual([]);
    for (const who of [poster.p.id, holder.p.id]) {
      const n = await db().selectFrom("notifications").select(["title", "body"]).where("person_id", "=", who).where("kind", "=", "dispute.decided").executeTakeFirstOrThrow();
      expect(n.title).toBe(`${code}: the dispute was decided`);
      expect(n.body).toBe(`Company ${holder.co.handle}'s account of the work stands: the job is closed as delivered. No money was held through Pantara, so none moves. The reason given: The events are all there.`);
    }
    expect(await decideDispute({ jobId, decision: "release", reason: "again" }, { actor: op })).toMatchObject({ ok: false, code: "not-disputed" });
  });

  it("a hold never funded: the poster's account standing closes the job as not delivered, cancels the hold and counts against the holder", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    expect((await holdForJob(jobId))!.state).toBe("pending");
    await deliver({ jobId }, { actor: holder.actor });
    await dispute({ jobId, reason: "Nothing usable was delivered" }, { actor: poster.actor });
    expect((await opsMoney()).disputedJobs).toEqual([expect.objectContaining({ id: jobId, hold_state: "pending" })]);
    expect((await decideDispute({ jobId, decision: "refund", reason: "Nothing usable" }, { actor: op })).ok).toBe(true);
    expect(await db().selectFrom("jobs").select(["state", "decided_by_operator", "withdrawn_reason"]).where("id", "=", jobId).executeTakeFirstOrThrow()).toEqual({ state: "handed_back", decided_by_operator: true, withdrawn_reason: DECIDED_LINE });
    expect((await holdForJob(jobId))!.state).toBe("cancelled");
    const ev = await db().selectFrom("events").select("data").where("subject_id", "=", jobId).where("name", "=", "dispute.decided").executeTakeFirstOrThrow();
    expect(ev.data).toMatchObject({ decision: "refund", noMoney: true });
    await balanced();
  });

  it("a hold funded after the dispute opened is decided by the job as frozen money", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    await deliver({ jobId }, { actor: holder.actor });
    await dispute({ jobId, reason: "Half the events are missing" }, { actor: poster.actor });
    await fundHold({ holdId: hold.id }, { actor: poster.actor });
    const rec = await confirmReceipt({ holdId: hold.id, reference: "R-LATE" }, { actor: op });
    expect(rec.ok && rec.says).toContain("The job is disputed, so it is frozen for your decision.");
    expect((await holdForJob(jobId))!.state).toBe("frozen"); // frozen the moment it is held (27 M-2)
    expect((await opsMoney()).disputes.map((h) => h.id)).toContain(hold.id);
    expect((await decideDispute({ jobId, decision: "release", reason: "All there" }, { actor: op })).ok).toBe(true);
    expect((await holdForJob(jobId))).toMatchObject({ state: "released", job_state: "confirmed" });
    await balanced();
  });
});

describe("money stress (27 M-1 to M-7)", () => {
  const chargeback = async (holdId: string, ev: string) => { const w = await storeWebhook("stripe", ev, "charge.dispute.created", JSON.stringify({ id: ev, type: "charge.dispute.created", data: { object: { id: `dp_${ev}`, metadata: { hold_id: holdId } } } })); await processWebhook(w.id); };
  const ledgerOf = async (companyId: string) => BigInt((await db().selectFrom("ledger_entries").select((eb) => eb.fn.sum<string>("amount").as("s")).where("company_id", "=", companyId).executeTakeFirst())?.s ?? "0");
  const custody = async (holdId: string) => BigInt((await db().selectFrom("ledger_entries").select((eb) => eb.fn.sum<string>("amount").as("s")).where("hold_id", "=", holdId).where("account", "like", "custody:%").executeTakeFirst())?.s ?? "0");
  /** Funded by the operator and delivered: the repro's starting point. */
  async function funded() {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator();
    const { jobId, code } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    await confirmReceipt({ holdId: hold.id, reference: "BANK-1" }, { actor: op });
    await deliver({ jobId }, { actor: holder.actor });
    return { poster, holder, op, jobId, code, hold };
  }
  async function settled() {
    const s = await funded();
    await confirm({ jobId: s.jobId }, { actor: s.holder.actor }); await confirm({ jobId: s.jobId }, { actor: s.poster.actor });
    await recordRelease({ holdId: s.hold.id, reference: "REL-1" }, { actor: s.op });
    return s;
  }

  it("money paid in after both sides confirmed is released at once, never stuck in custody (M-1)", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    await deliver({ jobId }, { actor: holder.actor });
    await confirm({ jobId }, { actor: holder.actor });
    const c = await confirm({ jobId }, { actor: poster.actor });
    expect(c.ok && c.says).toContain("Once the poster pays it in, it goes straight to the holder.");
    const hold = (await holdForJob(jobId))!;
    expect(hold.state).toBe("pending");
    const f = await fundHold({ holdId: hold.id }, { actor: poster.actor });
    expect(f.ok && f.says).toContain("Both sides already confirmed the work, so it goes to the holder as soon as it is in.");
    const rec = await confirmReceipt({ holdId: hold.id, reference: "BANK-C" }, { actor: op });
    expect(rec.ok && rec.says).toContain("released to the holder");
    expect(await holdForJob(jobId)).toMatchObject({ state: "released", job_state: "confirmed", payee_company_id: holder.co.id });
    expect(await custody(hold.id)).toBe(0n);
    expect((await recordRelease({ holdId: hold.id, reference: "REL-C" }, { actor: op })).ok).toBe(true);
    expect(await holdForJob(jobId)).toMatchObject({ state: "released", job_state: "paid", rail_release_ref: "REL-C" });
    expect(await ledgerOf(holder.co.id)).toBe(100000n - feeFor(100000n, hold.fee_bps));
    await balanced();
  });

  it("a Stripe payment landing after both sides confirmed releases at once too (M-1)", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    await deliver({ jobId }, { actor: holder.actor });
    await confirm({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: poster.actor });
    const hold = (await holdForJob(jobId))!;
    const w = await storeWebhook("stripe", "evt_m1", "checkout.session.completed", JSON.stringify({ id: "evt_m1", type: "checkout.session.completed", data: { object: { id: "cs_m1", payment_status: "paid", payment_intent: "pi_m1", amount_total: Number(hold.amount), currency: "gbp", metadata: { hold_id: hold.id } } } }));
    await processWebhook(w.id);
    expect(await holdForJob(jobId)).toMatchObject({ state: "released", rail_ref: "pi_m1" });
    expect(await custody(hold.id)).toBe(0n);
    await balanced();
  });

  it("money paid in while the job is disputed is frozen at once, so the dispute can be decided by the hold (M-2)", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    await deliver({ jobId }, { actor: holder.actor });
    await dispute({ jobId, reason: "Not done" }, { actor: poster.actor });
    const hold = (await holdForJob(jobId))!;
    expect(await decideDispute({ holdId: hold.id, decision: "refund", reason: "Operator decides" }, { actor: op })).toMatchObject({ ok: false, code: "not-frozen" });
    const f = await fundHold({ holdId: hold.id }, { actor: poster.actor });
    expect(f.ok && f.says).toContain("The job is disputed, so it stays frozen until an operator decides.");
    expect((await confirmReceipt({ holdId: hold.id, reference: "BANK-B" }, { actor: op })).ok).toBe(true);
    expect(await holdForJob(jobId)).toMatchObject({ state: "frozen", job_state: "disputed" });
    expect((await decideDispute({ holdId: hold.id, decision: "refund", reason: "Operator decides" }, { actor: op })).ok).toBe(true);
    expect(await holdForJob(jobId)).toMatchObject({ state: "refunded", job_state: "handed_back" });
    await balanced();
  });

  it("a dispute on a job with no hold is decided by the job (M-3, fixed by 27 S-1)", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator();
    const { jobId } = await postAndAccept(poster.actor, holder.actor, { paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 } });
    await deliver({ jobId }, { actor: holder.actor });
    expect((await dispute({ jobId, reason: "Not done" }, { actor: poster.actor })).ok).toBe(true);
    expect(await holdForJob(jobId)).toBeNull();
    expect(await confirm({ jobId }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-delivered" });
    expect((await decideDispute({ jobId, decision: "refund", reason: "Nothing usable" }, { actor: op })).ok).toBe(true);
    expect((await db().selectFrom("jobs").select("state").where("id", "=", jobId).executeTakeFirstOrThrow()).state).toBe("handed_back");
  });

  it("two chargeback events for one released hold book once, keyed by the hold (M-4)", async () => {
    const { holder, hold } = await settled();
    const before = await ledgerOf(holder.co.id);
    expect(before).toBe(100000n); // the worker keeps the whole price
    await chargeback(hold.id, "evt_E1"); expect(await ledgerOf(holder.co.id)).toBe(0n);
    await chargeback(hold.id, "evt_E2"); expect(await ledgerOf(holder.co.id)).toBe(0n);
    const refs = await db().selectFrom("ledger_entries").select("ref").distinct().where("hold_id", "=", hold.id).where("kind", "=", "chargeback").execute();
    expect(refs.map((r) => r.ref)).toEqual([`chargeback:${hold.id}`]);
    const n = await db().selectFrom("notifications").select("title").where("person_id", "=", holder.p.id).where("kind", "=", "hold.charged_back").execute();
    expect(n.length).toBe(1);
    await balanced();
  });

  it("a chargeback on a split hold takes the payer's refunded share back too, so custody and the platform net to zero (M-5)", async () => {
    const { poster, holder, op, jobId, hold } = await funded();
    await dispute({ jobId, reason: "Half done" }, { actor: poster.actor });
    await decideDispute({ holdId: hold.id, decision: "split", payeeMinor: "40000", reason: "Half done" }, { actor: op });
    await recordRelease({ holdId: hold.id, reference: "REL-G" }, { actor: op });
    expect(await ledgerOf(poster.co.id)).toBe(112000n - 40000n - takeRate(40000n)); // the refunded £600 takes its share of the fee back
    await chargeback(hold.id, "evt_G");
    const cb = await db().selectFrom("ledger_entries").select(["account", "amount"]).where("ref", "=", `chargeback:${hold.id}`).execute();
    const fee = takeRate(40000n);
    expect(cb.map((e) => [e.account.replace(poster.co.id, "PAYER").replace(holder.co.id, "PAYEE"), BigInt(e.amount)])).toEqual(expect.arrayContaining([
      ["external:manual", 112000n], ["company:PAYEE", -40000n], ["platform:fees", -fee], ["company:PAYER", -(112000n - 40000n - fee)],
    ]));
    expect(await ledgerOf(poster.co.id)).toBe(0n);
    expect(await ledgerOf(holder.co.id)).toBe(0n);
    expect(await custody(hold.id)).toBe(0n);
    const fees = await db().selectFrom("ledger_entries").select((eb) => eb.fn.sum<string>("amount").as("s")).where("hold_id", "=", hold.id).where("account", "=", "platform:fees").executeTakeFirst();
    expect(BigInt(fees?.s ?? "0")).toBe(0n);
    await balanced();
  });

  it("a chargeback while held takes the money out of custody and ends the hold; confirming later releases nothing (M-6)", async () => {
    const { poster, holder, op, jobId, hold } = await funded();
    await chargeback(hold.id, "evt_H");
    expect(await holdForJob(jobId)).toMatchObject({ state: "refunded", rail_release_ref: "chargeback:dp_evt_H" });
    expect(await custody(hold.id)).toBe(0n);
    expect((await db().selectFrom("ledger_entries").select("id").where("ref", "=", `chargeback:${hold.id}`).execute()).length).toBe(2);
    expect((await confirm({ jobId }, { actor: holder.actor })).ok).toBe(true);
    expect((await confirm({ jobId }, { actor: poster.actor })).ok).toBe(true);
    expect(await recordRelease({ holdId: hold.id, reference: "REL-H" }, { actor: op })).toMatchObject({ ok: false });
    expect(await recordRefund({ holdId: hold.id, reference: "RF-H" }, { actor: op })).toMatchObject({ ok: false, code: "charged-back" });
    expect(await ledgerOf(holder.co.id)).toBe(0n);
    expect((await opsMoney()).refunds.map((h) => h.id)).not.toContain(hold.id);
    for (const who of [poster.p.id, holder.p.id]) expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", who).where("kind", "=", "hold.charged_back").execute()).length).toBe(1);
    await balanced();
  });

  // @spec live check 2026-12-11 · a job is never offered as paid in when the money has gone back
  it("a chargeback before anybody took the job takes it off the market, and a job whose money went back cannot be taken", async () => {
    await fields();
    const poster = await company(); const taker = await company(); const op = await operator();
    const paidJob = async () => {
      const { jobId } = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "100000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
      const hold = (await holdForJob(jobId))!;
      expect((await confirmReceipt({ holdId: hold.id, reference: `BANK-${hold.id.slice(-6)}` }, { actor: op })).ok).toBe(true);
      return { jobId: jobId as string, hold };
    };
    const a = await paidJob(); await chargeback(a.hold.id, "evt_OPEN");
    expect(await db().selectFrom("jobs").select(["state", "withdrawn_reason"]).where("id", "=", a.jobId).executeTakeFirstOrThrow()).toEqual({ state: "withdrawn", withdrawn_reason: "The poster's bank took the payment for this job back" });
    expect(await accept({ jobId: a.jobId }, { actor: taker.actor })).toMatchObject({ ok: false });
    // one left open from before the fix
    const b = await paidJob(); await chargeback(b.hold.id, "evt_OLD");
    await db().updateTable("jobs").set({ state: "open", withdrawn_reason: null }).where("id", "=", b.jobId).execute();
    expect(await accept({ jobId: b.jobId }, { actor: taker.actor })).toMatchObject({ ok: false, code: "money-returned" });
    // a job somebody is already working on goes on
    const c = await funded(); await chargeback(c.hold.id, "evt_TAKEN");
    expect((await db().selectFrom("jobs").select("state").where("id", "=", c.jobId).executeTakeFirstOrThrow()).state).toBe("delivered");
    await balanced();
  });

  it("a chargeback on a frozen hold ends it too, so a later decision moves nothing (M-6)", async () => {
    const { poster, op, jobId, hold } = await funded();
    await dispute({ jobId, reason: "Not done" }, { actor: poster.actor });
    await chargeback(hold.id, "evt_HF");
    expect((await holdForJob(jobId))!.state).toBe("refunded");
    expect(await decideDispute({ holdId: hold.id, decision: "release", reason: "All there" }, { actor: op })).toMatchObject({ ok: false, code: "not-frozen" });
    expect(await custody(hold.id)).toBe(0n);
    await balanced();
  });

  it("a chargeback after release, before the operator confirmed it, is never sent on to the payee (M-6)", async () => {
    const { poster, holder, op, jobId, hold } = await funded();
    await confirm({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: poster.actor });
    expect((await holdForJob(jobId))!.state).toBe("released");
    await chargeback(hold.id, "evt_U");
    expect(await recordRelease({ holdId: hold.id, reference: "REL-U" }, { actor: op })).toMatchObject({ ok: false, code: "charged-back" });
    expect((await opsMoney()).releases.map((h) => h.id)).not.toContain(hold.id);
    expect(await tx((t) => availableBalance(t, holder.co.id, "GBP"))).toBe(0n);
    expect(await custody(hold.id)).toBe(0n);
    await balanced();
  });

  it("a chargeback after the payee paid out leaves it owing, said in words, and payouts wait (M-7)", async () => {
    const { holder, op, hold, code } = await settled();
    const d = shows(await addPayoutDestination({ rail: "manual", label: "Bank", currency: "GBP", details: "GB00BANK12345678" }, { actor: holder.actor })).destinationId;
    const avail = await tx((t) => availableBalance(t, holder.co.id, "GBP"));
    const p = shows(await requestPayout({ destinationId: d, amount: avail.toString() }, { actor: holder.actor })).payoutId;
    await recordPayout({ payoutId: p, reference: "PAY-F", state: "settled" }, { actor: op });
    await chargeback(hold.id, "evt_F");
    expect(await tx((t) => availableBalance(t, holder.co.id, "GBP"))).toBe(-100000n);
    const r = await requestPayout({ destinationId: d, amount: "1" }, { actor: holder.actor });
    expect(r).toMatchObject({ ok: false, code: "owes" });
    expect(!r.ok && r.says).toContain("You owe £1,000 after a chargeback.");
    expect(!r.ok && r.says).not.toContain("−");
    const n = await db().selectFrom("notifications").select("title").where("person_id", "=", holder.p.id).where("kind", "=", "hold.charged_back").executeTakeFirstOrThrow();
    expect(n.title).toBe(`You owe £1,000 after a chargeback on ${code}`);
    await balanced();
  });

  it("a payout asked for before a chargeback is held back by it, said in words, and cannot be sent while the company owes (27 M-9, I14)", async () => {
    const { holder, op, hold, code } = await settled();
    const d = shows(await addPayoutDestination({ rail: "manual", label: "Bank", currency: "GBP", details: "GB00BANK12345678" }, { actor: holder.actor })).destinationId;
    const avail = await tx((t) => availableBalance(t, holder.co.id, "GBP"));
    expect(avail).toBe(100000n);
    const p = shows(await requestPayout({ destinationId: d, amount: avail.toString() }, { actor: holder.actor })).payoutId;
    await chargeback(hold.id, "evt_M9");
    expect(await db().selectFrom("payouts").select(["state", "error"]).where("id", "=", p).executeTakeFirstOrThrow()).toMatchObject({ state: "failed", error: `held back: chargeback on ${code}` });
    expect(await recordPayout({ payoutId: p, reference: "PAY-1", state: "settled" }, { actor: op })).toMatchObject({ ok: false, code: "already-decided" });
    expect(await ledgerOf(holder.co.id)).toBe(0n);
    expect(await tx((t) => availableBalance(t, holder.co.id, "GBP"))).toBe(0n);
    const n = await db().selectFrom("notifications").select("title").where("person_id", "=", holder.p.id).where("kind", "=", "payout.failed").executeTakeFirstOrThrow();
    expect(n.title).toBe(`Your payout of £1,000 was held back after a chargeback on ${code}`);
    expect(await requestPayout({ destinationId: d, amount: "1" }, { actor: holder.actor })).toMatchObject({ ok: false, code: "insufficient" });
    await balanced();
  });

  it("only the newest payouts are held back, as far as the chargeback needs; one still covered can be sent (27 M-9)", async () => {
    const { poster, holder, op, hold } = await settled();
    // a second job for the same holder: 200,000 on its balance (each £1,000 price kept whole)
    const { jobId: j2 } = await postAndAccept(poster.actor, holder.actor);
    const h2 = (await holdForJob(j2))!;
    await confirmReceipt({ holdId: h2.id, reference: "BANK-2" }, { actor: op });
    await deliver({ jobId: j2 }, { actor: holder.actor });
    await confirm({ jobId: j2 }, { actor: holder.actor }); await confirm({ jobId: j2 }, { actor: poster.actor });
    await recordRelease({ holdId: h2.id, reference: "REL-2" }, { actor: op });
    expect(await ledgerOf(holder.co.id)).toBe(200000n);
    const d = shows(await addPayoutDestination({ rail: "manual", label: "Bank", currency: "GBP", details: "GB00BANK12345678" }, { actor: holder.actor })).destinationId;
    const first = shows(await requestPayout({ destinationId: d, amount: "60000" }, { actor: holder.actor })).payoutId;
    const second = shows(await requestPayout({ destinationId: d, amount: "60000" }, { actor: holder.actor })).payoutId;
    await chargeback(hold.id, "evt_M9b"); // 200,000 − 100,000 = 100,000 left against 120,000 asked: the newer 60,000 is held back
    const state = async (id: string) => (await db().selectFrom("payouts").select("state").where("id", "=", id).executeTakeFirstOrThrow()).state;
    expect(await state(second)).toBe("failed");
    expect(await state(first)).toBe("requested");
    expect((await recordPayout({ payoutId: first, reference: "PAY-OK", state: "settled" }, { actor: op })).ok).toBe(true);
    expect(await ledgerOf(holder.co.id)).toBe(40000n);
    expect(await tx((t) => availableBalance(t, holder.co.id, "GBP"))).toBe(40000n);
    await balanced();
  });

  it("recordPayout refuses a requested payout while the company owes, if one was left requested (27 M-9, I14)", async () => {
    const { holder, op, hold } = await settled();
    const d = shows(await addPayoutDestination({ rail: "manual", label: "Bank", currency: "GBP", details: "GB00BANK12345678" }, { actor: holder.actor })).destinationId;
    const p = shows(await requestPayout({ destinationId: d, amount: "100000" }, { actor: holder.actor })).payoutId;
    await chargeback(hold.id, "evt_M9c");
    // put it back to requested, as a payout from before this fix would be, to show the act itself refuses
    await db().updateTable("payouts").set({ state: "requested", error: null }).where("id", "=", p).execute();
    const r = await recordPayout({ payoutId: p, reference: "PAY-1", state: "settled" }, { actor: op });
    expect(r).toMatchObject({ ok: false, code: "owes" });
    expect(!r.ok && r.says).toContain("owes £1,000 after a chargeback");
    expect(await recordPayout({ payoutId: p, reference: "PAY-1", state: "sent" }, { actor: op })).toMatchObject({ ok: false, code: "owes" });
    expect(await ledgerOf(holder.co.id)).toBe(0n);
    expect((await recordPayout({ payoutId: p, reference: "Balance owed after a chargeback", state: "failed" }, { actor: op })).ok).toBe(true);
    await balanced();
  });

  it("a chargeback on a refund not yet sent closes that refund under the chargeback, so it is never sent as well (27 M-10, I13)", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator();
    const { jobId, code } = await postAndAccept(poster.actor, holder.actor);
    const hold = (await holdForJob(jobId))!;
    await confirmReceipt({ holdId: hold.id, reference: "BANK-1" }, { actor: op }); // funded, not yet delivered: the holder may still hand it back
    expect((await handBack({ jobId, reason: "Cannot do it" }, { actor: holder.actor })).ok).toBe(true);
    expect(await holdForJob(jobId)).toMatchObject({ state: "refunded", rail_release_ref: null });
    await chargeback(hold.id, "evt_M10");
    expect(await holdForJob(jobId)).toMatchObject({ state: "refunded", rail_release_ref: "chargeback:dp_evt_M10" });
    const rf = await recordRefund({ holdId: hold.id, reference: "RFD-2" }, { actor: op });
    expect(rf).toMatchObject({ ok: false, code: "charged-back" });
    expect((await opsMoney()).refunds.map((h) => h.id)).not.toContain(hold.id);
    const refs = await db().selectFrom("ledger_entries").select("ref").distinct().where("hold_id", "=", hold.id).execute();
    expect(refs.map((r) => r.ref.split(":")[0]).sort()).toEqual(["fund", "refund"]);
    expect(await custody(hold.id)).toBe(0n);
    const n = await db().selectFrom("notifications").select("title").where("person_id", "=", poster.p.id).where("kind", "=", "hold.charged_back").execute();
    expect(n.map((x) => x.title)).toEqual([`${code}: your bank returned the £1,120 through a chargeback`]); // the price and the fee paid in
    await chargeback(hold.id, "evt_M10b"); // told again: nothing more
    expect((await db().selectFrom("notifications").select("id").where("person_id", "=", poster.p.id).where("kind", "=", "hold.charged_back").execute()).length).toBe(1);
    await balanced();
  });

  it("the same receipt pressed twice at once on a confirmed job: one moves it, the other says already recorded (27 R2-3)", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator(); const op2 = await operator();
    const { jobId } = await postAndAccept(poster.actor, holder.actor);
    await deliver({ jobId }, { actor: holder.actor });
    await confirm({ jobId }, { actor: holder.actor }); await confirm({ jobId }, { actor: poster.actor });
    const hold = (await holdForJob(jobId))!;
    const both = await Promise.all([confirmReceipt({ holdId: hold.id, reference: "BANK-3" }, { actor: op }), confirmReceipt({ holdId: hold.id, reference: "BANK-3" }, { actor: op2 })]);
    expect(both.every((o) => o.ok)).toBe(true);
    expect(both.filter((o) => o.ok && o.says.includes("already recorded with reference BANK-3")).length).toBe(1);
    expect((await holdForJob(jobId))!.state).toBe("released");
    expect((await db().selectFrom("admin_actions").select("id").where("action", "=", "money.confirmReceipt").where("subject_id", "=", hold.id).execute()).length).toBe(1);
    const again = await confirmReceipt({ holdId: hold.id, reference: "BANK-3" }, { actor: op2 });
    expect(again.ok && again.says).toContain("already recorded with reference BANK-3");
    expect(await confirmReceipt({ holdId: hold.id, reference: "BANK-9" }, { actor: op2 })).toMatchObject({ ok: false, code: "not-pending" });
    const refs = await db().selectFrom("ledger_entries").select("ref").distinct().where("hold_id", "=", hold.id).execute();
    expect(refs.map((r) => r.ref.split(":")[0]).sort()).toEqual(["fund", "release"]);
    await balanced();
  });
});
