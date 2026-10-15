// Money reacts to what jobs do, inside the same transaction (design/08 §The lifecycle; GUIDELINES §1 cross-module behaviour).
import { onEvent, emitEvent, type Emitted } from "@/core/events";
import { env } from "@/core/env";
import { uuidv7 } from "@/core/ids";
import { fmt } from "@/core/money";
import type { Tx } from "@/core/db/client";
import { releaseIntent, refundIntent } from "./acts/settle";
import { tellCompany } from "./acts/fund";

const emitWith = (tx: Tx, e: Emitted) => (ev: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) =>
  emitEvent(tx, e.actorPersonId ? { personId: e.actorPersonId, companyId: e.actorCompanyId } : null, ev);

async function ensureHold(e: Emitted, tx: Tx) {
  const jobId = e.subjectId;
  const job = await tx.selectFrom("jobs").select(["id", "code", "company_id", "holder_company_id", "price", "currency", "payment_terms"]).where("id", "=", jobId).executeTakeFirstOrThrow();
  const terms = job.payment_terms as { hold?: string };
  const wanted = terms.hold ?? "on_accept";
  if (wanted === "none") return;
  if (e.name === "job.posted" && wanted !== "on_post") return;
  const existing = await tx.selectFrom("holds").select(["id", "state"]).where("job_id", "=", job.id).executeTakeFirst();
  if (existing) {
    if (existing.state === "pending") {
      const before = await tx.selectFrom("holds").select("amount").where("id", "=", existing.id).executeTakeFirstOrThrow();
      // a new amount voids any checkout or reference issued for the old one
      await tx.updateTable("holds").set({ amount: BigInt(job.price), payee_company_id: job.holder_company_id, ...(BigInt(before.amount) !== BigInt(job.price) ? { rail_ref: null } : {}) }).where("id", "=", existing.id).execute();
    }
    return;
  }
  const plan = await tx.selectFrom("companies").innerJoin("plans", "plans.code", "companies.plan").select("plans.features").where("companies.id", "=", job.company_id).executeTakeFirst();
  const feeBps = Number((plan?.features as { fee_bps?: number } | undefined)?.fee_bps ?? 250);
  const id = uuidv7();
  const railName = job.currency === "USDC" ? "usdc" : env().RAIL_FIAT; // a USDC job is funded in USDC; everything else on the fiat rail
  await tx.insertInto("holds").values({ id, job_id: job.id, payer_company_id: job.company_id, payee_company_id: job.holder_company_id, amount: BigInt(job.price), currency: job.currency, fee_bps: feeBps, rail: railName }).execute();
  await emitEvent(tx, null, { name: "hold.created", subjectType: "hold", subjectId: id, data: { jobId: job.id, code: job.code, amount: job.price.toString(), currency: job.currency, rail: railName, when: wanted } });
  await tellCompany(tx, job.company_id, { kind: "hold.created", title: `Fund ${fmt(job.price, job.currency)} for ${job.code}`, body: "Fund it on Money (bank transfer, card or USDC, as the job allows). The hold is released to the holder when both sides confirm the work.", href: "/money#fund" });
}

onEvent("job.posted", ensureHold);
onEvent("job.accepted", ensureHold);

onEvent("job.confirmed", async (e, tx) => {
  const hold = await tx.selectFrom("holds").select("id").where("job_id", "=", e.subjectId).executeTakeFirst();
  if (hold) await releaseIntent(tx, hold.id, emitWith(tx, e));
});

for (const name of ["job.handed_back", "job.withdrawn", "job.expired"]) {
  onEvent(name, async (e, tx) => {
    const hold = await tx.selectFrom("holds").select("id").where("job_id", "=", e.subjectId).executeTakeFirst();
    if (hold) await refundIntent(tx, hold.id, emitWith(tx, e), ({ "job.handed_back": "the holder handed the job back", "job.withdrawn": "the poster withdrew the job", "job.expired": "the job expired with nobody holding it" } as Record<string, string>)[name] ?? name.replace("job.", "").replace(/_/g, " "));
  });
}

onEvent("job.disputed", async (e, tx) => {
  await tx.updateTable("holds").set({ state: "frozen" }).where("job_id", "=", e.subjectId).where("state", "=", "held").execute();
});
