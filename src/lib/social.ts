import { BRICKS, MEMBERS, MEMBER_BY_HANDLE, MEMBERSHIPS, ME } from "./seed";
import { edges, other, neighbours } from "./network";
import { standingOf } from "./standing";
import { NOW, DAY } from "./taxonomy";
import { mulberry, hash } from "./rng";
import type { DomainId } from "./types";

/* ── FOLLOWING ─────────────────────────────────────────────────────────────
   Derived, not stored, so it is the same on every render and can never drift
   from the record it is built on.

   Two sources, and both are honest. You follow the people you have finished
   confirmed work with — that is the record itself. On top of that sits a seeded
   social layer weighted by standing and by how much somebody has finished,
   which is how attention actually distributes on a platform where the work is
   public. Nobody follows themselves and nobody follows a removed account. */

let FOLLOWS: Map<string, Set<string>> | null = null;   /* follower -> followees */

function build() {
  if (FOLLOWS) return FOLLOWS;
  const live = MEMBERS.filter((m) => !m.removed);
  const rank = new Map(live.map((m) => {
    const st = standingOf(m.handle);
    const done = BRICKS.filter((b) => b.holder === m.handle && ["verified", "settled"].includes(b.state)).length;
    return [m.handle, (st?.score ?? 0) / 100 * 0.6 + Math.min(1, done / 24) * 0.4];
  }));

  const out = new Map<string, Set<string>>(live.map((m) => [m.handle, new Set<string>()]));

  /* 1. the record: you follow whoever you have confirmed work with */
  for (const e of edges()) {
    if (!out.has(e.a) || !out.has(e.b)) continue;
    out.get(e.a)!.add(e.b);
    out.get(e.b)!.add(e.a);
  }

  /* 2. the social layer: attention pools on standing and on finished work */
  for (const m of live) {
    const rr = mulberry(hash(`follow${m.handle}`));
    const pool = live.filter((x) => x.handle !== m.handle);
    for (const x of pool) {
      const p = 0.04 + (rank.get(x.handle) ?? 0) * 0.42;
      if (rr() < p) out.get(m.handle)!.add(x.handle);
    }
  }
  for (const [h, set] of out) set.delete(h);
  FOLLOWS = out;
  return out;
}

export function followingOf(handle: string): string[] {
  return [...(build().get(handle) ?? [])];
}

export function followersOf(handle: string): string[] {
  const f = build();
  const out: string[] = [];
  for (const [who, set] of f) if (set.has(handle)) out.push(who);
  /* strongest first — a follower row should open with the names that mean most */
  return out.sort((a, z) => (standingOf(z)?.score ?? 0) - (standingOf(a)?.score ?? 0));
}

export function isFollowing(a: string, b: string): boolean {
  return build().get(a)?.has(b) ?? false;
}

/* ── KEY INFO ──────────────────────────────────────────────────────────────
   The figures a person actually looks for on a profile, each one countable from
   the record. Where the record cannot support one it says so rather than
   quietly leaving a gap. */
export type KeyFigure = { value: string; label: string; href?: string; absent?: boolean };

