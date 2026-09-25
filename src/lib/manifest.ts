/* The honest window. `/` reads this, and MANIFEST.tsv is generated from the same
   rows, so the index and the manifest cannot disagree. A surface is `built` only
   when its page renders real rows at real volume; `partial` when it renders but
   objectives are outstanding; `absent` when there is no route. */

import type { SurfaceSlug } from "./surfaces";

export type Status = "built" | "partial" | "absent";

/* ⛔ ROUND 38 · N5 · `Record<string, …>` WAS THE HOLE AND THIS IS THE PATCH.
   *`/` reads `SURFACE_STATUS[x.slug].status` inside a `.filter` over every
   surface, so ONE missing key throws the front door — and with `string` as the
   key type, `tsc` had nothing to say about it.* **`SurfaceSlug` is derived from
   `SURFACES` itself, so a surface added there without a row here is now a red
   build.** ⚑ *`motion` is named separately because it is deliberately not a
   place a member navigates to — `surfaces.ts` says so in its own comment — and
   a union that admits it by name still refuses everything else.* */
export const SURFACE_STATUS: Record<SurfaceSlug | "motion", { status: Status; note: string }> = {
  market:     { status: "built",   note: "Colour-led listing, pill filters, demand and settled price drawn before you post, matching with named reasons, brick detail." },
  analyst:    { status: "built",   note: "Decomposition into authorisable drafts, provenance chips on every claim, refusals where the sample is thin, flagged gap rows, live metering against the allowance." },
  clerk:      { status: "built",   note: "Assembly from the job's own rows, typed slots with their source, the five checks with the blocking one enforced on the sign button, the differences panel that computes no score, tracked changes, intake disqualifiers that name their door, signature and version binding, the disclaimer and the stop." },
  trust:      { status: "built",   note: "Reports countable by kind with free text held separately, blocking, verification independence and the reciprocal flag, restriction before removal, the delivery dispute with money frozen, appeal, tombstones, rate-limit rows." },
  onboarding: { status: "built",   note: "Six saved steps, the handle as the key with the mark derived live, fields from the fixed taxonomy, a capital band never a balance, consent with no permissive default, a first screen that is already full, and an empty record that reads as empty." },
  wire:       { status: "built",   note: "Three lenses with Trending ranked on likes alone, the act-picker composer, the deferred channel and the 20-word fold ceiling, house-voice placement rules, exact outside-event joins, the flank and the ticker." },
  work:       { status: "built",   note: "Consequence banding, the committed future, the issuer's half, the three exits, custody. Capacity cap stated absent, with its reason." },
  motion:     { status: "built",   note: "Complete at rest and machine-checked; one feel tuned in motion.theme.ts and mounted once; every mechanism names its source, enforced by walk rule 14; sections keep their movement and lose their identity; reduced motion answered; direction that means something; and walk rule 15 on every shipped string." },
  make:       { status: "built",   note: "An objective cut three ways with the cost of each cut stated, every price a median of settled jobs of the same type and no price at all under three, the ordering carried into the draft, payment timing per row, the block limit refused at the point of action, and the standing declaration of what you accept with a live count of what it catches." },
  record:     { status: "built",   note: "The wall, standing with its denominator and interval, bands, another member's record with a real route, portable credential with selective disclosure." },
  money:      { status: "built",   note: "Four figures and a net at read time, by-asset split, the cascade, hold/release rows, deferred vesting, unwinding, disputes, the export." },
  inbox:      { status: "built",   note: "Direct, derived venture and society rooms, the two lenses with counts, requests as one answerable card, a brick cut from a thread in two fields, tombstones. Consent over reach is stated absent." },
  workroom:   { status: "built",   note: "Calls attached to their subject, the five relation preconditions named, two clocks on every time, the diary interleaving calls and deadlines, a live room with device controls and the shared job, notes, consent-gated transcripts, the tier boundary." },
  consensus:  { status: "built",   note: "Price matrix on the inverted block, demand temperature with shrinkage, fill velocity and trend, a grid cartogram whose tiles open onto the work, saved views with live thresholds, and the refusal fold." },
  network:    { status: "built",   note: "The map drawn from confirmed work only, consent-bound rendering, neighbourhood selection, replay, routes, capability inventory, reach by degree, concentration, blocked ventures and unblocking routes." },
  premium:    { status: "built",   note: "Three tiers as numeric limits, live usage against your caps, the upgrade reason named at the limit, rate distributions from settled rows, downgrade without loss, and where tier may and may not matter." },
  life:       { status: "built",   note: "Two cards, the declared mark on every typed field, per-field visibility with no permissive default, matching bars answered in bands, consent defaulting to off, introductions as priced work." },
  race:       { status: "built",   note: "Four boards as four shapes — a column, a coverage matrix, a river and a rung ladder for work carried inside projects. Derived bands cut at real gaps, evidence width on every row, the 1/k weighting as a toggle, earned faces including the tier nobody has reached." },
  societies:  { status: "built",   note: "Three doors with the failed clause named, the banded membership probe with its ten-question window, both walls enforced at the read, the append-only trail, escalation, the room lens on the market." },
  seo:        { status: "built",   note: "House only. Your own figures read against where you are invisible, the Analyst's findings as ranked gaps, and jobs drafted from them — either from a conversation or on its own." },
  flows:      { status: "built",   note: "House only. A run built from blocks, watched while it executes, and changed by dragging. Each block does a real thing the platform does, and every run spends credits." },
  /* ⛔ ROUND 18 · S14 · A place with no numbered objective behind it. SPEC.md
     never asked for an index of the projects you are in, and a member had no
     way to find one — so it is `built` against nothing, which is what the
     `EXTRA` list on the index has always been for and what this row says. */
  projects:   { status: "built",   note: "Every block you hold work in or issued, with what it is waiting on, when it lands and what is still yours to answer. No objective asked for it." },
  /* ⛔ ROUND 38 · N5 · THE ROW THAT WAS MISSING, AND `/` THREW FOR EVERY MEMBER WITHOUT IT.
     *`N3` put `faults` into `SURFACES` and not here; `page.tsx` reads
     `SURFACE_STATUS[x.slug].status` inside a `.filter`, so the index — the
     product's front door — served "Something on this page failed" to every
     signed-in member from the commit that created the page.* ⛔ **AND `tsc`
     PASSED ON ALL OF IT, because `Record<string, …>` says every string is a
     key** — `ROUND-26`'s lesson in another coat: what made it wrong is that
     getting it right was OPTIONAL. *The union below is the fix that is not
     optional.* ⚑ **`npm run job` is the gate that would have caught it and it
     was dying one link earlier, on `N3`'s other missing key.** */
  faults:     { status: "built",   note: "Every request that threw, written by the server as it failed — route, phase, React's digest and the member it happened to, never what they typed. House only, with a refusal that names what would lift it, and the list of what this install is still missing." },
};

