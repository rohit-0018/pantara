// Money reacts to what jobs do, inside the same transaction (design/08 §The lifecycle; GUIDELINES §1 cross-module behaviour).
import { notifyCompany } from "@/core/notify";
import { onEvent, emitEvent, type Emitted } from "@/core/events";
import { env } from "@/core/env";
import { fiatWords } from "@/core/rail-words";
import { uuidv7 } from "@/core/ids";
import { fmt, takeRate } from "@/core/money";
import { planFor } from "@/core/plans";
import type { Tx } from "@/core/db/client";
import { releaseIntent, refundIntent, cancelKeepFee } from "./acts/settle";
import { enqueue } from "@/core/jobs";
import { chargeOutsideFee, voidOutsideFee, repriceOutsideFee } from "./acts/owed";
import { priceAgreed, extrasFollow } from "./acts/extras";

const emitWith = (tx: Tx, e: Emitted) => (ev: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) =>
  emitEvent(tx, e.actorPersonId ? { personId: e.actorPersonId, companyId: e.actorCompanyId } : null, ev);

async function ensureHold(e: Emitted, tx: Tx) {
  const jobId = e.subjectId;
  const job = await tx.selectFrom("jobs").select(["id", "code", "company_id", "holder_company_id", "price", "currency", "payment_terms"]).where("id", "=", jobId).executeTakeFirstOrThrow();
  const terms = job.payment_terms as { hold?: string };
  const wanted = terms.hold ?? "on_accept";
  if (wanted === "none") return;
  const existing = await tx.selectFrom("holds").select(["id", "state"]).where("job_id", "=", job.id).executeTakeFirst();
  // before acceptance a hold exists only when the terms say "from posting"; an edit re-prices a hold not yet funded
  if ((e.name === "job.posted" || e.name === "job.reposted" || e.name === "job.edited") && wanted !== "on_post" && !existing) return;
  if (existing) {
    if (existing.state === "pending") {
      const before = await tx.selectFrom("holds").select(["amount", "fee_held_minor"]).where("id", "=", existing.id).executeTakeFirstOrThrow();
      // a hold under the take rate is re-priced with its fee on top; a new amount voids any checkout or reference issued for the old one
      const fee = before.fee_held_minor === null ? null : takeRate(BigInt(job.price));
      const amount = BigInt(job.price) + (fee ?? 0n);
      await tx.updateTable("holds").set({ amount, ...(fee !== null ? { fee_held_minor: fee } : {}), payee_company_id: job.holder_company_id, ...(BigInt(before.amount) !== amount ? { rail_ref: null } : {}) }).where("id", "=", existing.id).execute();
    } else if (existing.state === "held" && job.holder_company_id) {
      // funded from posting, before anybody took it: the hold learns its payee at acceptance (design/22 E1)
      await tx.updateTable("holds").set({ payee_company_id: job.holder_company_id }).where("id", "=", existing.id).execute();
    }
    return;
  }
  if (BigInt(job.price) <= 0n) return; // nothing to fund: no hold and no "Fund £0" notice (26 N-20)
  const id = uuidv7();
  const railName = job.currency === "USDC" ? "usdc" : env().RAIL_FIAT; // a USDC job is funded in USDC; everything else on the fiat rail
  // the take rate (Take-Rate doc): the buyer pays the price plus Pantara's fee, held together, and the worker keeps the whole price. The USDC
  // escrow contract can only take a flat share of what it releases, so a USDC hold keeps the payer's plan bps until the rail moves to
  // wallet-to-wallet with the fee in ordinary money (DEVIATIONS 2026-11-09)
  const usdc = railName === "usdc";
  const fee = usdc ? null : takeRate(BigInt(job.price));
  const feeBps = usdc ? (await planFor(tx, job.company_id)).features.fee_bps : 0; // the payer's plan, snapshotted into the hold (design/08, 26 Q-10)
  const amount = BigInt(job.price) + (fee ?? 0n);
  await tx.insertInto("holds").values({ id, job_id: job.id, payer_company_id: job.company_id, payee_company_id: job.holder_company_id, amount, currency: job.currency, fee_bps: feeBps, fee_held_minor: fee, rail: railName }).execute();
  await emitEvent(tx, null, { name: "hold.created", subjectType: "hold", subjectId: id, data: { jobId: job.id, code: job.code, amount: amount.toString(), ...(fee !== null ? { fee: fee.toString() } : {}), currency: job.currency, rail: railName, when: wanted } });
  await notifyCompany(tx, job.company_id, { category: "money", kind: "hold.created", title: `Fund ${fmt(amount, job.currency)} for ${job.code}${fee !== null ? ", including Pantara's fee" : ""}`, body: `${FUND_WHERE} (${railName === "usdc" ? "in USDC" : fiatWords()}). It is released to the holder when both sides confirm the work.`, href: `/jobs/${job.code}` }); // the job shows whether it is funded yet; /money#fund drops it once paid in (24 T-10)
}

