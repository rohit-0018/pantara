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

export const JobBody = z.object({
  title: z.string().trim().min(3, "Give it a title.").max(160),
  description: z.string().trim().max(8000).default(""),
  fieldId: z.string().trim().min(2).max(8),
  jobTypeCode: z.string().trim().max(40).optional().or(z.literal("")).transform((v) => v || undefined),
  price: minor,
  currency: z.enum(CURRENCIES),
  deadline: futureDate.optional().nullable(),
  criteria: z.array(Criterion).max(20).default([]),
  paymentTerms: PaymentTerms.default({}),
  visibility: z.enum(["public", "members", "society"]).default("public"),
  societyId: z.string().uuid().optional().nullable(),
});
export type JobBody = z.infer<typeof JobBody>;

export const PostInput = JobBody.extend({
  draftId: z.string().uuid().optional(),
  templateId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
});
export const EditInput = JobBody.partial().extend({ jobId: z.string().uuid() });
export const SaveDraftInput = z.object({ draftId: z.string().uuid().optional(), body: z.record(z.unknown()) });
export const DeleteDraftInput = z.object({ draftId: z.string().uuid() });
export const WithdrawInput = z.object({ jobId: z.string().uuid(), reason: z.string().trim().min(3, "Say why; it is recorded.").max(1000) });
export const RepostInput = z.object({ jobId: z.string().uuid(), deadline: futureDate.optional().nullable() });
export const SaveTemplateInput = z.object({ jobId: z.string().uuid(), name: z.string().trim().min(1).max(120) });
export const DeleteTemplateInput = z.object({ templateId: z.string().uuid() });
export const PostFromTemplateInput = z.object({ templateId: z.string().uuid(), deadline: futureDate.optional().nullable(), price: minor.optional() });

export const STATE_LABEL: Record<string, string> = {
  draft: "Draft", open: "Open", accepted: "Held", delivered: "Delivered", confirmed: "Both ticked", paid: "Settled",
  withdrawn: "Withdrawn", expired: "Expired", handed_back: "Handed back", disputed: "Disputed",
};
