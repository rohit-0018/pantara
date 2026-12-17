import { z } from "zod";
import { CURRENCIES, MAX_PRICE_MINOR } from "@/core/money";
import { futureDate } from "@/modules/jobs/schema";

const minor = z.union([z.bigint(), z.number().int().nonnegative(), z.string().regex(/^\d{1,15}$/)]).transform((v) => BigInt(v))
  .refine((v) => v <= MAX_PRICE_MINOR, "The price can be at most 10,000,000."); // a row left at 0 is unpriced, refused at posting; the ceiling holds here (25 I-4)

export const BriefItem = z.object({ q: z.string().trim().min(1).max(300), a: z.string().trim().max(1000), state: z.enum(["answered", "unknown", "skipped"]), offered: z.array(z.string().trim().max(120)).max(8).optional() });
export const CutReason = z.object({ source: z.enum(["answer", "assumption", "goal"]), answer: z.number().int().min(0).max(40), text: z.string().trim().min(1).max(300) });
export const CutBasis = z.object({ summary: z.string().trim().max(600), answers: z.array(z.object({ answer: z.number().int().min(1).max(40), effect: z.string().trim().max(400), rows: z.array(z.number().int()).max(60) })).max(40), assumptions: z.array(z.object({ about: z.string().trim().max(200), assumed: z.string().trim().max(400), change: z.string().trim().max(300), rows: z.array(z.number().int()).max(60) })).max(20), leftOut: z.array(z.object({ what: z.string().trim().max(200), because: z.string().trim().max(300) })).max(20) });
export const DecomposeInput = z.object({ objective: z.string().trim().min(12, "Say what you need in a sentence or two.").max(4000), /** cut in a project's own conversation: the plan belongs to that project and its jobs post into it (OPEN-ASKS Q6) */ projectId: z.string().uuid().optional(), /** a written-up trade picked as it stands: cut from it, the same every time */ template: z.string().trim().max(80).optional(),
  /** market facts searched on the web this conversation, each with its source url, for the cut to use (client call 2026-11-07) */ facts: z.string().trim().max(2000).optional(),
  /** the member's budget for the work, whole units in their currency; "I don't know" leaves it out (user decision 2026-11-08) */ budget: z.number().positive().max(10_000_000).optional(),
  /** the currency the member said the budget in, when not the company's: kept, never converted (QA 2026-12-12 #49) */ budgetCurrency: z.string().trim().toUpperCase().pipe(z.enum([...CURRENCIES, "INR"])).optional(),
  /** the amount to raise, only from the member's own answer or words; "I don't know" leaves it out (QA 2026-11-08: guessed raises) */ raise: z.number().positive().max(10_000_000).optional(),
  /** the questions asked in the conversation and the member's answers, set by the server only (QA 2026-11-14) */ __brief: z.array(BriefItem).max(40).optional(),
  /** the conversation's first message, set by the server only: a trade picked there is the cut's starting point */ __opened: z.string().max(4000).optional(),
  /** the model picked when the card was drawn, set by the server only */ __model: z.string().max(200).optional(),
  /** the answers to the picked template's own questions, set by the server only: the template is cut fitted to them (design/32) */
  __answers: z.record(z.string().max(40), z.union([z.string().max(40), z.array(z.string().max(40)).max(12)])).optional() });