/** The one place a hold is paid in is Money; the notice opens the job, which says the same and links there (27 R-5). */
export const FUND_WHERE = "Fund it on Money; the job page links there and shows once it is paid in";

onEvent("job.posted", "money.ensureHold", ensureHold);
onEvent("job.reposted", "money.ensureHold", ensureHold); // a re-posted "held from posting" job asks for its money as a fresh post does (27 S-3)
onEvent("job.accepted", "money.ensureHold", ensureHold);
onEvent("job.edited", "money.ensureHold", ensureHold);
// a price both sides agreed after it was taken (Checklist 14): a hold not paid in yet is re-priced, its fee worked out on the new total
onEvent("job.change_decided", "money.ensureHold", async (e, tx) => { const d = e.data as { decision?: string; changed?: { price?: unknown } } | null; if (d?.decision === "agreed" && d.changed?.price) await ensureHold(e, tx); });
// ... and money already held: a higher price asks for the extra, paid in before hand-in; a lower one goes back at once (Checklist 14.2-14.3)
onEvent("job.change_decided", "money.heldPrice", async (e, tx) => {
  const d = e.data as { decision?: string; changeId?: string; changed?: { price?: unknown } } | null;
  if (d?.decision === "agreed" && d.changed?.price && d.changeId) await priceAgreed(tx, e.subjectId, d.changeId, e.actorPersonId!, emitWith(tx, e));
});
// what was paid on top of a hold follows it: to the worker when they get the whole price, back to the payer otherwise (acts/extras.ts)
onEvent("hold.release_requested", "money.extrasFollow", async (e, tx) => {
  const d = e.data as { back?: string; cancelled?: string } | undefined;
  const whole = !d?.cancelled && BigInt(d?.back ?? "0") === 0n;
  await extrasFollow(tx, e.subjectId, whole ? "release" : "return", whole ? "the job was released" : d?.cancelled ? "the job was cancelled" : "the dispute gave the worker part of the price");
});
onEvent("hold.refund_requested", "money.extrasFollow", async (e, tx) => extrasFollow(tx, e.subjectId, "return", "the job's money went back to the payer"));
onEvent("hold.charged_back", "money.extrasFollow", async (e, tx) => {
  const was = (e.data as { was?: string } | undefined)?.was;
  if (was === "held" || was === "frozen") await extrasFollow(tx, e.subjectId, "return", "the payment for the job was charged back");
});
// a job paid outside Pantara still pays its fee (Take-Rate §5.8): invoiced to the poster when it is taken (money/owed.ts)
onEvent("job.accepted", "money.outsideFee", async (e, tx) => chargeOutsideFee(tx, e.subjectId));
onEvent("job.change_decided", "money.outsideFeeReprice", async (e, tx) => { const d = e.data as { decision?: string; changeId?: string; changed?: { price?: unknown } } | null; if (d?.decision === "agreed" && d.changed?.price) await repriceOutsideFee(tx, e.subjectId, d.changeId ?? e.id); });
// handed back undelivered, whether the holder gave it back or the poster took back overdue work (27 S-2: only after the grace): the work
// never happened, so the fee goes too (Take-Rate §5.10, "worker cancels or fails: everything goes back, fee included")
onEvent("job.handed_back", "money.outsideFeeBack", async (e, tx) => {
  await voidOutsideFee(tx, e.subjectId, (e.data as { takenBack?: boolean } | undefined)?.takenBack ? "the poster took back overdue work that was not delivered" : "the holder handed the job back before delivering it");
});
// a job handed on keeps its hold; the payee follows the new holder
onEvent("job.handed_on", "money.followHolder", async (e, tx) => {
  const job = await tx.selectFrom("jobs").select("holder_company_id").where("id", "=", e.subjectId).executeTakeFirstOrThrow();
  if (job.holder_company_id) await tx.updateTable("holds").set({ payee_company_id: job.holder_company_id }).where("job_id", "=", e.subjectId).where("state", "in", ["pending", "held"]).execute();
});

