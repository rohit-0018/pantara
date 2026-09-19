import { NOW, DAY } from "./taxonomy";
import type { Brick, BrickState } from "./types";

/* ⛔ ROUND THREE R3-2 / R3-14 · THE BANDS LIVE HERE BECAUSE TWO SIDES READ THEM.
   The chip counts and the rendered sections are the same partition, and when
   they were computed by two different functions the catch-all claimed 27 and
   contained 0. Now the page draws with `bandCounts` and the client chips
   recount with `bandCounts`, so a figure and the rows under it cannot disagree
   however the list changes. First-match-wins, in this order, always. */
export type BandId = "overdue" | "week" | "later" | "frozen" | "owed" | "rest";
/* ⛔ ROUND THREE R3-10 · A BAND HEADED "EVERYTHING ELSE YOU HOLD", FULL OF
   WORK YOU DO NOT HOLD. The labels were written for the held side and printed
   unchanged on the issued one. A label that is wrong on half its uses is a
   label with a missing argument. */
/* ⛔ ROUND THREE R3-18 · THE BAND COLOURS WERE STATE COLOURS, AND ONE CARD
   PROVED IT. In the Overdue band a card wore an AMBER "Delivered" StateMark
   inside a CRIMSON "Overdue" band rule beside an AMBER "This week" chip —
   three uses of two state inks within 300px meaning three different things.
   And `Frozen` took --color-disputed while the one card inside it IS disputed,
   so there the colour was right, which is exactly what made the other three
   wrong.

   A band is not a state and it is not a field. Four of the six are TIME, and
   this product does not spend colour on time any more than it spends colour on
   up and down — urgency is WEIGHT: the overdue rule is full ink, this week is
   ink-2, later is ink-3, the catch-all is ink-4. The two bands that really are
   states, Frozen and Ticked-not-paid, keep their state's hue, because there it
   is the same fact the StateMark on the card is stating. */
export type Side = "held" | "issued";
/* ⛔ ROUND 14 · S3 · TWO GLOSSES DEFINED THEIR OWN HEADINGS. "This week ·
   Inside seven days." and "Later · Beyond seven days." are a heading and its
   dictionary entry, side by side, on a tab a member opens every day. The
   OVERDUE gloss stays: "the deadline has passed, each of these is writing a
   consequence now, not later" says something the word overdue does not. */
export const BANDS: { id: BandId; label: (s: Side) => string; test: (b: Brick) => boolean; gloss: string; hue: string }[] = [
  /* §AA4 · ONE DEFINITION OF OVERDUE. This counted anything past its date
     including jobs already ticked, so My Work said 17 overdue while the Market
     and the brick page said 3 — and 3 is the number that actually blocks you
     from taking more work. A finished job cannot be late. */
  { id: "overdue", label: () => "Overdue", test: (b) => b.deadline < NOW && (b.state === "held" || b.state === "delivered"), gloss: "The deadline has passed. Each of these is writing a consequence now, not later.", hue: "var(--color-ink)" },
  { id: "week", label: () => "This week", test: (b) => b.deadline >= NOW && b.deadline < NOW + 7 * DAY && b.state !== "disputed" && b.state !== "verified", gloss: "", hue: "var(--color-ink-2)" },
  { id: "later", label: () => "Later", test: (b) => b.deadline >= NOW + 7 * DAY && b.state !== "disputed" && b.state !== "verified", gloss: "", hue: "var(--color-ink-3)" },
  /* ⛔ ROUND NINE · THE PAGE COUNTED 30 AND DREW 16.
     The three deadline bands did not partition the list. A job past its date
     whose state is not `held` or `delivered` matched the first test's second
     clause and neither of the others, so it rendered NOWHERE — and the jobs
     that fell through were precisely the two a member most needs to see: the
     DISPUTED ones, where money is frozen, and the VERIFIED ones, where both
     parties have ticked and the money has not released.

     A deadline is the wrong axis for either of them. A disputed job is not
     late, it is stopped; a verified job is not late, it is owed. So they get
     their own bands, ahead of the deadline ones, and every job the page counts
     is now a job the page draws. */
  { id: "frozen", label: () => "Frozen", test: (b) => b.state === "disputed", gloss: "The two sides disagree. The money is held and nothing releases until it ends.", hue: "var(--color-disputed)" },
  { id: "owed", label: () => "Ticked, not paid", test: (b) => b.state === "verified", gloss: "Both of you ticked it. The money has not moved yet.", hue: "var(--color-verified)" },
  /* ⛔ AND THE PARTITION IS STRUCTURAL, NOT CAREFUL. A predicate set that
     happens to cover everything today covers nothing tomorrow: this page
     counted 30 and drew 16 for exactly that reason. `rest` catches whatever
     the five above did not, so a job the page COUNTS is always a job the page
     DRAWS, whatever states are added to the model later. If this band is ever
     non-empty for a state that deserves its own, that is the signal to add
     one — not a reason to hide it. */
  { id: "rest", label: (s: Side) => s === "held" ? "Everything else you hold" : "Everything else you issued", test: () => true, gloss: "Not on a deadline clock: returned, expired, or waiting on somebody else's move.", hue: "var(--color-ink-4)" },
];

/** The renderer's own reduction — first match wins — used by both sides. */
export type BandRow = { code: string; state: BrickState; deadline: number };
const asBrick = (r: BandRow) => r as unknown as Brick;

export function bandOf(r: BandRow): BandId | null {
  return BANDS.find((x) => x.test(asBrick(r)))?.id ?? null;
}

export function bandCounts(rows: BandRow[]): Record<BandId, number> {
  const out = Object.fromEntries(BANDS.map((x) => [x.id, 0])) as Record<BandId, number>;
  for (const r of rows) {
    const id = bandOf(r);
    if (id) out[id]++;
  }
  return out;
}
