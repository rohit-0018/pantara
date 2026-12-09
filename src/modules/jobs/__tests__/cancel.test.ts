// A taken job cancelled before delivery (Take-Rate §5.9, §5.10): the buyer alone keeps no fee back and half of it goes to the worker; both
// agreeing keep it all; the worker handing back returns everything; nothing paid in keeps nothing; an escrow job goes to an operator.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { runOnce } from "@/core/jobs";
import "@/modules/money/jobs";
import { post } from "../acts/post";
import { deliver } from "../acts/move";
import { cancelJob, cancelTogether, ESCROW_CANCEL } from "../acts/cancel";
import { fundHold, confirmReceipt } from "@/modules/money/acts/fund";
import { recordRelease } from "@/modules/money/acts/settle";
import { ledgerBalanced } from "@/modules/money/acts/ledger";
import { holdForJob } from "@/modules/money/queries";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson();
  const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function taken(funded: boolean) {
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
  const poster = await company(); const holder = await company();
  const out = shows(await post({ title: "Index the bridge", description: "", fieldId: "PR", price: "100000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor })) as { jobId: string; code: string };
  const a = await acceptNow({ jobId: out.jobId }, { actor: holder.actor });
  if (!a.ok) throw new Error(a.says);
  const op = await actorFor((await makePerson({ operator: true })).id);
  if (funded) {
    const hold = (await holdForJob(out.jobId))!;
    const ref = (shows(await fundHold({ holdId: hold.id }, { actor: poster.actor })) as { reference: string }).reference;
    expect((await confirmReceipt({ holdId: hold.id, reference: ref }, { actor: op })).ok).toBe(true);
  }
  return { poster, holder, op, ...out };
}
const entries = async (holdId: string) => (await db().selectFrom("ledger_entries").select(["account", "company_id", "amount", "kind"]).where("hold_id", "=", holdId).where("ref", "=", `cancel:${holdId}`).execute())
  .map((e) => ({ ...e, amount: BigInt(e.amount) }));
const balanced = async () => expect((await ledgerBalanced(db())).offending).toEqual([]);
const reason = "We no longer need it";

describe("cancelling a taken job (Take-Rate §5.9)", () => {
  it("the buyer alone: the price back to the buyer, the fee kept, half of it to the worker; settled, never paid work", async () => {
    // @spec §Money · Take-Rate 5.9 buyer cancels after approval
    const s = await taken(true);
    expect(await cancelJob({ jobId: s.jobId, reason }, { actor: s.holder.actor as Actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await cancelJob({ jobId: s.jobId, reason }, { actor: s.poster.actor })).toMatchObject({ ok: true });
    const job = await db().selectFrom("jobs").select(["state", "cancelled_by", "withdrawn_reason"]).where("id", "=", s.jobId).executeTakeFirstOrThrow();
    expect(job).toEqual({ state: "withdrawn", cancelled_by: "poster", withdrawn_reason: reason });
    const hold = (await holdForJob(s.jobId))!;
    expect(hold).toMatchObject({ state: "split", payee_company_id: s.holder.co.id });
    expect(BigInt(hold.payee_minor!)).toBe(6000n); // half the £120 fee on £1,000
    expect(BigInt(hold.fee_minor!)).toBe(6000n);
    const e = await entries(hold.id);
    expect(e.find((x) => x.company_id === s.poster.co.id)!.amount).toBe(100000n); // the price back
    expect(e.find((x) => x.company_id === s.holder.co.id)!.amount).toBe(6000n);
    await balanced();
    await runOnce(10_000, "test");
    expect((await recordRelease({ holdId: hold.id, reference: "TRF-C1" }, { actor: s.op })).ok).toBe(true);
    expect((await db().selectFrom("jobs").select("state").where("id", "=", s.jobId).executeTakeFirstOrThrow()).state).toBe("withdrawn"); // never "paid"
    expect(await db().selectFrom("events").select("id").where("name", "=", "job.paid").where("subject_id", "=", s.jobId).executeTakeFirst()).toBeUndefined();
    const told = await db().selectFrom("notifications").select("kind").where("person_id", "=", s.holder.p.id).execute();
    expect(told.map((n) => n.kind)).toEqual(expect.arrayContaining(["job.cancelled", "hold.cancel_settled"]));
  });

  it("both agree: the first press asks, the other side's press cancels, the whole fee is kept", async () => {
    // @spec §Money · Take-Rate 5.9 both agree to cancel
    const s = await taken(true);
    expect(await cancelTogether({ jobId: s.jobId, reason }, { actor: s.holder.actor })).toMatchObject({ ok: true });
    expect(await cancelTogether({ jobId: s.jobId, reason }, { actor: s.holder.actor })).toMatchObject({ ok: false, code: "already-asked" });
    expect((await db().selectFrom("jobs").select(["state", "cancel_asked_by"]).where("id", "=", s.jobId).executeTakeFirstOrThrow())).toEqual({ state: "accepted", cancel_asked_by: s.holder.co.id });
    expect(await cancelTogether({ jobId: s.jobId, reason }, { actor: s.poster.actor })).toMatchObject({ ok: true });
    expect((await db().selectFrom("jobs").select(["state", "cancelled_by", "cancel_asked_by"]).where("id", "=", s.jobId).executeTakeFirstOrThrow())).toEqual({ state: "withdrawn", cancelled_by: "both", cancel_asked_by: null });
    const hold = (await holdForJob(s.jobId))!;
    expect(BigInt(hold.payee_minor!)).toBe(0n);
    expect(BigInt(hold.fee_minor!)).toBe(12000n);
    expect((await entries(hold.id)).some((x) => x.company_id === s.holder.co.id)).toBe(false);
    await balanced();
  });

  it("nothing paid in: the hold is cancelled and no fee is kept; a delivered job cannot be cancelled", async () => {
    const s = await taken(false);
    expect(await cancelJob({ jobId: s.jobId, reason }, { actor: s.poster.actor })).toMatchObject({ ok: true });
    expect((await holdForJob(s.jobId))!.state).toBe("cancelled");
    const d = await taken(true);
    await deliver({ jobId: d.jobId }, { actor: d.holder.actor });
    expect(await cancelJob({ jobId: d.jobId, reason }, { actor: d.poster.actor })).toMatchObject({ ok: false, code: "not-held" });
  });

  it("a job held in the USDC escrow is refused and left to an operator", async () => {
    const s = await taken(true);
    await db().updateTable("holds").set({ rail: "usdc", rail_ref: "escrow:0xabc" }).where("job_id", "=", s.jobId).execute();
    expect(await cancelJob({ jobId: s.jobId, reason }, { actor: s.poster.actor })).toMatchObject({ ok: false, code: "escrow", says: ESCROW_CANCEL });
  });
});
