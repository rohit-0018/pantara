import { z } from "zod";
import { REGIONS, INVESTOR_BASES } from "./capital";

export const CheckKindSchema = z.enum(["person", "entity", "investor", "raiser", "raise_closed"]);

const blank = (v: unknown) => (v === "" || v === null ? undefined : v);
/** What an investor or raiser check rests on (0090): said by the member when they start it, confirmed or corrected by the reviewer. */
const CapitalProof = {
  region: z.preprocess(blank, z.enum(REGIONS).optional()),
  country: z.preprocess((v) => (typeof v === "string" ? blank(v.trim().toUpperCase()) : v), z.string().regex(/^[A-Z]{2}$/, "A two-letter country code, such as GB or US.").optional()),
  basis: z.preprocess(blank, z.enum(INVESTOR_BASES).optional()),
  /** the day the investor signed the statement, YYYY-MM-DD */
  statementAt: z.preprocess(blank, z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "A date, such as 2026-11-25.").optional()),
  /** the US route's minimum investment, in whole US dollars */
  minInvestmentUsd: z.preprocess((v) => (v === "" || v == null ? undefined : Number(String(v).replace(/[,$\s]/g, ""))), z.number().int().positive().max(1e12).optional()),
};

export const StartCheckInput = z.object({
  kind: CheckKindSchema,
  note: z.string().trim().max(500).optional(),
  ...CapitalProof,
});

export const RecordResultInput = z.object({
  checkId: z.string().uuid(),
  result: z.enum(["passed", "failed"]),
  notes: z.string().trim().max(1000).optional(),
  /** the operator's own remark: kept in the audit trail, never shown or sent to the member (26 N-11) */
  internal: z.string().trim().max(1000).optional(),
  ...CapitalProof,
  /** a raiser check: the reviewer read the financials, the cap table and the pitch, and found nobody barred from raising */
  documentsChecked: z.preprocess((v) => v === true || v === "on" || v === "true", z.boolean()).optional(),
}).refine((v) => v.result !== "failed" || (v.notes ?? "").length >= 3, {
  // a fail with no why left the member with "did not pass" and nothing to fix (G.md D10)
  path: ["notes"], message: "Write why it did not pass; they are shown it and need it to try again.",
});

export const KIND_LABEL: Record<z.infer<typeof CheckKindSchema>, string> = {
  person: "Identity check",
  entity: "Company check",
  investor: "Investor check",
  raiser: "Raiser check",
  raise_closed: "Closed raise",
};

/** A check's short reference, printed to the member beside "checked by Pantara staff" and to the operator beside the staff member's
 *  address, so the person who checked is named on request without their name or address on a member's screen (26 C-17). */
export const checkRef = (id: string) => `C-${id.replace(/-/g, "").slice(-6).toUpperCase()}`;
