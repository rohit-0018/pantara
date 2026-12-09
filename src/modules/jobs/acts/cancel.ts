// jobs.cancel / jobs.cancelTogether: a taken job ended before delivery by its buyer, alone or with the worker (Take-Rate §5.9, §5.10).
// The price goes back to the buyer; Pantara keeps its fee on what was paid in, because the introduction was made: half of it to the worker
// when the buyer cancelled alone, all of it when both agreed (money/events.ts → cancelKeepFee). The worker cancelling is jobs.handBack,
// which returns everything, fee included. A job paid in the USDC escrow is refused here: the contract settles a payee share and a fee, not
// a fee kept from money going back, so an operator settles it (design/DEVIATIONS 2026-12-09).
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

const lock = (tx: Tx, id: string) => tx.selectFrom("jobs").select(["id", "code", "title", "state", "company_id", "holder_company_id", "cancel_asked_by"]).where("id", "=", id).forUpdate().executeTakeFirst();

/** The buyer cancels a taken job alone, before delivery. */
export const cancelJob = defineAct({
  name: "jobs.cancel",
  input: ReasonInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const found = await lock(tx, input.jobId);
    if (found) may(actor, "job.poster", { companyId: found.company_id });
    const job = await cancellable(tx, found);
    const ev = await end(tx, job, "poster", input.reason, emit);
    await notifyCompany(tx, job.holder_company_id!, { names: [actor.companyName], category: "jobs", kind: "job.cancelled", title: `${actor.companyName ?? "The poster"} cancelled ${job.code} · ${job.title.slice(0, 40)}`, body: `${input.reason} Half of Pantara's fee on what was paid in comes to you.`, href: `/jobs/${job.code}`, eventId: ev.id });
    return did("Cancelled. What you paid in comes back to your balance; Pantara's fee on it is kept, half of it to the holder, because the introduction was made.", { href: `/jobs/${job.code}` });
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
    if (job.cancel_asked_by === actor.companyId) throw new Refused("You already asked; it waits for the other side.", "already-asked");
    if (job.cancel_asked_by === other) {
      const ev = await end(tx, job, "both", input.reason, emit);
      await notifyCompany(tx, other, { names: [actor.companyName], category: "jobs", kind: "job.cancelled", title: `${job.code} is cancelled: ${actor.companyName ?? "the other side"} agreed · ${job.title.slice(0, 30)}`, body: input.reason, href: `/jobs/${job.code}`, eventId: ev.id });
      return did("Cancelled together. What was paid in goes back to the poster's balance; Pantara's fee on it is kept.", { href: `/jobs/${job.code}` });
    }
    await tx.updateTable("jobs").set({ cancel_asked_by: actor.companyId, cancel_asked_at: new Date() }).where("id", "=", job.id).execute();
    const ev = await emit({ name: "job.cancel_asked", subjectType: "job", subjectId: job.id, data: { code: job.code, by: actor.companyId, reason: input.reason } });
    await notifyCompany(tx, other, { names: [actor.companyName], category: "jobs", kind: "job.cancel_asked", title: `${actor.companyName ?? "The other side"} asks to cancel ${job.code} together`, body: `${input.reason} Agree on the job page to cancel it; Pantara's fee on what was paid in is kept.`, href: `/jobs/${job.code}`, eventId: ev.id });
    return did("Asked. If the other side agrees, the job is cancelled; what was paid in goes back to the poster and Pantara's fee is kept.", { href: `/jobs/${job.code}` });
  },
});
