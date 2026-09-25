/* ─── ROUND 22 · E2 · WHAT THE DOOR ASKS, AND WHICH FIELD IT IS ─────────────

   ⛔ **THE FUNNEL HELD ITS OWN COPY OF A LIST THE RECORD ALREADY DEFINES.**
   `Onboard.tsx:308` wrote `["None declared", "Under £50k", "£50k – £250k", …]`
   as a literal, and `types.ts:6` has carried `CAPITAL_BAND_LABEL` — the same
   six strings against the six band ids — since round one. *Two copies of one
   list is how an answer stops matching the field it feeds, silently, on the
   day somebody edits one of them.*

   ⚑ **THE ANSWERS ARE STORED AS WHAT THE MEMBER SAW, AND TRANSLATED HERE.**
   A label is what a person chose; a band id is what the record stores. **One
   file holds both ends**, so the door, the writer and `E4`'s editor cannot
   disagree about which is which — the same shape as `lib/handles.ts` and
   `lib/mentions.ts`.

   ⛔ **AND THE SIX CONSENT FIELDS NOBODY IS ASKED GET THE ONLY SAFE ANSWER:
   NO.** *`Consent` has nine fields, three are asked, and all nine are read.*
   **In this record silence is refusal**, so an unasked permission is refused
   rather than assumed — and `E3` is the row that decides whether to ask.   */
import { CAPITAL_BAND_LABEL, type CapitalBand, type Consent } from "./types";

/* the six bands, as the member sees them — derived from the record's own map */
export const CAPITAL_OPTIONS = (Object.keys(CAPITAL_BAND_LABEL) as CapitalBand[])
  .map((id) => CAPITAL_BAND_LABEL[id]);

export function toCapital(label: string | null | undefined): CapitalBand | null {
  const hit = (Object.entries(CAPITAL_BAND_LABEL) as [CapitalBand, string][])
    .find(([, l]) => l === label);
  return hit ? hit[0] : null;
}

/* ⚑ THE VISIBILITY LADDER, ONE RUNG PER OPTION, AND THE LAST RUNG DIFFERS
   BETWEEN SEEING AND REACHING — "Only me" is a record nobody reads; "Nobody" is
   a member nobody may write to. The funnel already made that distinction and
   nothing downstream knew it. */
export const SEEN_BY = ["Anyone", "People we both know", "One room", "Only me"] as const;
export const REACHED_BY = ["Anyone", "People we both know", "One room", "Nobody"] as const;

const VISIBILITY: Record<string, Consent["recordVisibility"]> = {
  "Anyone": "open", "People we both know": "mutuals", "One room": "society", "Only me": "private",
};
const CONTACT: Record<string, Consent["contactable"]> = {
  "Anyone": "anyone", "People we both know": "mutuals", "One room": "society", "Nobody": "nobody",
};

/** ⛔ THE FOUR ASKED, AND THE FIVE THAT ARE NOT. An unasked permission is
 *  REFUSED, never assumed — `E3` decides whether to ask.
 *
 *  ── ⛔ ROUND 37 · N3 · `shownInNetwork` BECAME THE FOURTH, AND IT HAD TO ────
 *
 *  > # ⛔ **IT WAS HARDCODED `false` HERE AND WRITTEN NOWHERE IN THE PRODUCT.**
 *  > *`asked.ts` already registered it as a question nobody has been asked —
 *  > "Whether you appear in the network graph", `when: "default"` — and three
 *  > files read it to decide whether a member is drawn.*
 *
 *  ⛔ **SO "ON THEIR OWN CONSENT TERMS" HAD NO TERMS TO EXPRESS.** *A member
 *  could never be counted in any population, because they could never say yes;
 *  and worse, this function DISCARDED whatever was stored, so a yes set any
 *  other way was reset by the member's next save of an unrelated field.*
 *  ⚑ **The default is untouched: absent still means no.** *Silence is refusal
 *  and stays refusal — what changed is that a member can now break the
 *  silence.* */
export function toConsent(a: { record?: string | null; card?: string | null; contact?: string | null; shown?: boolean | null }): Consent {
  return {
    recordVisibility: VISIBILITY[a.record ?? ""] ?? "private",
    cardVisibility: VISIBILITY[a.card ?? ""] ?? "private",
    contactable: CONTACT[a.contact ?? ""] ?? "nobody",
    mayIntroduce: "nobody",
    introductionPrice: { kind: "none", value: 0 },
    mayTagIntoWork: false,
    mayNameOnVenture: false,
    mayListAsReference: false,
    shownInNetwork: a.shown === true,
  };
}

/** the other direction, for `E4`'s editor: what the member sees for what is stored. */
export function fromConsent(c: Consent): { record: string; card: string; contact: string; shown: boolean } {
  const back = (v: string, table: Record<string, string>) =>
    Object.entries(table).find(([, id]) => id === v)?.[0] ?? "";
  return {
    record: back(c.recordVisibility, VISIBILITY),
    card: back(c.cardVisibility, VISIBILITY),
    contact: back(c.contactable, CONTACT),
    /* ⛔ ROUND 37 · N3 · AND WHAT IS STORED COMES BACK, or the editor shows a
       member a control that does not reflect their own answer — and every save
       of any other field would silently reset it. */
    shown: c.shownInNetwork === true,
  };
}
