import { z } from "zod";

export const CheckKindSchema = z.enum(["person", "entity", "investor"]);

export const StartCheckInput = z.object({
  kind: CheckKindSchema,
  note: z.string().trim().max(500).optional(),
});

export const RecordResultInput = z.object({
  checkId: z.string().uuid(),
  result: z.enum(["passed", "failed"]),
  notes: z.string().trim().max(1000).optional(),
  /** the operator's own remark: kept in the audit trail, never shown or sent to the member (26 N-11) */
  internal: z.string().trim().max(1000).optional(),
}).refine((v) => v.result !== "failed" || (v.notes ?? "").length >= 3, {
  // a fail with no why left the member with "did not pass" and nothing to fix (G.md D10)
  path: ["notes"], message: "Write why it did not pass; they are shown it and need it to try again.",
});

export const KIND_LABEL: Record<z.infer<typeof CheckKindSchema>, string> = {
  person: "Identity check",
  entity: "Company check",
  investor: "Investor check",
};

/** A check's short reference, printed to the member beside "checked by Pantara staff" and to the operator beside the staff member's
 *  address, so the person who checked is named on request without their name or address on a member's screen (26 C-17). */
export const checkRef = (id: string) => `C-${id.replace(/-/g, "").slice(-6).toUpperCase()}`;