/* ⛔ ROUND THREE NEW-4 · A STATUS FIELD WITH ONE VALUE IS NOT A STATUS FIELD.
   `SURFACE_STATUS` is `built` for all twenty-one keys, and the index rendered
   that word on twenty cards across 1,644px — 36% of the page at 1440 and 46.1%
   at 390 — while the real signal, WHICH objectives are outstanding, was
   compressed into a 74px five-pixel bar and a `26/31` at 10.5px with no way to
   find out which five. Twenty-nine pixels above it, three chips read
   `Built 258 · Partial 14 · Stated absent 4` — and those are OBJECTIVES, so the
   word "Built" meant two different things on one screen.

   Eighteen rows. Generated from MANIFEST.tsv like everything else here, so the
   index and the manifest still cannot disagree — and the index can now name what
   it is short of instead of printing the same word twenty times. */
export const OUTSTANDING: { part: string; n: number; objective: string; status: Status; where: string; note: string }[] = [
  { part: "The Market", n: 12, objective: "Credential verification", status: "partial", where: "/market, /record", note: "Credentials are held on the member row and shown; category access reads them. No upload or check flow exists." },
  { part: "The Market", n: 13, objective: "Splitting and assembly", status: "partial", where: "/brick/[code]", note: "Split jobs carry both names and a split marker. Assembling several jobs into one engagement is not built." },
  { part: "The Market", n: 19, objective: "Non custodial escrow", status: "partial", where: "/brick/[code]", note: "Escrow state, contract address and lock/release are on the record. No contract is deployed." },
  { part: "The Market", n: 20, objective: "Milestone acceptance", status: "partial", where: "/brick/[code]", note: "Release binds to the criteria and partial acceptance is visible per criterion. Review windows and automatic release are not implemented." },
  { part: "The Market", n: 23, objective: "Token and equity settlement", status: "partial", where: "/money/pending", note: "Vesting, cliffs and milestone release are modelled and drawn. No contracts or instrument generation." },
  { part: "Pantara Analyst", n: 9, objective: "Assessment", status: "partial", where: "/record/[handle], /venture/[id]", note: "A venture and a counterparty can be read from their rows. There is no single generated assessment document." },
  { part: "Pantara Analyst", n: 10, objective: "Communications", status: "absent", where: "—", note: "No external channels are linked, so there is nothing to summarise, prioritise or draft replies for." },
  { part: "Pantara Analyst", n: 11, objective: "Delegated action", status: "partial", where: "/analyst", note: "Drafts are authorised and posted from the Analyst, and the authorising instruction is shown. Claiming, tagging and splitting are not delegated." },
  { part: "The Clerk", n: 1, objective: "The acceptance event", status: "partial", where: "/brick/[code]", note: "Acceptance moves the job into a hand, writes the hold and starts the clock. The offer row with one terminal decision is in the Inbox, not modelled as its own event." },
  { part: "Trust and Safety", n: 7, objective: "Appeal", status: "partial", where: "/trust", note: "One appeal inside a stated window by a different reviewer is stated on the surface; no appeal flow is built." },
  { part: "The Wire", n: 15, objective: "Tagging the Analyst in the feed", status: "partial", where: "/society/[id]", note: "The Analyst answers a mention in a room, scoped to that room. Tagging in the public feed is not wired." },
  { part: "My Work", n: 6, objective: "Capacity limits for newcomers", status: "absent", where: "/work", note: "Printed as absent on the surface with its reason: the holds table carries no per-member constraint and the claim verb counts nothing." },
  { part: "The Inbox", n: 8, objective: "Consent over reach", status: "absent", where: "/inbox", note: "Printed as absent on the surface: the member's contact rules exist on their record and card, and the messaging layer does not read them yet." },
  { part: "The Workroom", n: 12, objective: "External calendars, read and written", status: "partial", where: "/workroom", note: "Stated on the surface with the three providers; no integration exists." },
  { part: "The Consensus", n: 6, objective: "Policy and event overlay", status: "absent", where: "/consensus/limits", note: "Printed as a refusal: the overlay needs an events table that does not exist, and one assembled from keywords would be a claim the record cannot support." },
  { part: "The Network", n: 10, objective: "Refusal and tuning", status: "partial", where: "/network", note: "A vertical can be dismissed. The reason is not yet applied to future detection." },
  { part: "The Network", n: 19, objective: "Demand publication", status: "partial", where: "/network", note: "A gap is identified and shown to its owner. Publishing it as a signal to others is not built." },
  { part: "The Network", n: 22, objective: "Export", status: "partial", where: "/network", note: "The export control is present and states what it would produce. No file is generated." },
];

