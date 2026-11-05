import { z } from "zod";
import { CURRENCIES, MAX_PRICE_MINOR } from "@/core/money";
import { futureDate } from "@/modules/jobs/schema";

const minor = z.union([z.bigint(), z.number().int().nonnegative(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v))
  .refine((v) => v <= MAX_PRICE_MINOR, "The price can be at most 10,000,000."); // a row left at 0 is unpriced, refused at posting; the ceiling holds here (25 I-4)

export const DecomposeInput = z.object({ objective: z.string().trim().min(12, "Say what you need in a sentence or two.").max(4000), /** a written-up trade picked as it stands: cut from it, the same every time */ template: z.string().trim().max(80).optional() });
export const PlanRow = z.object({
  seq: z.number().int().min(1).max(60),
  title: z.string().trim().min(3).max(160),
  fieldId: z.string().trim().min(2).max(8),
  postedJobId: z.string().uuid().optional().nullable(), // set once this row is posted; the rest of the plan stays open
  typeCode: z.string().trim().max(40).optional().nullable(),
  price: minor.optional().nullable(),
  currency: z.enum(CURRENCIES).default("GBP"),
  criteria: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
  scope: z.string().trim().max(600).optional().nullable(), // what is in and out (design/19); posted as the job's description
  phase: z.enum(["ground", "build", "verify", "ship"]).optional().nullable(),
  dependsOn: z.array(z.number().int().min(1)).default([]),
  gap: z.boolean().optional(),
  weeks: z.number().min(0.5).max(104).optional().nullable(), // the member's own time for the job; unset, the board guesses (client 2026-11-05)
});
export type PlanRow = z.infer<typeof PlanRow>;
export const SavePlanInput = z.object({ planId: z.string().uuid(), rows: z.array(PlanRow).min(1).max(60), title: z.string().trim().max(160).optional(),
  /** the plan's updated_at as the form drew it: a save from rows read before a change is refused, not written over it (design/29 §Canvas) */ at: z.string().datetime().optional() });
const typedPrice = z.union([z.number().nonnegative(), z.string().trim().max(24)]).nullable(); // as the member says it: "100" is 100.00, null clears it
const editable = { typeCode: z.string().trim().max(40).nullable().optional(), price: typedPrice.optional(), currency: z.enum(CURRENCIES).optional(), criteria: z.array(z.string().trim().min(1).max(300)).min(1).max(20).optional(), scope: z.string().trim().max(600).nullable().optional(), phase: z.enum(["ground", "build", "verify", "ship"]).nullable().optional(), dependsOn: z.array(z.number().int().min(1).max(60)).max(60).optional(), weeks: z.number().min(0.5).max(104).nullable().optional(), /** only Undo sets it: a row cut with no job type behind it */ gap: z.boolean().nullable().optional() };
export const EditRowsInput = z.object({ planId: z.string().uuid(),
  /** Undo writes exactly the old values: a price left empty stays empty rather than taking the settled-work suggestion */ __exact: z.boolean().optional(),
  /** the plan's `at` as studio_plan read it: an edit on rows read before another change is refused, never merged over it */ at: z.string().datetime(),
  set: z.array(z.object({ seq: z.number().int().min(1).max(60), title: z.string().trim().min(3).max(160).optional(), fieldId: z.string().trim().min(2).max(8).optional(), ...editable })).max(60).default([]),
  add: z.array(z.object({ title: z.string().trim().min(3).max(160), fieldId: z.string().trim().min(2).max(8), ...editable })).max(60).default([]),
  drop: z.array(z.number().int().min(1).max(60)).max(60).default([]),
  /** the rows first to last by seq, once any drops and before any adds (which go at the end); numbers stay as they are */ order: z.array(z.number().int().min(1).max(60)).min(1).max(60).optional() });
export const PostPlanInput = z.object({ planId: z.string().uuid(), seqs: z.array(z.number().int()).optional(), title: z.string().trim().min(3).max(160).optional(), deadline: futureDate.optional().nullable(),
  hold: z.enum(["on_post", "on_accept", "none"]).optional(), visibility: z.enum(["public", "members"]).optional(),
  /** keep what is posted as this company's own trade for next time (client call 2026-10-19, item 34) */ keep: z.boolean().optional() });
export const PlanIdInput = z.object({ planId: z.string().uuid() });
/** The answers to a template's questions, by question id; an unknown one is ignored and a missing one takes the template as written. */
export const TailorPlanInput = z.object({ planId: z.string().uuid(), answers: z.record(z.string().max(40), z.string().max(40)).default({}) });
