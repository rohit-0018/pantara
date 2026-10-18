import { z } from "zod";
import { CURRENCIES } from "@/core/money";

export const Criterion = z.object({ text: z.string().trim().min(1).max(300) });
export const PaymentTerms = z.object({
  hold: z.enum(["on_post", "on_accept", "none"]).default("on_accept"),
  kinds: z.array(z.enum(["fiat", "usdc", "other"])).min(1).default(["fiat"]),
  upfrontPct: z.coerce.number().int().min(0).max(100).default(0),
});
export type PaymentTerms = z.infer<typeof PaymentTerms>;

const minor = z.union([z.bigint(), z.number().int().nonnegative(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v));
const futureDate = z.coerce.date().refine((d) => d.getTime() > Date.now(), "The deadline must be in the future.");

export const DONE_MISSING = "Say what 'done' means: at least one criterion.";
export const JobBody = z.object({
  title: z.string().trim().min(3, "Give it a title.").max(160),
  description: z.string().trim().max(8000).default(""),
  fieldId: z.string().trim().min(2).max(8),
  jobTypeCode: z.string().trim().max(40).optional().or(z.literal("")).transform((v) => v || undefined),
  price: minor,
  currency: z.enum(CURRENCIES),
  deadline: futureDate.optional().nullable(),
  criteria: z.array(Criterion).min(1, DONE_MISSING).max(20), // a job is posted with what "done" means; drafts stay free (SPEC §Posting · L145, L158; gap P1-12)
  paymentTerms: PaymentTerms.default({}),
  visibility: z.enum(["public", "members", "society"]).default("public"),
  societyId: z.string().uuid().optional().nullable(),
});
export type JobBody = z.infer<typeof JobBody>;

export const PostInput = JobBody.extend({
  draftId: z.string().uuid().optional(),
  templateId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  inviteCompanyId: z.string().uuid().optional(), // post it to one company: members-only, and they are invited the moment it exists
});
export const EditInput = JobBody.partial().extend({ jobId: z.string().uuid() });
export const SaveDraftInput = z.object({ draftId: z.string().uuid().optional(), body: z.record(z.unknown()).refine((b) => JSON.stringify(b).length <= 20_000, "A draft holds at most 20,000 characters.") });
export const DeleteDraftInput = z.object({ draftId: z.string().uuid() });
export const WithdrawInput = z.object({ jobId: z.string().uuid(), reason: z.string().trim().min(3, "Say why; it is recorded.").max(1000) });
export const RepostInput = z.object({ jobId: z.string().uuid(), deadline: futureDate.optional().nullable(), criteria: z.array(Criterion).max(20).optional() }); // criteria for a job posted before they were required (review 23 R-5)
export const SaveTemplateInput = z.object({ jobId: z.string().uuid(), name: z.string().trim().min(1).max(120) });
export const DeleteTemplateInput = z.object({ templateId: z.string().uuid() });
export const PostFromTemplateInput = z.object({ templateId: z.string().uuid(), deadline: futureDate.optional().nullable(), price: minor.optional() });

export const STATE_LABEL: Record<string, string> = {
  draft: "Draft", open: "Open", accepted: "Taken", delivered: "Delivered", confirmed: "Both ticked", paid: "Settled",
  withdrawn: "Withdrawn", expired: "Expired", handed_back: "Handed back", disputed: "Disputed",
};

export const JobIdInput = z.object({ jobId: z.string().uuid() });
export const AcceptInput = z.object({ jobId: z.string().uuid(), note: z.string().trim().max(1000).optional() });
export const CounterOfferInput = z.object({ jobId: z.string().uuid(), price: minor.optional(), deadline: futureDate.optional().nullable(), note: z.string().trim().max(1000).optional() })
  .refine((v) => v.price !== undefined || v.deadline, { message: "Propose a different price, a different deadline, or both." });
export const DecideCounterOfferInput = z.object({ offerId: z.string().uuid(), decision: z.enum(["accept", "refuse"]) });
export const WithdrawCounterOfferInput = z.object({ offerId: z.string().uuid() });
export const AskInput = z.object({ jobId: z.string().uuid(), body: z.string().trim().min(3).max(2000) });
export const AnswerInput = z.object({ questionId: z.string().uuid(), answer: z.string().trim().min(1).max(4000) });
export const InviteInput = z.object({ jobId: z.string().uuid(), companyId: z.string().uuid() });
export const RespondInvitationInput = z.object({ invitationId: z.string().uuid(), decision: z.enum(["accept", "decline"]) });
export const ReasonInput = z.object({ jobId: z.string().uuid(), reason: z.string().trim().min(3, "Say why; it is recorded.").max(1000) });
export const ProposeHandOnInput = z.object({ jobId: z.string().uuid(), toCompanyId: z.string().uuid(), reason: z.string().trim().min(3).max(1000) });
export const DecideHandOnInput = z.object({ handOnId: z.string().uuid(), decision: z.enum(["agree", "refuse"]) });
export const RespondHandOnInput = z.object({ handOnId: z.string().uuid(), decision: z.enum(["accept", "decline"]) });
export const WithdrawHandOnInput = z.object({ handOnId: z.string().uuid() });
/** A hand-on the poster agreed waits this long on the receiver, then lapses (review 23 R-2). */
export const HAND_ON_DAYS = 7;
export const handOnLapsed = (decidedAt: Date | string | null) => decidedAt != null && new Date(decidedAt).getTime() < Date.now() - HAND_ON_DAYS * 86400_000;
export const TickCriterionInput = z.object({ jobId: z.string().uuid(), criterion: z.coerce.number().int().min(0).max(49), on: z.boolean() });
export const NoteInput = z.object({ jobId: z.string().uuid(), note: z.string().trim().max(2000).optional() });
export const SaveSearchInput = z.object({ name: z.string().trim().min(1).max(80), params: z.object({ state: z.string().max(20).optional(), dueBefore: z.string().max(30).optional(), q: z.string().max(120).optional(), field: z.string().max(8).optional(), priceMin: z.string().regex(/^\d+$/).optional(), priceMax: z.string().regex(/^\d+$/).optional(), currency: z.enum(CURRENCIES).optional(), paymentKind: z.string().max(10).optional() }) });
export const SearchIdInput = z.object({ searchId: z.string().uuid() });
