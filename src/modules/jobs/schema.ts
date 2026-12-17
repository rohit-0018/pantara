import { z } from "zod";
import { CURRENCIES, MAX_PRICE_MINOR, fmt } from "@/core/money";

export const Criterion = z.object({ text: z.string().trim().min(1).max(300) });
export const PaymentTerms = z.object({
  hold: z.enum(["on_post", "on_accept", "none"]).default("on_accept"),
  kinds: z.array(z.enum(["fiat", "usdc", "other"])).min(1).default(["fiat"]),
  upfrontPct: z.coerce.number().int().min(0).max(100).default(0),
});
export type PaymentTerms = z.infer<typeof PaymentTerms>;
/** Held money is paid in the job's own currency (money/events ensureHold picks the rail from it), so "Paid in" must agree with it
 *  while Pantara holds the money: a GBP job ticked USDC-only was asked for a bank transfer without a word (walkthrough 2026-10-23). */
export function heldRailSays(currency: string, terms: Pick<PaymentTerms, "hold" | "kinds">): string | null {
  if (terms.hold === "none") return null; // paid outside Pantara: "Paid in" is only what the two sides agreed
  if (currency !== "USDC" && !terms.kinds.includes("fiat")) return `A ${currency} price is held and paid by bank or card. Tick that under Paid in, or price it in USDC to be paid in USDC.`;
  return null;
}
/** A USDC price is paid in USDC: the form ticks bank or card by default, so a USDC price keeps that default from saying a bank transfer. */
export function paidInFor(currency: string, terms: PaymentTerms): PaymentTerms {
  if (currency !== "USDC" || terms.kinds.includes("usdc")) return terms;
  return { ...terms, kinds: ["usdc", ...terms.kinds.filter((k) => k !== "fiat")] };
}

