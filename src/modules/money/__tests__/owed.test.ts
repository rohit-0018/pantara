// The fee on work paid outside Pantara (Take-Rate §5.8: "the fee is on the full price however it is paid"): invoiced to the poster when the
// job is taken, gone if the holder hands it back undelivered, recorded paid or voided by an operator, and posting pauses while one is overdue.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { takeRate } from "@/core/money";
import "@/modules/money/events";
import { post } from "@/modules/jobs/acts/post";

import { handBack } from "@/modules/jobs/acts/move";
import { recordOwedPaid, voidOwed } from "../acts/owed";
import { owedOf, OWED_DAYS } from "../owed";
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
    expect(await recordOwedPaid({ invoiceId: inv!.id, reference: "BACS 4471" }, { actor: poster.actor })).toMatchObject({ ok: false }); // operators only
    shows(await recordOwedPaid({ invoiceId: inv!.id, reference: "BACS 4471" }, { actor: op }));
    expect(await db().selectFrom("invoices").select(["state", "paid_ref"]).where("id", "=", inv!.id).executeTakeFirst()).toEqual({ state: "paid", paid_ref: "BACS 4471" });
    expect(await owedOf(poster.co.id)).toHaveLength(0);
    shows(await post(outside({ title: "Another audit" }), { actor: poster.actor }));
    expect(await voidOwed({ invoiceId: inv!.id, reason: "Paid already" }, { actor: op })).toMatchObject({ ok: false, code: "not-owed" }); // a paid one is not voided
  });
});