export function keyInfoFor(handle: string): KeyFigure[] {
  const m = MEMBER_BY_HANDLE[handle];
  if (!m) return [];
  const confirmed = BRICKS.filter((b) => b.holder === handle && ["verified", "settled"].includes(b.state)).length;
  const gave = BRICKS.filter((b) => b.issuer === handle && !!b.approvals.issuer && !!b.approvals.holder).length;
  const issued = BRICKS.filter((b) => b.issuer === handle).length;
  const rooms = MEMBERSHIPS.filter((x) => x.handle === handle).length;
  /* §AA4 · this counted EDGES and was labelled "people worked with", so a
     profile read 36 beside a derived 12 on the same page. */
  const worked = new Set(neighbours(handle).map((e) => other(e, handle))).size;
  const fields = new Set(BRICKS.filter((b) => b.holder === handle && ["verified", "settled"].includes(b.state)).map((b) => b.domain)).size;
  const months = Math.max(1, Math.round((NOW - m.joinedAt) / (30 * DAY)));

  return [
    /* ⛔ ROUND 10 · §AO1 · "62 followers" IS PRINTED IN THE HERO, on the Follow
       control itself, which is the only place it can be acted on. Printing it
       again as the first of nine figures put the least consequential number on
       the profile in the position the eye reads first — and his complaint about
       this page is precisely that it is "a lot of small text… all over the
       place". Following keeps its place because nothing else states it. */
    { value: n(followingOf(handle).length), label: "following", href: `/record/${handle}/following` },
    { value: n(confirmed), label: "work confirmed" },
    /* ⛔ ROUND THREE §7 · THIS AND THE STANDING BAND SAID THE OPPOSITE THING IN
       THE SAME WORDS, 378 VERTICAL PIXELS APART. `standing.ts` sets
       `bandReason = "No accepted deliveries yet"` when `delivered === 0`, and
       this line said "27 · jobs accepted" on the same screen — same participle,
       opposite direction. `gave` is work this member ACCEPTED FROM OTHER PEOPLE
       as the issuer; the band is about work OTHER PEOPLE accepted from them. Two
       real facts, and the label was carrying the wrong one of them. */
    { value: n(gave), label: "they accepted from others" },
    { value: n(issued), label: "jobs issued" },
    { value: n(worked), label: "people worked with" },
    { value: n(rooms), label: rooms === 1 ? "room" : "rooms" },
    { value: n(fields), label: fields === 1 ? "field" : "fields" },
    { value: months >= 24 ? `${Math.floor(months / 12)}y` : `${months}mo`, label: "on Pantara" },
    /* ⛔ ROUND 13 · F3 · `standing` CAME OUT OF THIS ROW. It was the tenth
       figure in a strip of ten, printing "92 · standing" about 350px under a
       120px dial reading 92 with its credible interval and its whole history
       scrubbable underneath. A figure repeated at a tenth of the size adds
       nothing but a cell, and the strip is now nine things you cannot read
       anywhere else on the tab. `standingOf` is still read above for the band. */
  ];
}

/* ⚑ ROUND ELEVEN · N5 · THIS ONE IS NOT A MONEY FORMATTER AND IT STAYS.
   N5 folded four money formatters into `money()`; this formats a COUNT — a
   follower total — and its thresholds are deliberately different: it only
   abbreviates past ten thousand, because "1.2k followers" reads as evasive
   where "1,200" is a fact. A shared function would have to be told which of
   the two it was being, which is two functions wearing one name. */
