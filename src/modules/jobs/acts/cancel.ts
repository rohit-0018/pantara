// jobs.cancel / jobs.cancelTogether: a taken job ended before delivery by its buyer, alone or with the worker (Take-Rate §5.9, §5.10).
// The price goes back to the buyer; Pantara keeps its fee on what was paid in, because the introduction was made: half of it to the worker
// when the buyer cancelled alone, all of it when both agreed (money/events.ts → cancelKeepFee). The worker cancelling is jobs.handBack,
// which returns everything, fee included. A job paid in the USDC escrow is refused here: the contract settles a payee share and a fee, not
// a fee kept from money going back, so an operator settles it (design/DEVIATIONS 2026-12-09).
import { z } from "zod";
import { notifyCompany } from "@/core/notify";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import type { Tx } from "@/core/db/client";
import { closeHandOns } from "./move";
import { ReasonInput, STATE_LABEL } from "../schema";

type Job = { id: string; code: string; title: string; state: string; company_id: string; holder_company_id: string | null; cancel_asked_by: string | null };

export const ESCROW_CANCEL = "This job's money is in the USDC escrow, which cannot keep a fee from money going back; Pantara settles a cancellation by hand. Write to Pantara from Help with the job's code.";

async function cancellable(tx: Tx, job: Job | undefined): Promise<Job> {
  if (!job) throw new Refused("No such job.", "not-found");
  if (job.state !== "accepted") throw new Refused(job.state === "delivered" ? "It is delivered: confirm it, or dispute it if something is not met." : `A ${STATE_LABEL[job.state] ?? job.state} job cannot be cancelled.`, "not-held");
  const escrow = await tx.selectFrom("holds").select("id").where("job_id", "=", job.id).where("state", "in", ["held", "frozen"]).where("rail_ref", "like", "escrow:%").executeTakeFirst();
  if (escrow) throw new Refused(ESCROW_CANCEL, "escrow");
  return job;
}

async function end(tx: Tx, job: Job, by: "poster" | "both", reason: string, emit: (e: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>) {
  await tx.updateTable("jobs").set({ state: "withdrawn", withdrawn_reason: reason, cancelled_by: by, cancel_asked_by: null, cancel_asked_at: null }).where("id", "=", job.id).execute();
  await tx.deleteFrom("criterion_ticks").where("job_id", "=", job.id).execute();
  await closeHandOns(tx, job, by === "poster" ? "The poster cancelled the job." : "The poster and the holder cancelled the job together.");
  return emit({ name: "job.cancelled", subjectType: "job", subjectId: job.id, data: { code: job.code, by, reason, holderCompanyId: job.holder_company_id, posterCompanyId: job.company_id } });
}

/** What a cancel does to the money, read before the job ends so every word matches cancelKeepFee: a funded hold with the fee on top keeps
 *  it; anything else (nothing paid in, paid outside, an old-model or USDC hold) keeps nothing (review of #67). */
async function feeKept(tx: Tx, jobId: string): Promise<boolean> {
  const h = await tx.selectFrom("holds").select(["state", "fee_held_minor"]).where("job_id", "=", jobId).executeTakeFirst();
  return !!h && (h.state === "held" || h.state === "frozen") && h.fee_held_minor !== null && BigInt(h.fee_held_minor) > 0n;
}

const lock = (tx: Tx, id: string) => tx.selectFrom("jobs").select(["id", "code", "title", "state", "company_id", "holder_company_id", "cancel_asked_by"]).where("id", "=", id).forUpdate().executeTakeFirst();

/** `__unpaid` is an undo of Pantara AI's approval from its log: it runs only while no money is held (QA 18 Dec E-AG2). */
export const CancelInput = ReasonInput.extend({ __unpaid: z.literal(true).optional() });

/** The buyer cancels a taken job alone, before delivery. */
export const cancelJob = defineAct({
  name: "jobs.cancel",
  input: CancelInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const found = await lock(tx, input.jobId);
    if (found) may(actor, "job.poster", { companyId: found.company_id });
    const job = await cancellable(tx, found);
    if (input.__unpaid && await tx.selectFrom("holds").select("id").where("job_id", "=", job.id).where("state", "in", ["held", "frozen"]).executeTakeFirst()) throw new Refused("The money is held now, so this approval is no longer undone from the log. Cancel the job from its page if you still want to.", "held");
    const kept = await feeKept(tx, job.id);
    const ev = await end(tx, job, "poster", input.reason, emit);
    await notifyCompany(tx, job.holder_company_id!, { names: [actor.companyName], category: "jobs", kind: "job.cancelled", title: `${actor.companyName ?? "The poster"} cancelled ${job.code} · ${job.title.slice(0, 40)}`, body: `${input.reason}${kept ? " Half of Pantara's fee on what was paid in comes to you." : ""}`, href: `/jobs/${job.code}`, eventId: ev.id });
    return did(kept ? "Cancelled. What you paid in comes back to you; Pantara's fee on it is kept, half of it to the holder, because the introduction was made." : "Cancelled. Nothing was held with Pantara's fee on it, so nothing is kept; any money held is returned to you.", { href: `/jobs/${job.code}` });
  },
});