export const PlanRow = z.object({
  seq: z.number().int().min(1).max(60),
  /** a test the rows after it wait on, and what the member recorded (client feedback 2026-11-29) */ gate: z.object({ measure: z.string().trim().min(1).max(160), pass: z.string().trim().min(1).max(160), result: z.enum(["passed", "failed"]).nullable().optional() }).optional(),
  title: z.string().trim().min(3).max(160),
  /** the full working title the cut wrote; the rules and Pantara AI read it, the board shows title (call 2026-12-07, 05:22). Dropped when the member renames the row. */ workTitle: z.string().trim().min(3).max(160).optional().nullable(),
  fieldId: z.string().trim().min(2).max(8),
  postedJobId: z.string().uuid().optional().nullable(), // set once this row is posted; the rest of the plan stays open
  typeCode: z.string().trim().max(40).optional().nullable(),
  price: minor.optional().nullable(),
  currency: z.enum(CURRENCIES).default("GBP"),
  criteria: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
  /** how success is measured, as the owner keeps it on the confirm sheet (Checklist 54); unset, the sheet suggests one */ measures: z.array(z.string().trim().min(1).max(200)).max(8).optional(),
  scope: z.string().trim().max(600).optional().nullable(), // what is in and out (design/19); posted as the job's description
  phase: z.enum(["ground", "build", "verify", "ship"]).optional().nullable(),
  dependsOn: z.array(z.number().int().min(1)).default([]),
  gap: z.boolean().optional(),
  due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  weeks: z.number().min(0.5).max(104).optional().nullable(), // the member's own time for the job; unset, the board guesses (client 2026-11-05)
  /** Pantara AI could make it; `by` says who does (client call 2026-11-07) */ ai: z.object({ kind: z.string().max(40), what: z.string().max(120).nullable(), aiHours: z.number().min(0).max(200).nullable(), marketWeeks: z.number().min(0).max(104).nullable() }).optional().nullable(),
  /** "you": the owner's own act, never posted and not Pantara AI's (Checklist 23) */ by: z.enum(["market", "ai", "you"]).optional(),
  /** when the owner marked their own ("you") job done */ doneAt: z.string().datetime().optional().nullable(),
  /** the member moved it to the market themselves (setBy), so no default moves it back */ byPicked: z.boolean().optional(),
  capital: z.enum(["equity", "raise"]).optional().nullable(),
  /** good to have, not needed for the goal (call 2026-11-26, 07:02) */ optional: z.boolean().optional(),
  /** where the price came from; an estimate is always shown as one (user decision 2026-11-08) */ priceFrom: z.enum(["settled", "estimate", "member"]).optional(),
  priceSource: z.string().max(300).optional().nullable(),
  /** a capital row's raise target in minor units, its price left empty (user decision 2026-11-08) */ raise: z.string().regex(/^\d{1,15}$/).optional().nullable(),
  /** why this job is in the plan: an answer, an assumption or the goal (QA 2026-11-14) */ from: z.array(CutReason).max(6).optional(),
  /** where it is offered when posted, as the owner set it (Checklist 51): start at a step, or one company they name */ route: z.object({ pick: z.enum(["team", "known", "chosen", "market"]).nullable().optional(), companyId: z.string().uuid().nullable().optional(), movesOn: z.boolean().optional() }).nullable().optional(),
});
export type PlanRow = z.infer<typeof PlanRow>;
export const SavePlanInput = z.object({ planId: z.string().uuid(), rows: z.array(PlanRow).min(1).max(60), title: z.string().trim().max(160).optional(),
  /** the plan's updated_at as the form drew it: a save from rows read before a change is refused, not written over it (design/29 §Canvas) */ at: z.string().datetime().optional() });
const typedPrice = z.union([z.number().nonnegative(), z.string().trim().max(24)]).nullable(); // as the member says it: "100" is 100.00, null clears it
const editable = { typeCode: z.string().trim().max(40).nullable().optional(), price: typedPrice.optional(), currency: z.enum(CURRENCIES).optional(), criteria: z.array(z.string().trim().min(1).max(300)).min(1).max(20).optional(), measures: z.array(z.string().trim().min(1).max(200)).max(8).optional(), scope: z.string().trim().max(600).nullable().optional(), phase: z.enum(["ground", "build", "verify", "ship"]).nullable().optional(), dependsOn: z.array(z.number().int().min(1).max(60)).max(60).optional(), weeks: z.number().min(0.5).max(104).nullable().optional(), due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(), /** only Undo sets it: a row cut with no job type behind it */ gap: z.boolean().nullable().optional(), /** a capital row's raise target, as the member says it */ raise: typedPrice.optional() };
export const EditRowsInput = z.object({ planId: z.string().uuid(),
  /** Undo writes exactly the old values: a price left empty stays empty rather than taking the settled-work suggestion */ __exact: z.boolean().optional(),
  /** the plan's `at` as studio_plan read it: an edit on rows read before another change is refused, never merged over it */ at: z.string().datetime(),
  set: z.array(z.object({ seq: z.number().int().min(1).max(60), title: z.string().trim().min(3).max(160).optional(), /** Undo's alone: the cut's working title put back with the old title */ workTitle: z.string().trim().min(3).max(160).nullable().optional(), fieldId: z.string().trim().min(2).max(8).optional(), ...editable })).max(60).default([]),
  add: z.array(z.object({ title: z.string().trim().min(3).max(160), fieldId: z.string().trim().min(2).max(8), ...editable })).max(60).default([]),
  drop: z.array(z.number().int().min(1).max(60)).max(60).default([]),
  /** the rows first to last by seq, once any drops and before any adds (which go at the end); numbers stay as they are */ order: z.array(z.number().int().min(1).max(60)).min(1).max(60).optional() });
