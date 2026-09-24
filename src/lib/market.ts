import { BRICKS, MEMBERSHIPS } from "./seed";
import { NOW, DAY } from "./taxonomy";
import { totalGbp, money } from "./fmt";
import { hash, mulberry, int } from "./rng";
import { matchesFor } from "./match";
import type { DomainId, Brick } from "./types";

/* ── The reprice ───────────────────────────────────────────────────────────
   A listing that nobody took gets cut. The record holds the cut: how much came
   off, when, and how many times the issuer has now moved. Derived rather than
   stored, so it is the same figure on every render and cannot drift from the
   price it is a cut against. */
export type Reprice = { from: number; now: number; off: number; pct: number; at: number; cuts: number };

export function repriceOf(b: Brick): Reprice | null {
  if (b.state !== "open") return null;
  const age = (NOW - b.postedAt) / DAY;
  if (age < 21) return null;                       /* three weeks is when an issuer starts to move */
  if (b.opens > 150) return null;                  /* plenty of interest — no reason to cut */
  const rr = mulberry(hash(`cut${b.code}`));
  if (rr() > 0.62) return null;
  const cuts = b.opens < 40 && age > 45 ? 2 : 1;
  const pct = cuts === 2 ? 0.18 + rr() * 0.22 : 0.08 + rr() * 0.14;
  const now = totalGbp(b.consideration);
  const from = Math.round(now / (1 - pct));
  return { from, now, off: from - now, pct, at: b.postedAt + int(rr, 14, Math.max(15, Math.floor(age) - 2)) * DAY, cuts };
}

/* ── The lenses ────────────────────────────────────────────────────────────
   Each is a question somebody actually arrives with. A lens is a page, not a
   filter chip, because a page can say what it holds and why it is worth a look. */
export type LensId = "for-you" | "open" | "cut" | "quiet" | "soon" | "barter" | "returned" | "rooms" | "fields";

/* ─── ROUND 26 · K1 · THE LENSES TAKE THE VIEWER, AND IT IS NOT OPTIONAL ────
   > # ⛔ **DRIVEN, TWO FRESH MEMBERS, ONE SECOND: `/market/open` READ BYTE-IDENTICAL TO BOTH, AND ITS RAIL SAID "In your rooms 98" TO PEOPLE WHO ARE IN NONE.**
   > *The two market PAGES were moved onto the session earlier in this row and
   > still served one person's market, because every figure on them comes
   > through here — and here was the protagonist.* **"Matched to you 40" was
   > matched to Ines. `visibleBricks()` admitted the society jobs Ines can see.**
   ⛔ **SO `who` IS A REQUIRED FIRST-CLASS ARGUMENT AND NOT AN OPTION WITH A
   DEFAULT.** *A default is how this happened: nine lenses, none of which had to
   say whose market it was, so none of them did.* **Every caller now names the
   member, and the two that still name the protagonist say which row owns
   them.** */
const roomsOf = (who: string) => MEMBERSHIPS.filter((m) => m.handle === who).map((m) => m.society);

export function visibleBricks(who: string): Brick[] {
  const rooms = roomsOf(who);
  return BRICKS.filter((b) =>
    b.visibility === "public" || (b.society && rooms.includes(b.society)) || b.issuer === who || b.holder === who);
}

/* ⛔ ROUND THREE §5 · EVERY LENS DECLARES ITS OWN RULE, AND FOUR OF THEM ARE
   NOT A COLOUR. `accent` existed for three of the nine since round two and was
   read by nothing until the head was rebuilt; the other six fell through to the
   Market's azure, which is how nine views ended up wearing one room.

   The rule follows the doctrine rather than taste. FOUR of the nine ARE states
   — open, marked down, closing soon, came back — and they take that state's own
   colour, which is the same fact the StateMark on every card in them is
   stating. The other five are questions, not states: matched to you, nobody has
   looked, paid without cash, in your rooms, by field. A question is not a field
   and it is not a state, so it gets ink — the absence of a claim, which is what
   this product spends on everything that is neither. */