function n(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}m`;
  if (v >= 10_000) return `${Math.round(v / 1000)}k`;
  if (v >= 1_000) return `${(v / 1000).toFixed(1)}k`;
  return String(v);
}

/** Who to follow: strong records you are not already following. */
export function suggestions(handle: string, k = 6): string[] {
  const mine = build().get(handle) ?? new Set();
  return MEMBERS.filter((m) => !m.removed && m.handle !== handle && !mine.has(m.handle))
    .map((m) => ({ h: m.handle, s: standingOf(m.handle)?.score ?? 0, f: followersOf(m.handle).length }))
    .sort((a, z) => z.s - a.s || z.f - a.f)
    .slice(0, k).map((x) => x.h);
}

/** A society's key figures.
    ⛔ ROUND NINE · THIS TOOK NO VIEWER AND COUNTED EVERYTHING.

    `/society/marlstone-reg` printed the chips "Roster hidden · Content: admins
    · Not in the directory", then a hero figure reading "— roster withheld",
    then SIXTY PIXELS BELOW IT this line: 7 members · 23 jobs scoped to it · 20
    confirmed inside · £974k settled inside · 11 fields · 4mo open. Three
    hundred pixels below that, a refusal panel: "Roster withheld — this room
    hides its membership. From outside there is no count at all."

    Every number the walls existed to withhold was on the screen, above the
    sentence saying it was not. Same on `/society/quiet-capital` (15 members,
    £751k) and `/society/ew-counsel` (26 members, £1.1m behind a members-only
    wall). The read did not return nothing; it returned everything, and the
    interface then claimed it had returned nothing.

    Both walls are conditions on the READ now, and they are applied here, where
    the counting happens, so no caller can forget them. A withheld figure is
    absent from the line — not zero, and not a dash where a number used to be.
    What a room is willing to say about itself from outside is: how long it has
    been open, and whether it is public at all. */
export function keyInfoSociety(id: string, see: { content: boolean }): KeyFigure[] {
  const members = MEMBERSHIPS.filter((m) => m.society === id);
  const scoped = BRICKS.filter((b) => b.society === id);
  const done = scoped.filter((b) => ["verified", "settled"].includes(b.state));
  const money = done.reduce((t, b) => t + b.consideration.reduce((s, p) => s + p.gbp, 0), 0);
  const since = members.length ? Math.min(...members.map((m) => m.since)) : NOW;
  const months = Math.max(1, Math.round((NOW - since) / (30 * DAY)));
  const fields = new Set(scoped.map((b) => b.domain)).size;
  const out: KeyFigure[] = [];
  /* ⛔ ROUND 13 · F3 · THREE OF THIS STRIP'S SIX FIGURES WERE ALREADY IN THE
     BAND ABOVE IT, AT 32px. `/society/assurance` printed "26 members · 11 jobs
     in this room · 6 confirmed here" in the hero and then "26 members · 11 jobs
     scoped to it · 6 confirmed inside" in the strip 80px underneath — the same
     three numbers, relabelled, twice, on the first screen. The strip keeps what
     the band cannot fit. */
  if (see.content) {
    out.push({ value: money >= 1000 ? `£${n(money)}` : `£${money}`, label: "settled inside" });
    out.push({ value: n(fields), label: fields === 1 ? "field" : "fields" });
  }
  out.push({ value: months >= 24 ? `${Math.floor(months / 12)}y` : `${months}mo`, label: "open" });
  return out;
}

/** A venture's key figures. */
export function keyInfoVenture(id: string): KeyFigure[] {
  const jobs = BRICKS.filter((b) => b.venture === id);
  const done = jobs.filter((b) => ["verified", "settled"].includes(b.state));
  const people = new Set(jobs.flatMap((b) => [b.issuer, b.holder].filter(Boolean) as string[]));
  const settled = jobs.filter((b) => b.state === "settled").reduce((t, b) => t + b.consideration.reduce((s, p) => s + p.gbp, 0), 0);
  const open = jobs.filter((b) => b.state === "open").length;
  /* ⛔ ROUND THREE R3-13 · THE HERO EIGHTEEN PIXELS ABOVE THIS LINE ALREADY
     PRINTS "32 of 44 confirmed" AND "£2.4m committed". Repeating both here made
     the KeyLine read as a second, disagreeing account of the same venture
     rather than as the detail under it. It carries what the hero does not: how
     many are still open, everybody who has ever issued or held — against the
     hero's how-many-are-holding-now — and how much has actually settled against
     how much is merely committed. */
  /* ⛔ ROUND 14 · S3 · AND THEN A THIRD ACCOUNT ARRIVED. `BRIEF-9V` put a
     segmented state bar in the hero, whose legend prints "Open 3 · Held 3 ·
     Both ticked 10 · Settled 22 · Expired 1 · Returned 5" — so "still open"
     became the same figure with the same name, forty pixels apart. It is the
     bar's now. What this line still has that nothing else does is how many are
     mid-flight, everybody who has EVER held, and money settled against money
     merely committed. */
  return [
    { value: n(jobs.length - done.length - open), label: "in progress" },
    { value: n(people.size), label: "have issued or held in it" },
    /* ⛔ ROUND 13 · THE SAME FIGURE, ROUNDED TWO WAYS, 150px APART. The hero
       prints the committed total through the product's compact formatter —
       "£2.45m" — and this label printed it through `n()` as "£2.4m". Round
       three took the committed figure OUT of this strip's value and left it in
       this strip's LABEL, which is the same repetition wearing a smaller type
       size, and the two renderings do not agree. One statement of a figure, in
       the hero, where it is 32px. */
    { value: `£${n(settled)}`, label: "settled so far" },
  ];
}