/** One job put on a project's map in a few words, from its form or its Studio (user 2026-11-27). */
export const AddBrickInput = z.object({ projectId: z.string().uuid(), /** the plan of the project it joins (Checklist 48); none: the project's newest */ planId: z.string().uuid().optional(), title: z.string().trim().min(3).max(160), fieldId: z.string().trim().min(2).max(8), price: typedPrice.optional(), currency: z.enum(CURRENCIES).optional(), scope: z.string().trim().max(600).nullable().optional(), criteria: z.array(z.string().trim().min(1).max(300)).min(1).max(20).optional(), dependsOn: z.array(z.number().int().min(1).max(60)).max(60).optional() });
export const PostPlanInput = z.object({ planId: z.string().uuid(), seqs: z.array(z.number().int()).optional(), /** pieces Pantara AI made in the same conversation, kept in the project made */ pieces: z.array(z.string().uuid()).max(12).optional(), title: z.string().trim().min(3).max(160).optional(), deadline: futureDate.optional().nullable(),
  hold: z.enum(["on_post", "on_accept", "none"]).optional(), visibility: z.enum(["public", "members"]).optional(),
  /** who gets a row instead of the market: one company it is offered to, or a society of the poster's that sees it (client call 2026-12-07, brick routes). The confirm
   *  sheet's alone, so the Studio chat never names a company the member did not pick there */ __to: z.array(z.object({ seq: z.number().int().min(1).max(60), companyId: z.string().uuid().optional(), societyId: z.string().uuid().optional() }).refine((t) => !!t.companyId !== !!t.societyId, "Send a job to one company or to one society.")).max(60).optional(),
  /** keep what is posted as this company's own trade for next time (client call 2026-10-19, item 34) */ keep: z.boolean().optional(),
  /** the owner ticked that they checked the checklist, deliverables, measures, price and deadline, and that a dispute is judged on them (Checklist 54) */ confirmed: z.boolean().optional() });
/** Market rows held for a Pantara AI piece, posted from the server once it is done (design/35): the page need not stay open. */
export const PostAfterAiInput = PostPlanInput.pick({ planId: true, hold: true, __to: true, confirmed: true }).extend({ seqs: z.array(z.number().int().min(1).max(60)).min(1).max(60) });
export const MarkYoursInput = z.object({ planId: z.string().uuid(), seq: z.number().int().min(1).max(60), done: z.boolean() });
export const SetByInput = z.object({ planId: z.string().uuid(), seq: z.number().int().min(1).max(60), by: z.enum(["market", "ai"]) });
export const SetRouteInput = z.object({ planId: z.string().uuid(), seq: z.number().int().min(1).max(60), pick: z.enum(["team", "known", "chosen", "market"]).nullable(), companyId: z.string().uuid().optional(), movesOn: z.boolean().optional() });
export const FitBudgetInput = z.object({ planId: z.string().uuid() });
export const PlanIdInput = z.object({ planId: z.string().uuid() });
/** The answers to a template's questions, by question id; an unknown one is ignored and a missing one takes the template as written. */
export const TailorPlanInput = z.object({ planId: z.string().uuid(), answers: z.record(z.string().max(40), z.union([z.string().max(40), z.array(z.string().max(40)).max(12)])).default({}) });
/** Ask Pantara AI for a plan row (client call 2026-11-07, P12): a free check and price first; redo asks again for a piece already made. */
export const QuoteAiWorkInput = z.object({ planId: z.string().uuid(), seq: z.number().int().min(1).max(60), redo: z.boolean().optional(), /** a new logo: how many directions to draw, 1 to 5 (call 2026-11-26, 17:39) */ versions: z.number().int().min(1).max(5).optional(),
  /** the picked model and Best quality, set by the server only (client 2026-12-02) */ __model: z.string().max(200).optional(), __best: z.boolean().optional() });
/** Confirm the free check's price: the run starts only here (user decision 2026-11-08). */
export const RunAiWorkInput = z.object({ quoteId: z.string().uuid() });
/** "How many copies should I make?" (call 2026-11-26, 17:39): a new logo's directions, picked on its card before it is made. */
export const SetAiVersionsInput = z.object({ quoteId: z.string().uuid(), versions: z.number().int().min(1).max(5) });
/** Several confirmed quotes of one plan, started together (client call 2026-11-07). */
export const RunAiWorksInput = z.object({ planId: z.string().uuid(), quoteIds: z.array(z.string().uuid()).min(1).max(24) });
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "A colour is written #rrggbb.");
/** A free edit of a made piece (client feedback 2026-11-08): its name, tagline and colours; the server redraws it from the kept drawing. */
export const EditAiWorkInput = z.object({ workId: z.string().uuid(), name: z.string().trim().min(1).max(60).optional(), tagline: z.string().trim().max(120).optional(),
  recolour: z.array(z.object({ from: hex, to: hex })).max(12).default([]), /** switch to another direction drawn with it */ concept: z.number().int().min(0).max(2).optional() });
/** A change asked of Pantara AI: sized and priced first, then run once the member confirms that quote. */
export const SizeAiChangeInput = z.object({ workId: z.string().uuid(), ask: z.string().trim().min(3, "Say what should change.").max(1000), /** read by core/documents in the act (call 2026-11-26, 19:06) */ files: z.unknown().optional() });
export const ChangeAiWorkInput = z.object({ quoteId: z.string().uuid() });
