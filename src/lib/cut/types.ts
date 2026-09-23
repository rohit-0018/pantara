/* ─── ROUND 24 · H2 · WHAT A CUT IS, AND WHAT IT IS NOT ─────────────────────

   ⛔ **EVERY ROW NAMES ITS PATH AND EVERY CUT CARRIES A CONFIDENCE.** *His
   ruling, and the reason is the product's own: this record's whole claim is
   that a figure traces to rows, so a member is entitled to know whether the
   nine jobs in front of them came from a written-up trade or from a guess.*

   ⛔ **AND A CUT MAY REFUSE.** *The Workshop already refuses to price where the
   record is thin — `priced()` under three settlements returns nothing rather
   than a number. This is the same refusal in the same voice, applied to the
   SPLIT.* **Never a partial cut and never a silent empty one:** an empty result
   is a hypothesis, and this product refuses by name.                         */
import type { DraftBrick, DomainId, CutPath } from "../types";

/** template — a written-up trade · model — a guess a machine made · operator —
 *  a person cut it by hand, on request. ⛔ **Declared in `lib/types.ts` and
 *  re-exported here**: `DraftBlock` carries it and this file already imports
 *  that one, so declaring it here would be an ESM cycle — the fault `ROUND-20`
 *  §① says a type checker cannot see. */
export type { CutPath };

export interface CutRefusal {
  ok: false;
  /** what it could not do, in the Analyst's voice. */
  says: string;
  /** ⛔ `geo`'s `G11`, applied here: every refusal says what would make it pass. */
  wouldPass: string;
}

export interface CutRows {
  ok: true;
  path: CutPath;
  /** 0–1. What the path itself is worth, never what the rows are worth. */
  confidence: number;
  /** the thing that produced it, named: a template's label or a provider's. */
  from: string;
  rows: DraftBrick[];
}

export type Cut = CutRows | CutRefusal;

/** a template as the table holds it, with its rows already parsed. */
export interface Template {
  label: string;
  title: string;
  domain: DomainId;
  /** lowercased terms, any one of which is a hit */
  matches: string[];
  rows: Omit<DraftBrick, "openingPrice" | "timing" | "upfront">[];
  source: string;
  confidence: number;
}

/** ⛔ THE PROVIDER CONTRACT — ONE FUNCTION, AND IT IS THE WHOLE SURFACE.
 *
 *  **IN:** the member's objective, the registry it may draw from, and the
 *  record's own medians for pricing.
 *  **OUT:** rows carrying `typeCode`, `domain`, `dependsOn`, a confidence and
 *  the path that produced them — ⛔ **never a price the model invented. A price
 *  comes from the record, always**, which is why `openingPrice` is not in the
 *  shape a provider returns.
 *  **ON FAILURE OR TIMEOUT:** a `CutRefusal`, naming what it could not do.
 *
 *  ⚑ **THE SHAPE IS STATED HERE BECAUSE NOTHING IN THE TREE COULD BE COPIED.**
 *  *`BRIEF-24` H2's own note: it first said "put it behind the same adapter
 *  shape the money rails use" and there is no such shape — `adapter` appears
 *  once in `src` and it is a fixture string inside a seeded job.* **An agent
 *  told to copy an artifact it cannot find invents one.** */
export interface CutProvider {
  label: string;
  model: string;
  costPerCut: number;
  cut(input: {
    objective: string;
    registry: { code: string; domain: DomainId; name: string }[];
    medianFor(domain: DomainId, typeCode: string): number;
    signal: AbortSignal;
  }): Promise<Cut>;
}