onEvent("job.confirmed", "money.release", async (e, tx) => {
  const hold = await tx.selectFrom("holds").select("id").where("job_id", "=", e.subjectId).executeTakeFirst();
  if (hold) await releaseIntent(tx, hold.id, emitWith(tx, e));
});

for (const name of ["job.handed_back", "job.withdrawn", "job.expired"]) {
  onEvent(name, "money.refund", async (e, tx) => {
    const hold = await tx.selectFrom("holds").select("id").where("job_id", "=", e.subjectId).executeTakeFirst();
    const takenBack = name === "job.handed_back" && (e.data as { takenBack?: boolean } | undefined)?.takenBack; // the poster's take-back of undelivered work (27 S-2)
    if (hold) await refundIntent(tx, hold.id, emitWith(tx, e), takenBack ? "the poster took the job back: it was not delivered" : ({ "job.handed_back": "the holder handed the job back", "job.withdrawn": "the poster withdrew the job", "job.expired": "the job expired with nobody holding it" } as Record<string, string>)[name] ?? name.replace("job.", "").replace(/_/g, " "));
  });
}

// a taken job cancelled before delivery by the buyer, alone or with the worker (Take-Rate §5.9): the price goes back, the fee is kept, half of it
// to the worker when the buyer cancelled alone. A fee invoiced for a part paid outside Pantara (§5.8) stays owed: the introduction was made
onEvent("job.cancelled", "money.cancelKeepFee", async (e, tx) => {
  const hold = await tx.selectFrom("holds").select("id").where("job_id", "=", e.subjectId).executeTakeFirst();
  const d = e.data as { by?: string; reason?: string } | undefined;
  if (hold) await cancelKeepFee(tx, hold.id, emitWith(tx, e), d?.by === "poster", d?.by === "poster" ? `the poster cancelled after approval: ${d?.reason ?? ""}`.trim() : `both sides cancelled after approval: ${d?.reason ?? ""}`.trim());
});

onEvent("job.disputed", "money.freeze", async (e, tx) => {
  const frozen = await tx.updateTable("holds").set({ state: "frozen" }).where("job_id", "=", e.subjectId).where("state", "=", "held").returning(["id", "rail", "rail_ref"]).execute();
  // in the escrow, the deal is frozen on chain too, so its review clock cannot release it while an operator decides (ADR-016)
  for (const h of frozen) if (h.rail === "usdc" && h.rail_ref?.startsWith("escrow:")) await enqueue("money.escrowDispute", { holdId: h.id }, { tx });
});

// in the escrow, a delivery starts the deal's review clock on chain: if Pantara were gone, it would release itself after it (ADR-016)
onEvent("job.delivered", "money.escrowDelivered", async (e, tx) => {
  const held = await tx.selectFrom("holds").select("id").where("job_id", "=", e.subjectId).where("state", "=", "held").where("rail", "=", "usdc").where("rail_ref", "like", "escrow:%").execute();
  for (const h of held) await enqueue("money.escrowDelivered", { holdId: h.id }, { tx });
});
