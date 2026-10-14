import { money } from "./fmt";
import { BRICKS, ACTIVE, MEMBER_BY_HANDLE } from "./seed";
import { standingOf, settledTo, domainsWorked, earnedFace, type Standing } from "./standing";
import { blockRecordOf } from "./blocks";
import { DOMAINS } from "./taxonomy";
import type { DomainId } from "./types";

/* The Race. Height is measured on bricks in the verified state and nothing else.
   No board reads a login, post, follow, reply, message, like or day present.
   A board ranks only on inputs the ranked member cannot produce alone. */

export interface Entry {
  handle: string;
  name: string;
  standing: Standing;
  height: number;          /* deliveries both parties ticked               */
  weightedHeight: number;  /* the same, with the k-th to one party at 1/k  */
  breadth: number;         /* distinct domains                             */
  domains: DomainId[];
  flow: number;            /* settled cash                                 */
  accepters: number;       /* distinct people who accepted the work        */
  /* §AG4 · a finished PROJECT is a different achievement from a finished job */
  carried: number;         /* projects they closed at least one brick in   */
  landed: number;          /* of those, the ones that finished entirely    */
  face: ReturnType<typeof earnedFace>;
}

let CACHE: Entry[] | null = null;

export function entries(): Entry[] {
  if (CACHE) return CACHE;
  CACHE = ACTIVE.map((m) => {
    const s = standingOf(m.handle);
    const ds = domainsWorked(m.handle) as DomainId[];
    const br = blockRecordOf(m.handle);
    return {
      handle: m.handle, name: m.name, standing: s,
      height: s.delivered,
      weightedHeight: s.weightedDelivered,
      breadth: ds.length, domains: ds,
      flow: settledTo(m.handle).gbp,
      accepters: s.acceptedBy,
      carried: br.carried,
      landed: br.landed,
      face: earnedFace(s.delivered),
    };
  })
    /* No position without a record. A member with zero accepted deliveries has
       no rank and is never shown a near miss. */
    .filter((e) => e.height > 0);
  return CACHE;
}

export const unranked = () => ACTIVE.filter((m) => standingOf(m.handle).delivered === 0);

export type BoardId = "height" | "breadth" | "flow" | "chain";

/* ⛔ ROUND NINE · ONE KEY, READ BY EVERYTHING THAT RANKS OR CUTS.
   `board()` and `bands()` each carried their own copy, and the copies differed.
   `bands` fell through to `e.flow` for the CHAIN board, so the chain field was
   cut at money gaps in an order defined by projects and printed headers like
   "808835 — 2967325" — seven unformatted digits, backwards, above rows reading
   2, 1, 0. It also ignored `weighted` entirely, so on `?w=1` every band header
   printed a number matching no row beneath it: "55 · everyone here has exactly
   this many" above a row showing 47.

   Two functions cannot hold two answers to "what is this board ordered by". */
export function keyOf(id: BoardId, weighted = false) {
  return (e: Entry) =>
    id === "height" ? (weighted ? e.weightedHeight : e.height)
    : id === "breadth" ? e.breadth
    : id === "chain" ? e.landed * 10 + e.carried   /* a project that FINISHED counts an order of magnitude more than one still running */
    : e.flow;
}

/** how a board's own quantity reads to a person */
export function figOf(id: BoardId) {
  return (v: number) => {
    if (id === "flow") { const m = money(Math.round(v)); return `£${m.figure}${m.unit}`; }
    /* the chain key packs two counts — `landed * 10 + carried` — so its
       reading has to unpack both, or two different boards' worth of projects
       collapse into one label. */
    if (id === "chain") {
      const landed = Math.floor(v / 10);
      const carried = Math.round(v - landed * 10);
      return carried ? `${landed} landed, ${carried} running` : `${landed} landed`;
    }
    return String(Math.round(v * 10) / 10);
  };
}

export function board(id: BoardId, weighted = false): Entry[] {
  const es = [...entries()];
  const key = keyOf(id, weighted);
  /* The distinct-accepter column breaks ties: one client accepting eleven
     jobs is one accepter, and a wide record outranks a deep one. */
  return es.sort((a, z) => key(z) - key(a) || z.accepters - a.accepters || a.handle.localeCompare(z.handle));
}

/* Derived bands: below the top of the board the field is cut at the largest real
   gaps in the distribution rather than at fixed positions. */
export function bands(list: Entry[], id: BoardId, weighted = false, topN = 3, cuts = 3) {
  /* ⛔ AND THE LIST MUST BE THE LIST ON THE PAGE. This was called with all 59
     entries while the field rendered 30, so the last header described rows
     nobody could see: "21 — 1" above a last visible row of 15, "1464145 — 0"
     above a last visible £322k. A band is a claim about what is under it. */
  const key = keyOf(id, weighted);
  const fig = figOf(id);
  const tail = list.slice(topN);
  const gaps = tail.slice(0, -1).map((e, i) => ({ i: i + 1, gap: key(e) - key(tail[i + 1]) }));
  const picked = gaps.sort((a, z) => z.gap - a.gap).slice(0, cuts).map((g) => g.i).sort((a, z) => a - z);
  const out: { from: number; to: number; label: string; lo: number; hi: number }[] = [];
  let start = 0;
  for (const p of [...picked, tail.length]) {
    if (p <= start) continue;
    const slice = tail.slice(start, p);
    if (!slice.length) continue;
    out.push({
      from: topN + start, to: topN + p,
      label: slice.length === 1 || key(slice[0]) === key(slice[slice.length - 1])
        ? fig(key(slice[0]))
        : `${fig(key(slice[0]))} — ${fig(key(slice[slice.length - 1]))}`,
      lo: key(slice[slice.length - 1]), hi: key(slice[0]),
    });
    start = p;
  }
  return out;
}

/* ⛔ `ink` fills a face AND writes on a DARK ground; `write` writes on a LIGHT
   one. "Solid fills, deep writes" is a rule about a light ground — I applied
   `write` to the podium, whose ground is ink violet, and took two names from
   4.06:1 to 2.43:1 in the same commit that was fixing them. Measured both ways
   before this line was written down.
   Two of the three tier colours
   measure under AA as type on paper — Verdigris 4.06:1, Gold 3.12 — so the
   member with the most delivered work had their name in the least readable ink
   in the product. See `globals.css` beside the three deep tokens. */
export const FACE_LADDER = [
  { tier: 1, at: 75, ink: "var(--color-iron)", write: "var(--color-iron-deep)", name: "Iron" },
  { tier: 2, at: 125, ink: "var(--color-verdigris)", write: "var(--color-verdigris-deep)", name: "Verdigris" },
  { tier: 3, at: 200, ink: "var(--color-gold)", write: "var(--color-gold-deep)", name: "Gold" },
];

export const DOMAIN_IDS = DOMAINS.map((d) => d.id);
