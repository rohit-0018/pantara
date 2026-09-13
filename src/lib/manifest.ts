/* The honest window. `/` reads this, and MANIFEST.tsv is generated from the same
   rows, so the index and the manifest cannot disagree. A surface is `built` only
   when its page renders real rows at real volume; `partial` when it renders but
   objectives are outstanding; `absent` when there is no route. */

export type Status = "built" | "partial" | "absent";

export const SURFACE_STATUS: Record<string, { status: Status; note: string }> = {
  market:     { status: "built",   note: "Colour-led listing, pill filters, demand and settled price drawn before you post, matching with named reasons, brick detail." },
  analyst:    { status: "built",   note: "Decomposition into authorisable drafts, provenance chips on every claim, refusals where the sample is thin, flagged gap rows, live metering against the allowance." },
  clerk:      { status: "absent", note: "" },
  trust:      { status: "absent", note: "" },
  onboarding: { status: "absent", note: "" },
  wire:       { status: "built",   note: "Three lenses with Trending ranked on likes alone, the act-picker composer, the deferred channel and the 20-word fold ceiling, house-voice placement rules, exact outside-event joins, the flank and the ticker." },
  work:       { status: "built",   note: "Consequence banding, the committed future, the issuer's half, the three exits, custody. Capacity cap stated absent, with its reason." },
  record:     { status: "built",   note: "The wall, standing with its denominator and interval, bands, another member's record with a real route, portable credential with selective disclosure." },
  money:      { status: "built",   note: "Four figures and a net at read time, by-asset split, the cascade, hold/release rows, deferred vesting, unwinding, disputes, the export." },
  inbox:      { status: "built",   note: "Direct, derived venture and society rooms, the two lenses with counts, requests as one answerable card, a brick cut from a thread in two fields, tombstones. Consent over reach is stated absent." },
  workroom:   { status: "built",   note: "Calls attached to their subject, the five relation preconditions named, two clocks on every time, the diary interleaving calls and deadlines, a live room with device controls and the shared job, notes, consent-gated transcripts, the tier boundary." },
  consensus:  { status: "built",   note: "Price matrix on the inverted block, demand temperature with shrinkage, fill velocity and trend, a grid cartogram whose tiles open onto the work, saved views with live thresholds, and the refusal fold." },
  network:    { status: "built",   note: "The map drawn from confirmed work only, consent-bound rendering, neighbourhood selection, replay, routes, capability inventory, reach by degree, concentration, blocked ventures and unblocking routes." },
  premium:    { status: "built",   note: "Three tiers as numeric limits, live usage against your caps, the upgrade reason named at the limit, rate distributions from settled rows, downgrade without loss, and where tier may and may not matter." },
  life:       { status: "built",   note: "Two cards, the declared mark on every typed field, per-field visibility with no permissive default, matching bars answered in bands, consent defaulting to off, introductions as priced work." },
  race:       { status: "built",   note: "Three boards as three shapes — a column, a coverage matrix, a river. Derived bands cut at real gaps, evidence width on every row, the 1/k weighting as a toggle, earned faces including the tier nobody has reached." },
  societies:  { status: "built",   note: "Three doors with the failed clause named, the banded membership probe with its ten-question window, both walls enforced at the read, the append-only trail, escalation, the room lens on the market." },
};