const minor = z.union([z.bigint(), z.number().int().nonnegative(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v));
/** A job's price: more than nothing (a £0 job held £0 in escrow and padded the record's deliveries) and at most 10,000,000.00 (25 I-4). */
export const price = minor
  .refine((v) => v > 0n, "The price must be more than zero.")
  .refine((v) => v <= MAX_PRICE_MINOR, `The price can be at most ${fmt(MAX_PRICE_MINOR, "").trim()}.`);
/** How far ahead a deadline may sit. A later one is a typo (year 9999) more often than a plan (25 I-8). */
export const DEADLINE_YEARS = 5;
/** A deadline: a date that reads as one (anything else is refused in words, never saved as "no deadline"), in the future, within five years. */
export const futureDate = z.coerce.date({ errorMap: () => ({ message: "The deadline is not a date. Pick one from the calendar." }) })
  .refine((d) => d.getTime() > Date.now(), "The deadline must be in the future.")
  .refine((d) => d.getTime() <= Date.now() + DEADLINE_YEARS * 366 * 86400_000, `The deadline must be within ${DEADLINE_YEARS} years.`);
/** A date something holds until (availability, a document's expiry): readable, not already over (today counts), within fifty years (25 I-8). */
export const untilDate = (what: string) => z.coerce.date({ errorMap: () => ({ message: `${what} is not a date. Pick one from the calendar.` }) })
  .refine((d) => d.getTime() > Date.now() - 86400_000, `${what} has already passed.`)
  .refine((d) => d.getTime() <= Date.now() + 50 * 366 * 86400_000, `${what} is too far ahead.`);

export const DONE_MISSING = "Say what 'done' means: at least one criterion.";
export const JobBody = z.object({
  title: z.string().trim().min(3, "Give it a title.").max(160),
  description: z.string().trim().max(8000).default(""),
  fieldId: z.string().trim().min(2).max(8),
  jobTypeCode: z.string().trim().max(40).optional().or(z.literal("")).transform((v) => v || undefined),
  price,
  currency: z.enum(CURRENCIES),
  deadline: futureDate.optional().nullable(),
  criteria: z.array(Criterion).min(1, DONE_MISSING).max(20, "A checklist holds at most 20 lines."), // a job is posted with what "done" means; drafts stay free (SPEC §Posting · L145, L158; gap P1-12)
  /** how success is measured, as the owner confirmed it before posting (Checklist 54) */
  measures: z.array(z.string().trim().min(1).max(200, "A measure is at most 200 characters.")).max(8, "Keep it to 8 measures.").default([]),
  paymentTerms: PaymentTerms.default({}),
  visibility: z.enum(["public", "members", "society"]).default("public"),
  societyId: z.string().uuid().optional().nullable(),
  // the card's picture on the Market (1–20, see ui/card-bg); empty is the default look. Not coerced straight to a
  // number: z.coerce turns null into 0, which would refuse "none"
  cardBg: z.preprocess((v) => (v === "" || v === null ? null : Number(v)), z.number().int().min(1, "Pick one of the pictures, or the default.").max(60, "Pick one of the pictures, or the default.").nullable()).optional(),
});
export type JobBody = z.infer<typeof JobBody>;

/** The owner's say over a job's route as it is posted: start at a step, or switch the team and known steps for this job alone. */
export const RouteChoiceInput = z.object({
  pick: z.enum(["team", "known", "chosen", "market"]).optional().nullable(),
  teamFirst: z.boolean().optional(), knownFirst: z.boolean().optional(), movesOn: z.boolean().optional(),
});
export const PostInput = JobBody.extend({
  draftId: z.string().uuid().optional(),
  templateId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  inviteCompanyId: z.string().uuid().optional(), // post it to one company: members-only, and they are invited the moment it exists
  /** a competition: the price is the prize, paid in at posting; companies enter until the deadline and the poster picks the winner (0081) */
  competition: z.boolean().default(false),
  /** where it is offered (Checklist 49-51): the owner's pick, or this job's own switches; unset, the company's switches decide */
  route: RouteChoiceInput.optional(),
  /** a supplier the owner already uses, invited by email to do it here (Checklist 55) */
  supplier: z.object({ email: z.string().trim().toLowerCase().email("Write the supplier's whole email address.").max(254), name: z.string().trim().max(120).optional() }).optional(),
});
export const EditInput = JobBody.partial().extend({ jobId: z.string().uuid() });
export const SaveDraftInput = z.object({ draftId: z.string().uuid().optional(), body: z.record(z.unknown()).refine((b) => JSON.stringify(b).length <= 20_000, "A draft holds at most 20,000 characters.") });
export const DeleteDraftInput = z.object({ draftId: z.string().uuid() });
export const WithdrawInput = z.object({ jobId: z.string().uuid(), reason: z.string().trim().min(3, "Say why; it is recorded.").max(1000) });
export const RepostInput = z.object({ jobId: z.string().uuid(), deadline: futureDate.optional().nullable(), criteria: z.array(Criterion).max(20, "A checklist holds at most 20 lines.").optional() }); // criteria for a job posted before they were required (review 23 R-5)
export const SaveTemplateInput = z.object({ jobId: z.string().uuid(), name: z.string().trim().min(1).max(120) });
export const DeleteTemplateInput = z.object({ templateId: z.string().uuid() });
export const PostFromTemplateInput = z.object({ templateId: z.string().uuid(), deadline: futureDate.optional().nullable(), price: price.optional() });

export const CANNOT_TAKE_WORK = "That company cannot take work right now; an operator lifts that from the members page.";
export const THIS_CANNOT_TAKE_WORK = "This company cannot take work right now; an operator lifts that from the members page.";

export const STATE_LABEL: Record<string, string> = {
  draft: "Draft", open: "Open", accepted: "Taken", delivered: "Delivered", confirmed: "Both ticked", paid: "Settled",
  withdrawn: "Withdrawn", expired: "Expired", handed_back: "Handed back", disputed: "Disputed",
};

export const JobIdInput = z.object({ jobId: z.string().uuid() });
export const AcceptInput = z.object({ jobId: z.string().uuid(), note: z.string().trim().max(1000).optional() });
export const CounterOfferInput = z.object({ jobId: z.string().uuid(), price: price.optional(), deadline: futureDate.optional().nullable(), note: z.string().trim().max(1000).optional() })
  .refine((v) => v.price !== undefined || v.deadline, { message: "Propose a different price, a different deadline, or both." });
export const DecideCounterOfferInput = z.object({ offerId: z.string().uuid(), decision: z.enum(["accept", "refuse"]) });
export const WithdrawCounterOfferInput = z.object({ offerId: z.string().uuid() });
export const AskInput = z.object({ jobId: z.string().uuid(), body: z.string().trim().min(3).max(2000, "Question is too long (at most 2000 characters).") });
export const AnswerInput = z.object({ questionId: z.string().uuid(), answer: z.string().trim().min(1).max(4000) });
export const InviteInput = z.object({ jobId: z.string().uuid(), companyId: z.string().uuid() });
export const RespondInvitationInput = z.object({ invitationId: z.string().uuid(), decision: z.enum(["accept", "decline"]) });
export const ReasonInput = z.object({ jobId: z.string().uuid(), reason: z.string().trim().min(3, "Say why; it is recorded.").max(1000) });
export const ProposeHandOnInput = z.object({ jobId: z.string().uuid(), toCompanyId: z.string().uuid(), reason: z.string().trim().min(3).max(1000) });
export const DecideHandOnInput = z.object({ handOnId: z.string().uuid(), decision: z.enum(["agree", "refuse"]) });
export const RespondHandOnInput = z.object({ handOnId: z.string().uuid(), decision: z.enum(["accept", "decline"]) });
export const WithdrawHandOnInput = z.object({ handOnId: z.string().uuid() });
/** Delivered work not answered within this many days is approved automatically, and the money released (Take-Rate §5.11; Checklist 59.5). */
export const AUTO_APPROVE_DAYS = 3;
/** Money not paid in this many hours after someone is approved: the owner is reminded once (Checklist 59.4). */
export const PAY_IN_CHASE_HOURS = 24;
/** A hand-on the poster agreed waits this long on the receiver, then lapses (review 23 R-2). */
export const HAND_ON_DAYS = 7;
export const handOnLapsed = (decidedAt: Date | string | null) => decidedAt != null && new Date(decidedAt).getTime() < Date.now() - HAND_ON_DAYS * 86400_000;
/** A taken job still not delivered this many days after its deadline may be taken back by its poster (27 S-2; DEVIATIONS 2026-10-18). */
export const OVERDUE_GRACE_DAYS = 3;
/** When the poster may take a taken job back: OVERDUE_GRACE_DAYS after the deadline, or null for a job with no deadline. A job handed on
 *  counts from the later of its deadline and the hand-on, so a holder that took over overdue work has the grace too (28 K-6). */
export const takeBackFrom = (deadline: Date | string | null, handedOnAt: Date | string | null = null) => deadline == null ? null : new Date(Math.max(new Date(deadline).getTime(), handedOnAt ? new Date(handedOnAt).getTime() : 0) + OVERDUE_GRACE_DAYS * 86400_000);
/** A take-back that counts as not delivered on the holder's record: past the deadline, and the holder has had it at least the grace since a
 *  hand-on, so a suspended holder that took over minutes ago is not marked for work it never had time to do (28 K-6). */
export const takeBackIsFailure = (job: { deadline: Date | string | null; handed_on_at?: Date | string | null }, now = new Date()) =>
  !!job.deadline && new Date(job.deadline) < now && (!job.handed_on_at || now.getTime() >= new Date(job.handed_on_at).getTime() + OVERDUE_GRACE_DAYS * 86400_000);
/** Why the poster may not take this taken job back now, or null (27 S-2). Allowed OVERDUE_GRACE_DAYS after an undelivered deadline (or after a
 *  later hand-on, 28 K-6), or at once when the holder can no longer act (suspended or removed by an operator). The job page and the act ask
 *  the same question. */
export function takeBackRefusal(job: { state: string; deadline: Date | string | null; handed_on_at?: Date | string | null }, holderState: string | null, now = new Date()): { says: string; code: string; from?: Date } | null {
  if (job.state === "delivered") return { says: "It is delivered, so it cannot be taken back. Confirm it, or dispute it and an operator decides.", code: "delivered" };
  if (job.state !== "accepted") return { says: `A ${STATE_LABEL[job.state] ?? job.state} job cannot be taken back.`, code: "not-held" };
  if (holderState === "suspended" || holderState === "removed") return null;
  const from = takeBackFrom(job.deadline, job.handed_on_at ?? null);
  if (!from) return { says: "It has no deadline, so it is never overdue. Ask the holder in the job room to hand it back.", code: "no-deadline" };
  const late = !!job.handed_on_at && !!job.deadline && new Date(job.handed_on_at) > new Date(job.deadline);
  if (now < from) return { says: late ? `It was handed on to its holder after its deadline; it can be taken back ${OVERDUE_GRACE_DAYS} days after the hand-on if it is still not delivered.` : `It can be taken back ${OVERDUE_GRACE_DAYS} days after its deadline if it is still not delivered.`, code: "not-overdue", from };
  return null;
}

export const TickCriterionInput = z.object({ jobId: z.string().uuid(), criterion: z.coerce.number().int().min(0).max(49), on: z.boolean() });
export const NoteInput = z.object({ jobId: z.string().uuid(), note: z.string().trim().max(2000).optional() });
/** Confirm; `__auto` is the server's alone: Pantara AI checked the delivery and releases it within the owner's limits (Checklist 59.5). */
export const ConfirmInput = NoteInput.extend({ __auto: z.literal("checks_passed").optional() });
/** What the worker needs access to, each line given or not (Checklist 52.3); an empty list says nothing is needed. */
export const SetAccessInput = z.object({ jobId: z.string().uuid(), lines: z.array(z.object({ what: z.string().trim().min(3, "Say what they need access to.").max(120), connector: z.enum(["google", "x"]).nullable().optional(), given: z.boolean() })).max(8, "At most 8 lines.") });
/** What a delivery may carry (0133): a link, a file, a note, or none of them. */
export const DELIVERY_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain"];
export const DELIVERY_ACCEPT = [...DELIVERY_TYPES, ".txt", ".md", ".csv"].join(",");
const WHOLE_LINK = "Write the whole address of the work, starting with https://.";
export const DeliverInput = NoteInput.extend({
  link: z.string().trim().max(500).url(WHOLE_LINK).regex(/^https?:\/\//i, WHOLE_LINK).optional(),
  file: z.instanceof(Uint8Array).transform((b) => Buffer.from(b)).optional(), // a Buffer is one
});
export const SaveSearchInput = z.object({ name: z.string().trim().min(1).max(80), params: z.object({ state: z.string().max(20).optional(), dueBefore: z.string().max(30).optional(), q: z.string().max(120).optional(), field: z.string().regex(/^[A-Za-z0-9]{1,8}(,[A-Za-z0-9]{1,8}){0,11}$/).optional() /* one field, or up to twelve picked together (M7) */, priceMin: z.string().regex(/^\d+$/).optional(), priceMax: z.string().regex(/^\d+$/).optional(), currency: z.enum(CURRENCIES).optional(), paymentKind: z.string().max(10).optional() }) });
export const SearchIdInput = z.object({ searchId: z.string().uuid() });
