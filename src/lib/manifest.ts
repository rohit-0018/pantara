/* The honest window. `/` reads this, and MANIFEST.tsv is generated from the same
   rows, so the index and the manifest cannot disagree. A surface is `built` only
   when its page renders real rows at real volume; `partial` when it renders but
   objectives are outstanding; `absent` when there is no route. */

export type Status = "built" | "partial" | "absent";

export const SURFACE_STATUS: Record<string, { status: Status; note: string }> = {
  market:     { status: "partial", note: "Listing, scoping, matching, demand + price reference, brick detail. Escrow shown as state; no reporting export." },
  analyst:    { status: "absent", note: "" },
  clerk:      { status: "absent", note: "" },
  trust:      { status: "absent", note: "" },
  onboarding: { status: "absent", note: "" },
  wire:       { status: "absent", note: "" },
  work:       { status: "absent", note: "" },
  record:     { status: "absent", note: "" },
  money:      { status: "absent", note: "" },
  inbox:      { status: "absent", note: "" },
  workroom:   { status: "absent", note: "" },
  consensus:  { status: "absent", note: "" },
  network:    { status: "absent", note: "" },
  premium:    { status: "absent", note: "" },
  life:       { status: "absent", note: "" },
  race:       { status: "absent", note: "" },
  societies:  { status: "absent", note: "" },
};