/** Either side asks to cancel together; the other side's press cancels it. Pressed again by the side that asked, it says it is waiting. */
export const cancelTogether = defineAct({
  name: "jobs.cancelTogether",
  input: ReasonInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const found = await lock(tx, input.jobId);
    if (found) may(actor, "job.party", { companyId: found.company_id, holderCompanyId: found.holder_company_id });
    const job = await cancellable(tx, found);
    const other = actor.companyId === job.company_id ? job.holder_company_id! : job.company_id;
    if (job.cancel_asked_by === actor.companyId) { // pressed again by the side that asked: the ask is withdrawn (review of #67)
      await tx.updateTable("jobs").set({ cancel_asked_by: null, cancel_asked_at: null }).where("id", "=", job.id).execute();
      await notifyCompany(tx, other, { names: [actor.companyName], category: "jobs", kind: "job.cancel_withdrawn", title: `${actor.companyName ?? "The other side"} no longer asks to cancel ${job.code}`, body: "The job carries on.", href: `/jobs/${job.code}` });
      return did("Your ask to cancel is withdrawn; the job carries on.", { href: `/jobs/${job.code}` });
    }
    if (job.cancel_asked_by === other) {
      const kept = await feeKept(tx, job.id);
      const ev = await end(tx, job, "both", input.reason, emit);
      await notifyCompany(tx, other, { names: [actor.companyName], category: "jobs", kind: "job.cancelled", title: `${job.code} is cancelled: ${actor.companyName ?? "the other side"} agreed · ${job.title.slice(0, 30)}`, body: input.reason, href: `/jobs/${job.code}`, eventId: ev.id });
      return did(kept ? "Cancelled together. What was paid in goes back to the poster; Pantara's fee on it is kept." : "Cancelled together. Nothing was held with Pantara's fee on it, so nothing is kept.", { href: `/jobs/${job.code}` });
    }
    await tx.updateTable("jobs").set({ cancel_asked_by: actor.companyId, cancel_asked_at: new Date() }).where("id", "=", job.id).execute();
    const ev = await emit({ name: "job.cancel_asked", subjectType: "job", subjectId: job.id, data: { code: job.code, by: actor.companyId, reason: input.reason } });
    await notifyCompany(tx, other, { names: [actor.companyName], category: "jobs", kind: "job.cancel_asked", title: `${actor.companyName ?? "The other side"} asks to cancel ${job.code} together`, body: `${input.reason} Agree on the job page to cancel it; Pantara's fee on what was paid in is kept.`, href: `/jobs/${job.code}`, eventId: ev.id });
    return did("Asked. If the other side agrees, the job is cancelled; what was paid in goes back to the poster and Pantara's fee is kept.", { href: `/jobs/${job.code}` });
  },
});