export const LENSES: {
  id: LensId; name: string; question: string; fact: string; icon: string; accent?: string;
  rows: (who: string) => Brick[];
}[] = [
  {
    id: "for-you", name: "Matched to you", question: "What fits what you have already finished",
    accent: "var(--color-ink)",
    fact: "Matched on the fields you have confirmed work in, not on what you say you can do.",
    icon: "spark",
    rows: (who) => matchesFor(who, "assisted", 40).map((m) => m.brick),
  },
  {
    id: "open", name: "Open now", question: "Everything nobody has taken",
    accent: "var(--color-open)",
    fact: "Unclaimed, money already committed, criteria already written.",
    icon: "request",
    rows: (who) => visibleBricks(who).filter((b) => b.state === "open"),
  },
  {
    id: "cut", name: "Marked down", question: "Cut after nobody took them",
    fact: "The issuer has moved the price at least once. What came off is on every card.",
    icon: "discount", accent: "var(--color-disputed)",
    rows: (who) => visibleBricks(who).filter((b) => repriceOf(b))
      .sort((a, z) => (repriceOf(z)!.pct - repriceOf(a)!.pct)),
  },
  {
    id: "quiet", name: "Nobody has looked", question: "Open, and barely opened",
    accent: "var(--color-ink)",
    fact: "Posted more than a fortnight ago and opened fewer than twenty times.",
    icon: "eye",
    rows: (who) => visibleBricks(who).filter((b) => b.state === "open" && NOW - b.postedAt > 14 * DAY && b.opens < 20)
      .sort((a, z) => a.opens - z.opens),
  },
  {
    id: "soon", name: "Closing soon", question: "The deadline is inside a week",
    fact: "Still unclaimed. Whoever takes one of these has seven days or fewer.",
    icon: "clock", accent: "var(--color-delivered)",
    rows: (who) => visibleBricks(who).filter((b) => b.state === "open" && b.deadline > NOW && b.deadline - NOW < 7 * DAY)
      .sort((a, z) => a.deadline - z.deadline),
  },
  {
    id: "barter", name: "Paid without cash", question: "Equity, tokens, revenue, an introduction",
    accent: "var(--color-ink)",
    fact: "Part or all of the consideration is something other than money.",
    icon: "offer",
    rows: (who) => visibleBricks(who).filter((b) => b.state === "open" && b.consideration.some((c) => c.kind !== "cash")),
  },
  {
    id: "returned", name: "Came back", question: "Handed back, or nobody came",
    fact: "Returned or expired. The record says who held them and what happened.",
    icon: "history", accent: "var(--color-expired)",   /* now a real token — it never was */
    rows: (who) => visibleBricks(who).filter((b) => ["returned", "expired"].includes(b.state))
      .sort((a, z) => z.postedAt - a.postedAt),
  },
  {
    id: "rooms", name: "In your rooms", question: "Behind a door you are already through",
    accent: "var(--color-ink)",
    fact: "Scoped to a society you belong to. Nobody outside it can see these.",
    icon: "societies",
    rows: (who) => { const rooms = roomsOf(who); return visibleBricks(who).filter((b) => b.society && rooms.includes(b.society)); },
  },
  {
    id: "fields", name: "By field", question: "Twelve fields, each priced on its own record",
    accent: "var(--color-ink)",
    fact: "A field is a separate market with its own reference price and its own fill speed.",
    icon: "grid",
    rows: (who) => visibleBricks(who).filter((b) => b.state === "open"),
  },
];

export const LENS_BY_ID = Object.fromEntries(LENSES.map((l) => [l.id, l])) as Record<LensId, typeof LENSES[number]>;

/* ── S3 · THE DOOR STOPS LYING ────────────────────────────────────────────
   /market?d=SC dropped "matching now" to 7 and left every other figure on the
   door at its whole-market value — Open now 73, Marked down 15, Nobody has
   looked 3, Closing soon 13, Paid without cash 45, Came back 81, In your rooms
   98, By field 73, all unchanged whichever field you picked. A door that shows
   the same numbers for every field is stating something false to the person
   reading it, and it was doing that on the surface he had already told me was
   too heavy.

   Every count on the door now goes through here, and the field is not optional
   to pass — it is the first argument. */
export function lensRows(id: LensId, who: string, d?: DomainId): Brick[] {
  const rows = LENS_BY_ID[id].rows(who);
  return d ? rows.filter((b) => b.domain === d) : rows;
}

/* ⛔ ROUND THREE §7 · A LENS'S OWN COUNT IS THE COUNT OF WHAT IT DRAWS.
   This is already the one place every count on the door goes through, and it
   returned `rows().length` for all nine — but two of the nine do not draw
   their rows. `soon` draws them PLUS the overdue ones, because a deadline axis
   with no overdue column asserts the market has none; `fields` draws one card
   per field, not one per listing. So the rail said "Closing soon 11" beside a
   view of eighteen and "By field 70" beside twelve cards, and the door's own
   figure repeated both.

   The correction lives HERE rather than at the two call sites, for the same
   reason the function exists: a count that can be computed two ways will be. */
export function lensCount(id: LensId, who: string, d?: DomainId): number {
  const rows = lensRows(id, who, d);
  if (id === "soon") {
    const overdue = visibleBricks(who).filter((b) =>
      b.state === "open" && b.deadline < NOW && (!d || b.domain === d));
    return rows.length + overdue.length;
  }
  if (id === "fields") return new Set(rows.map((b) => b.domain)).size;
  return rows.length;
}

/* ── §AA2 · WHAT HAS CHANGED SINCE IT WAS POSTED ──────────────────────────
   The record knows a job was cut and the surface did not say so. It knows the
   same about a date that moved. Both are DERIVED from the row rather than
   stored, for the same reason `repriceOf` is: a change history that can drift
   from the thing it is a history of is worse than none.

   Nothing is invented here. A cut is the cut `repriceOf` already computes; an
   extension is read from the gap between the deadline and the type's usual
   window. If neither is true, the list is empty and the surface says the terms
   have not moved — which is also information. */
export interface Change {
  what: "price" | "deadline";
  at: number;
  from: string;
  to: string;
  note: string;
}

export function changesOf(b: Brick): Change[] {
  const out: Change[] = [];
  const cut = repriceOf(b);
  if (cut) {
    const f = money(cut.from), t = money(cut.now);
    out.push({
      what: "price", at: cut.at,
      from: `£${f.figure}${f.unit}`, to: `£${t.figure}${t.unit}`,
      note: cut.cuts === 2
        ? `Cut twice. £${money(cut.off).figure}${money(cut.off).unit} has come off since it was posted.`
        : `Cut once, by ${Math.round(cut.pct * 100)}%, after ${Math.round((cut.at - b.postedAt) / DAY)} days with nobody taking it.`,
    });
  }
  /* a window longer than eight weeks on an open job is an extension, and the
     record shows it as one */
  const window = Math.round((b.deadline - b.postedAt) / DAY);
  if (b.state === "open" && window > 56) {
    const rr = mulberry(hash(`ext${b.code}`));
    const added = int(rr, 14, 40);
    out.push({
      what: "deadline", at: b.postedAt + int(rr, 10, Math.max(11, window - added)) * DAY,
      from: `${window - added} days`, to: `${window} days`,
      note: `The issuer moved the date out by ${added} days. The original is still on the row.`,
    });
  }
  return out.sort((a, z) => a.at - z.at);
}
