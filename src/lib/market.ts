import { BRICKS, MEMBERSHIPS, ME } from "./seed";
import { NOW, DAY } from "./taxonomy";
import { totalGbp } from "./fmt";
import { hash, mulberry, int } from "./rng";
import { matchesFor } from "./match";
import type { DomainId } from "./types";
import type { Brick } from "./types";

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

const myRooms = () => MEMBERSHIPS.filter((m) => m.handle === ME).map((m) => m.society);

export function visibleBricks(): Brick[] {
  const rooms = myRooms();
  return BRICKS.filter((b) =>
    b.visibility === "public" || (b.society && rooms.includes(b.society)) || b.issuer === ME || b.holder === ME);
}

export const LENSES: {
  id: LensId; name: string; question: string; fact: string; icon: string; accent?: string;
  rows: () => Brick[];
}[] = [
  {
    id: "for-you", name: "Matched to you", question: "What fits what you have already finished",
    fact: "Matched on the fields you have confirmed work in, not on what you say you can do.",
    icon: "spark",
    rows: () => matchesFor(ME, "assisted", 40).map((m) => m.brick),
  },
  {
    id: "open", name: "Open now", question: "Everything nobody has taken",
    fact: "Unclaimed, money already committed, criteria already written.",
    icon: "request",
    rows: () => visibleBricks().filter((b) => b.state === "open"),
  },
  {
    id: "cut", name: "Marked down", question: "Cut after nobody took them",
    fact: "The issuer has moved the price at least once. What came off is on every card.",
    icon: "discount", accent: "var(--color-disputed)",
    rows: () => visibleBricks().filter((b) => repriceOf(b))
      .sort((a, z) => (repriceOf(z)!.pct - repriceOf(a)!.pct)),
  },
  {
    id: "quiet", name: "Nobody has looked", question: "Open, and barely opened",
    fact: "Posted more than a fortnight ago and opened fewer than twenty times.",
    icon: "eye",
    rows: () => visibleBricks().filter((b) => b.state === "open" && NOW - b.postedAt > 14 * DAY && b.opens < 20)
      .sort((a, z) => a.opens - z.opens),
  },
  {
    id: "soon", name: "Closing soon", question: "The deadline is inside a week",
    fact: "Still unclaimed. Whoever takes one of these has seven days or fewer.",
    icon: "clock", accent: "var(--color-delivered)",
    rows: () => visibleBricks().filter((b) => b.state === "open" && b.deadline > NOW && b.deadline - NOW < 7 * DAY)
      .sort((a, z) => a.deadline - z.deadline),
  },
  {
    id: "barter", name: "Paid without cash", question: "Equity, tokens, revenue, an introduction",
    fact: "Part or all of the consideration is something other than money.",
    icon: "offer",
    rows: () => visibleBricks().filter((b) => b.state === "open" && b.consideration.some((c) => c.kind !== "cash")),
  },
  {
    id: "returned", name: "Came back", question: "Somebody took these and they returned",
    fact: "Returned or expired. The record says who held them and what happened.",
    icon: "history", accent: "var(--color-expired)",
    rows: () => visibleBricks().filter((b) => ["returned", "expired"].includes(b.state))
      .sort((a, z) => z.postedAt - a.postedAt),
  },
  {
    id: "rooms", name: "In your rooms", question: "Behind a door you are already through",
    fact: "Scoped to a society you belong to. Nobody outside it can see these.",
    icon: "societies",
    rows: () => { const rooms = myRooms(); return visibleBricks().filter((b) => b.society && rooms.includes(b.society)); },
  },
  {
    id: "fields", name: "By field", question: "Twelve fields, each priced on its own record",
    fact: "A field is a separate market with its own reference price and its own fill speed.",
    icon: "grid",
    rows: () => visibleBricks().filter((b) => b.state === "open"),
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
export function lensRows(id: LensId, d?: DomainId): Brick[] {
  const rows = LENS_BY_ID[id].rows();
  return d ? rows.filter((b) => b.domain === d) : rows;
}

export function lensCount(id: LensId, d?: DomainId): number {
  return lensRows(id, d).length;
}