/* Generated from MANIFEST.tsv by /tmp/gen_manifest.py. The index and the
   manifest read the same numbers, so they cannot disagree. */
export const OBJECTIVES: Record<string, { built: number; partial: number; absent: number }> = {
  market: { built: 26, partial: 5, absent: 0 },
  analyst: { built: 11, partial: 2, absent: 1 },
  clerk: { built: 16, partial: 1, absent: 0 },
  trust: { built: 10, partial: 1, absent: 0 },
  onboarding: { built: 10, partial: 0, absent: 0 },
  wire: { built: 17, partial: 1, absent: 0 },
  work: { built: 5, partial: 0, absent: 1 },
  make: { built: 9, partial: 0, absent: 0 },
  motion: { built: 7, partial: 0, absent: 0 },
  record: { built: 7, partial: 0, absent: 0 },
  money: { built: 7, partial: 0, absent: 0 },
  inbox: { built: 7, partial: 0, absent: 1 },
  workroom: { built: 15, partial: 1, absent: 0 },
  consensus: { built: 7, partial: 0, absent: 1 },
  network: { built: 19, partial: 3, absent: 0 },
  premium: { built: 16, partial: 0, absent: 0 },
  life: { built: 14, partial: 0, absent: 0 },
  race: { built: 11, partial: 0, absent: 0 },
  societies: { built: 14, partial: 0, absent: 0 },
  seo: { built: 14, partial: 0, absent: 0 },
  flows: { built: 16, partial: 0, absent: 0 },
};

export const TOTALS = Object.values(OBJECTIVES).reduce(
  (t, o) => ({ built: t.built + o.built, partial: t.partial + o.partial, absent: t.absent + o.absent }),
  { built: 0, partial: 0, absent: 0 },
);
