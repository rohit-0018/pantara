import { money, present } from "./fmt";
import { POSTS, POST_BY_ID, DISPUTES } from "./content";
import { BRICKS, BLOCKS, SOCIETIES, MEMBER_BY_HANDLE, SETTLEMENTS, MEMBERSHIPS, BRICK_BY_CODE } from "./seed";
import { NOW, DAY } from "./taxonomy";
import { neighbours, other } from "./network";
import type { Post } from "./types";

/* Wire objective 4: one feed read three ways. Trending ranks by likes alone and
   never by likes combined with recency, so no rank contains time. */
export type Lens = "following" | "trending" | "global";


/* ─── ROUND 21 · D3 · THE POSTS COME IN, THEY ARE NO LONGER REACHED FOR ──────

   ⛔ **FIVE FUNCTIONS READ THE MODULE-LEVEL `POSTS` ARRAY. Each now TAKES its
   rows, defaulting to that same array** — which is `lib/acts.ts`'s idiom in this
   codebase already (`actsOn(bricks, me)`), and it is what lets `/wire` read the
   database without any of the other 86 importers of the record moving.

   ⚑ **WHY A DEFAULT PARAMETER RATHER THAN A REWRITE.** `arch/BACKEND.md` §③
   Stage 2 counted **61 functions in `src/lib` that are already `= ME` default
   parameters** and observed *"those functions already accept a subject and only
   the default is wrong."* **This is the same move one type over: the function
   already accepts its rows the moment the array becomes an argument, and the
   day the default is deleted is the day the seam closes — which is Stage 3 and
   is not this round.**                                                       */
/* ⛔ ROUND 38 · N1 · WHAT A LENS LETS THROUGH, SEPARATED FROM HOW IT ORDERS IT.
   *The membership lookup, the reply rule and the follow set are the LENS; the
   sort is the FEED. A tab count needs the first and pays for the second.*
   **One definition, read by both** — the alternative was a second predicate in a
   count function, which is how a tab and a feed came to disagree in the first
   place and is exactly what the comment above `const FEED` records. */
/** ⛔ ROUND 38 · N1 · THE TWO SETS A LENS IS SCOPED BY, IN ONE PLACE.
 *  *The rooms a viewer can read into and the people they follow. `lensPass`
 *  needs them, the page needs them to ask the table, and `npm run lens` needs
 *  them to compare the two — three readers and, until this, three copies
 *  waiting to be written.* */
export function lensScope(viewer: string): { rooms: string[]; follows: string[] } {
  return {
    rooms: MEMBERSHIPS.filter((m) => m.handle === viewer).map((m) => m.society),
    follows: [...new Set([...neighbours(viewer).map((e) => other(e, viewer)), "pantara"])],
  };
}

function lensPass(lens: Lens, viewer: string, posts: Post[]): (p: Post) => boolean {
  const { rooms } = lensScope(viewer);
  /* objective 18: a post's audience is set on the post. Same object either way. */
  /* ⛔ ROUND THREE W9 · a reply is not a post in the feed. It was appearing at
     top level, stripped of the thing it was answering — "Fair. I withdraw the
     second half." on its own, between two strangers. Replies read under their
     parent, where they mean something, and nowhere else. */
  const readable = (p: Post) => !p.parent && (p.audience === "everyone" || rooms.includes(p.audience));
  if (lens !== "following") return readable;
  const follows = new Set(lensScope(viewer).follows);
  return (p) => readable(p) && follows.has(p.author);
}

export function lensFeed(lens: Lens, viewer: string, posts: Post[] = POSTS): Post[] {
  const pass = lensPass(lens, viewer, posts);
  const out = posts.filter(pass);
  if (lens === "trending") return out.sort((a, z) => z.likes.length - a.likes.length);
  return out.sort((a, z) => z.at - a.at);
}

/** ⛔ ROUND 38 · N1 · HOW MANY A LENS HOLDS, WITHOUT ORDERING THEM.
 *
 *  > # ⛔ **THE THREE TAB COUNTS EACH RAN `applyHouseRules(lensFeed(…))` OVER THE WHOLE ARCHIVE — A FOLD AND A SORT — TO PRODUCE A NUMBER NEITHER OF THEM CHANGES.**
 *  > *Driven: `applyHouseRules` PRESERVES LENGTH on distinct bodies, on twins,
 *  > and on the real record — 500 → 500, 500 → 500, 116 → 116. Its own header
 *  > has said so since round three: **"Deferred, never dropped — the post
 *  > exists, it just does not sit next to its own twin."*** *It reorders.*
 *
 *  ⛒ **AND THE COUNT IS STILL THE WHOLE SET, WHICH IS THE TRAP.** *The tabs may
 *  not become the rendered 42 — that is the disagreement the `FEED` comment
 *  records. This counts exactly what the lens holds; what it stops paying for is
 *  a sort and a fold whose result it threw away.*
 *  ⚑ **`npm run grow` asserts the length property**, so the day the house rules
 *  start dropping a post, the tabs do not silently over-report. */
export function lensCount(lens: Lens, viewer: string, posts: Post[] = POSTS): number {
  const pass = lensPass(lens, viewer, posts);
  let n = 0;
  for (const p of posts) if (pass(p)) n++;
  return n;
}

/* Wire objective 7: a member speaks first, always. The institution may never
   open the feed, sit adjacent to another house post, or take more than a third
   of what a visitor sees above the fold. The thresholds are measured above the
   fold, which is the first FOLD posts. */
export const FOLD = 6;

/* ⛔ ROUND THREE W2/P6 · THE FEED'S OWN GUARD AGAINST ITSELF.
   The seed is fixed upstream — every body pool is dealt rather than picked, and
   offers are written from the author's wall — but a feed that WILL print the
   same sentence twice is broken regardless of who wrote the rows, and the
   sentence was printed five times before anybody looked. So the rule lives here
   too, where the order is decided: a body already on this screen is deferred
   past the rest, exactly as a second house post in a row is deferred, and only
   printed again if the queue runs out of anything else. Deferred, never
   dropped — the post exists, it just does not sit next to its own twin. */
export function applyHouseRules(posts: Post[]): Post[] {
  const out: Post[] = [];
  /* ─── ⛔ ROUND 38 · N1 · A HEAD POINTER, NOT `shift()` ────────────────────

     > # ⛔ **DRIVEN: THIS FUNCTION GREW 261.7× WHEN THE ARCHIVE GREW 8× — 3.6ms over 20,000 posts, 953.6ms over 160,000 — AND IT RUNS ON EVERY PAGE VIEW.**
     > *`Array.shift()` is O(n): it moves every remaining element down one slot.
     > Doing it once per post over the whole set is quadratic before any of the
     > house rules are considered.*

     ⛔ **EVERY RULE BELOW IS UNCHANGED, TO THE CHARACTER.** *The dedupe is still
     on `next.body` — the whole post text, which is what stops the Wire gaining
     twins. `pushedBack < remaining` is still the termination proof, with
     `remaining` being what `queue.length` meant: how many are still waiting.*
     ⚑ *What changed is that reading the next post is now a pointer move rather
     than a copy of the rest of the array.* */
  const queue = [...posts];
  let head = 0;
  const seen = new Set<string>();
  let houseAboveFold = 0;
  let pushedBack = 0;
  while (head < queue.length) {
    const next = queue[head++]!;
    const isHouse = !!next.house;
    const aboveFold = out.length < FOLD;
    const prevHouse = !!out[out.length - 1]?.house;
    const overCeiling = aboveFold && houseAboveFold + 1 > Math.floor(FOLD / 3);
    if (isHouse && (out.length === 0 || prevHouse || overCeiling)) {
      /* defer it rather than drop it — the post still exists, it just does not lead */
      /* the first non-house post still WAITING — the search starts at the head
         rather than at zero, because everything before it has already printed */
      let swapAt = -1;
      for (let i = head; i < queue.length; i++) if (!queue[i].house) { swapAt = i; break; }
      if (swapAt >= 0) { queue.splice(swapAt + 1, 0, next); continue; }
    }
    /* `pushedBack` is the termination proof: once every remaining post in the
       queue has been passed over once, the queue is all twins and they print. */
    if (seen.has(next.body) && pushedBack < queue.length - head) {
      queue.push(next); pushedBack++; continue;
    }
    pushedBack = 0;
    seen.add(next.body);
    if (isHouse && aboveFold) houseAboveFold++;
    out.push(next);
  }
  return out;
}

/* Wire objective 9: three registers — at rest, on demand, refused. A post must
   be whole without its deferred half, and no paragraph above the fold runs past
   twenty words. Anything longer is moved into the deferred channel; it is not
   truncated, because a truncated sentence is not a register. */
export const FOLD_WORDS = 20;

export function foldSplit(p: Post, aboveFold: boolean): { atRest: string; onDemand?: string; refused?: string } {
  const paras = p.body.split("\n\n");
  if (!aboveFold) return { atRest: p.body, onDemand: p.deferred };
  const head = paras[0];
  const words = head.trim().split(/\s+/);
  if (words.length <= FOLD_WORDS && paras.length === 1) return { atRest: head, onDemand: p.deferred };
  const sentences = head.match(/[^.!?]+[.!?]+/g) ?? [head];
  let atRest = "", used = 0;
  for (const s of sentences) {
    const n = s.trim().split(/\s+/).length;
    if (used + n > FOLD_WORDS && atRest) break;
    atRest += s; used += n;
  }
  const rest = [head.slice(atRest.length), ...paras.slice(1)].join("\n\n").trim();
  return {
    atRest: atRest.trim() || head,
    onDemand: [rest, p.deferred].filter(Boolean).join("\n\n") || undefined,
  };
}

/* Wire objective 17: hot is the top tenth of the live distribution of opens,
   and an open is a row. */
/* J1 · HOT BRICKS — the most REFERENCED jobs, over three windows.
   A reference is a post that names the job. Fifteen minutes says what is moving
   right now; four hours says what the day is about; twenty-four hours says what
   the market has settled on. The same job can be hot in one window and cold in
   another, which is the whole reason there are three. */
/* ⛔ ROUND THREE W6 · THE THREE WINDOWS WERE ONE WINDOW, AND IT HELD THREE ONES.
   Measured: fifteen minutes returned NOTHING, four hours returned NOTHING, and
   twenty-four hours returned three bricks with one mention each. The tabs
   promised three readings of the market and delivered two blanks and a
   leaderboard of ties. The cause is arithmetic: 118 posts across 22 days is
   about five a day and a third of them name a job, so a fifteen-minute window
   is empty by construction and always will be.

   The windows are the ones this record can actually fill — a day, a week, a
   month — and the three now return 3, 11 and 25 bricks, which is three genuinely
   different readings. The second half of the fault was the missing THIN case:
   the empty-window refusal existed and the one-mention-each case did not, so a
   list where every score was 1 was presented as a ranking. It says so now, and
   the row carries the brick's opens beside its mentions, because an open is a
   row and in a quiet window it is the only figure with any resolution in it. */
export type HotWindow = "24h" | "7d" | "30d";
export const HOT_WINDOWS: { id: HotWindow; label: string; ms: number; says: string }[] = [
  { id: "24h", label: "24 hours", ms: 24 * 3_600_000, says: "what is moving right now" },
  { id: "7d", label: "7 days", ms: 7 * DAY, says: "what the week has been about" },
  { id: "30d", label: "30 days", ms: 30 * DAY, says: "what the market has settled on" },
];

export function hotBricks(win: HotWindow = "24h", posts: Post[] = POSTS) {
  const w = HOT_WINDOWS.find((x) => x.id === win)!;
  const since = NOW - w.ms;
  const refs = new Map<string, number>();
  for (const p of posts) {
    if (!p.brick || p.at < since) continue;
    refs.set(p.brick, (refs.get(p.brick) ?? 0) + 1);
  }
  const live = BRICKS.filter((b) => b.state === "open" || b.state === "held");
  const scored = live
    .map((b) => ({ b, refs: refs.get(b.code) ?? 0 }))
    .filter((x) => x.refs > 0)
    .sort((a, z) => z.refs - a.refs || z.b.opens - a.b.opens);
  return {
    window: w,
    n: scored.length,
    rows: scored.slice(0, 5),
    /* Where nothing was named in a short window, say so rather than silently
       widening it — a quiet window is a fact about the market. */
    quiet: scored.length === 0,
    /* And where everything was named exactly once, the ORDER is arbitrary and
       saying so is the difference between a ranking and a list. */
    thin: scored.length > 1 && scored[0].refs <= 1,
  };
}

/* The price ticker: last settlements, by domain, with the direction against the
   running median. Direction is carried by a glyph and a sign; colour is not
   spent on it, because colour here means verification and nothing else. */
/* ⛔ ROUND THREE W11 · THE TAPE PRINTED A DELTA BETWEEN TWO UNRELATED JOBS.
   It took the most recent settlement in a field, found the one before it, and
   printed the percentage between them as though it were a price move. Those are
   two different jobs of two different scopes: a £60k launch contract following a
   £12k audit is not the Token market falling 80%, it is two jobs. The figure
   moved on every load for a reason no reader could accept.

   A tape prints a PRICE, and this platform's price for a field is the median of
   what has settled in it. The move is that median over a quarter against the
   quarter before, with the sample size printed beside it so a thin field says
   so. ⛔ THE WINDOW IS NINETY DAYS BECAUSE I MEASURED IT AND THIRTY DID NOT
   WORK: the record holds 11 settlements in the last month across all twelve
   fields, about one each, and a median of one is not a price. Over ninety days
   nine of the twelve fields clear three settlements in both halves and get a
   line; the other three — Legal, Growth, Research — have no move to report and
   none is claimed for them. */
export const TICK_WINDOW_DAYS = 90;
export function ticker() {
  const out: { domain: string; gbp: number; prev: number; n: number; nPrev: number; at: number }[] = [];
  const med = (xs: number[]) => xs.length ? [...xs].sort((a, z) => a - z)[Math.floor(xs.length / 2)] : 0;
  const settled = BRICKS.filter((b) => b.state === "settled" && b.settledAt);
  const fields = [...new Set(settled.map((b) => b.domain))];
  const W = TICK_WINDOW_DAYS * DAY;
  for (const d of fields) {
    const mine = settled.filter((b) => b.domain === d);
    const now = mine.filter((b) => b.settledAt! > NOW - W);
    const before = mine.filter((b) => b.settledAt! <= NOW - W && b.settledAt! > NOW - 2 * W);
    if (now.length < 3 || before.length < 3) continue;
    const val = (b: (typeof mine)[number]) => b.consideration.reduce((s, p) => s + p.gbp, 0);
    out.push({
      domain: d,
      gbp: med(now.map(val)),
      prev: med(before.map(val)),
      n: now.length, nPrev: before.length,
      at: Math.max(...now.map((b) => b.settledAt!)),
    });
  }
  return out.sort((a, z) => z.gbp - a.gbp);
}

/* Wire objective 13: publisher and regulator items are matched against the
   closed set of instruments existing bricks already name. The join is exact and
   fails silently. Keyword classification is refused. */
export function joinOutsideEvent(instrument: string): string[] {
  return BRICKS.filter((b) => b.typeCode === instrument).map((b) => b.code);
}

/* Wire objective 14: a notification names the row that caused it and stops. */
export interface Notice { id: string; kind: "like" | "verify" | "offer" | "quote" | "mention"; row: string; at: number; who: string; post?: string }

export function notices(viewer: string, posts: Post[] = POSTS): Notice[] {
  const out: Notice[] = [];
  for (const p of posts) {
    if (p.author === viewer) {
      for (const l of p.likes.slice(0, 3)) out.push({ id: `${p.id}-${l}`, kind: "like", row: `posts.likes[${p.id},${l}]`, at: p.at, who: l, post: p.id });
    }
    /* ⛔ ROUND 21 · D6 · `mention` HAS BEEN IN THIS UNION SINCE ROUND NINE AND
       WAS PRODUCED ZERO TIMES — round fifteen's rule found eleven of these and
       this is the twelfth: a kind declared in a type, read by nothing, written
       by nobody. It is real now, and it is the smallest honest channel the row
       could build: **a notice the named member sees on their own next visit,
       caused by a row that exists.**
       ⚑ It reads `p.refs`, which the feed already carries — so the notice and
       the link in the sentence are the same fact and cannot disagree. */
    for (const r of p.refs ?? [])
      if (r.kind === "member" && r.label === viewer && p.author !== viewer)
        out.push({ id: `${p.id}-@${r.label}`, kind: "mention",
                   row: `post_refs[${p.id},${r.label}]`, at: p.at, who: p.author, post: p.id });
    /* ⛔ ROUND 38 · N1 · `BRICK_BY_CODE`, NOT `BRICKS.find`. *These two lines
       ran a linear scan of every brick in the record INSIDE a loop over every
       post — 382 × 1,470 at today's size, and the product of both populations
       at any size.* **The map is built once at module load and has been there
       since round one; the answer is identical.** */
    if (p.kind === "verify" && p.brick && BRICK_BY_CODE[p.brick]?.holder === viewer)
      out.push({ id: `${p.id}-v`, kind: "verify", row: `verifications[${p.brick}]`, at: p.at, who: p.author, post: p.id });
    if (p.kind === "offer" && p.brick && BRICK_BY_CODE[p.brick]?.issuer === viewer)
      out.push({ id: `${p.id}-o`, kind: "offer", row: `posts[${p.id}]`, at: p.at, who: p.author, post: p.id });
  }
  return out.sort((a, z) => z.at - a.at).slice(0, 14);
}

export function repliesTo(id: string, posts: Post[] = POSTS) {
  return posts.filter((p) => p.parent === id).sort((a, z) => a.at - z.at);
}

/* ─── ⛔ ROUND 38 · N1 · THE SAME ANSWER, ONCE FOR THE WHOLE PAGE ────────────

   > # ⛔ **`repliesTo` WAS CALLED TWICE PER RENDERED POST, ON ADJACENT LINES, AND THE FIRST RESULT WAS THROWN AWAY.**
   > *Forty-two rendered rows × two full `.filter`s over every post the platform
   > has ever held = **eighty-four whole-set scans to draw one screen**, and the
   > work grows with the archive rather than with what is shown.*

   ⛔ **ONE PASS BUILDS EVERY BUCKET, AND A POST READS ITS OWN.** *The answer is
   identical — same filter, same sort — so nothing on the screen moves.*
   ⚑ **`repliesTo` STAYS.** *Its `= POSTS` default is argued in this file's own
   header until Stage 3, and deleting a function because one caller stopped
   needing it is a different decision from the one this row is making.* */
export function repliesByParent(posts: Post[]): Map<string, Post[]> {
  const by = new Map<string, Post[]>();
  for (const p of posts) {
    if (!p.parent) continue;
    const at = by.get(p.parent);
    if (at) at.push(p); else by.set(p.parent, [p]);
  }
  for (const rows of by.values()) rows.sort((a, z) => a.at - z.at);
  return by;
}

/* J2 · BREAKING — live and rotating.
   Every item is an event that actually happened on this platform in the last day
   and each opens onto the row it came from, which is the honest reading of "takes
   you to the outlet publishing it": the outlet here is the record.

   I did not attribute invented headlines to real publications. There is no news
   feed to read from, and a fabricated line under a masthead somebody could
   recognise is a claim this product has no right to make. */
export type BreakingItem = {
  id: string;
  kind: "settled" | "decided" | "opened" | "returned" | "society";
  at: number;
  headline: string;
  detail: string;
  href: string;
  hue: string;
};

/* ⛔ ROUND THREE W5 · £40 000 WAS AN ABSOLUTE THRESHOLD IN A MARKET WITH
   TWELVE DIFFERENT PRICE LEVELS, AND IT MADE BREAKING BLIND TO HALF OF THEM.
   Measured off the settled record: the LARGEST settlement ever recorded is under
   £40k in five fields — Introductions £29.9k, Legal £37.8k, Design £33.7k,
   Growth £23.9k, IT £6.3k — so those five could never, not rarely, produce a
   breaking item. The strip carried three items, the newest four days old, under
   a pulsing dot.

   A settlement is news when it is large FOR ITS OWN FIELD. £6.3k on an IT brick
   is the biggest thing that has ever happened in IT; £60k on a Capital brick is
   a seventh of that field's median and is not news at all. So the thresholds are
   read off each field's own distribution — the top quartile of its settled
   history to make the strip, the top tenth to lead it — which is the same
   shrink-to-the-field arithmetic the Consensus already uses on price. Twelve
   fields, twelve bars, one rule.

   The other half of the fault was that only three of the five declared kinds
   were ever built. Disputes decided, blocks finished and societies opened are
   the three most consequential things this record produces and none of them
   reached the strip. They do now. */
function fieldBars(): Map<string, { p75: number; p90: number }> {
  const by = new Map<string, number[]>();
  for (const b of BRICKS) {
    if (b.state !== "settled") continue;
    const v = b.consideration.reduce((t, p) => t + p.gbp, 0);
    by.set(b.domain, [...(by.get(b.domain) ?? []), v]);
  }
  const out = new Map<string, { p75: number; p90: number }>();
  for (const [d, xs] of by) {
    if (xs.length < 8) continue;   /* too few to have a distribution worth reading */
    xs.sort((a, z) => a - z);
    out.set(d, { p75: xs[Math.floor(xs.length * 0.75)], p90: xs[Math.floor(xs.length * 0.9)] });
  }
  return out;
}

export function breaking(): BreakingItem[] {
  const out: BreakingItem[] = [];
  /* The biggest things the record has done lately, newest first. A fixed window
     would be emptier or fuller by the hour for no reason a reader would accept;
     "the last eight that mattered" is what a breaking strip actually is. */
  const since = NOW - 30 * DAY;
  const bars = fieldBars();

  for (const b of BRICKS) {
    const bar = bars.get(b.domain);
    if (!bar) continue;
    const gbp = b.consideration.reduce((t, p) => t + p.gbp, 0);
    if (b.state === "settled" && b.settledAt && b.settledAt > since && gbp >= bar.p75) {
      out.push({
        id: `br-s-${b.code}`, kind: "settled", at: b.settledAt,
        headline: `${fmtGbp(gbp)} settled on ${b.code}`,
        detail: b.title, href: `/brick/${b.code}`, hue: "var(--color-verified)",
      });
    }
    if ((b.state === "returned" || b.state === "expired") && b.deadline > since && gbp >= bar.p90) {
      out.push({
        id: `br-r-${b.code}`, kind: "returned", at: b.deadline,
        headline: `${fmtGbp(gbp)} went back to the market`,
        detail: `${b.code} · ${b.title}`, href: `/brick/${b.code}`, hue: "var(--color-expired)",
      });
    }
    if (b.state === "open" && b.postedAt > since && gbp >= bar.p90) {
      out.push({
        id: `br-o-${b.code}`, kind: "opened", at: b.postedAt,
        headline: `${fmtGbp(gbp)} opened, unclaimed`,
        detail: `${b.code} · ${b.title}`, href: `/brick/${b.code}`, hue: "var(--color-brand)",
      });
    }
  }

  /* A dispute decided is the record doing the thing it exists to do. */
  for (const d of DISPUTES) {
    if (d.state !== "decided" || !d.decidedAt || d.decidedAt < since) continue;
    const b = BRICKS.find((x) => x.code === d.brick);
    const met = d.criteria.filter((c) => c.finding === "met").length;
    out.push({
      id: `br-d-${d.id}`, kind: "decided", at: d.decidedAt,
      headline: d.outcome === "released" ? `${d.brick} decided for the holder`
        : d.outcome === "returned" ? `${d.brick} decided for the issuer`
        : `${d.brick} split between both parties`,
      detail: `${met} of ${d.criteria.length} criteria found met${b ? ` · ${b.title}` : ""}`,
      href: `/brick/${d.brick}`, hue: "var(--color-disputed)",
    });
  }

  /* A block finishing is several people's month closing at once. */
  for (const blk of BLOCKS) {
    const rows = BRICKS.filter((x) => x.block === blk.id);
    if (!rows.length) continue;
    const closed = rows.filter((x) => x.state === "settled" || x.state === "verified");
    if (closed.length !== rows.length) continue;
    const at = Math.max(...closed.map((x) => x.settledAt ?? x.verifiedAt ?? 0));
    if (at < since) continue;
    const gbp = rows.reduce((t, x) => t + x.consideration.reduce((u, p) => u + p.gbp, 0), 0);
    out.push({
      id: `br-b-${blk.id}`, kind: "opened", at,
      headline: `${blk.name} finished`,
      detail: `${rows.length} bricks, ${fmtGbp(gbp)}, every one ticked by both sides`,
      href: `/block/${blk.id}`, hue: "var(--color-verified)",
    });
  }

  /* A society opening is a new door, and who may walk through it is the news. */
  for (const soc of SOCIETIES) {
    if (soc.createdAt < since) continue;
    const n = MEMBERSHIPS.filter((m) => m.society === soc.id).length;
    out.push({
      id: `br-soc-${soc.id}`, kind: "society", at: soc.createdAt,
      headline: `${soc.name} opened`,
      detail: soc.route === "bar"
        ? `Admission by a stated bar · ${n} ${n === 1 ? "member" : "members"}`
        : soc.route === "application"
          ? `Admission by application · ${n} ${n === 1 ? "member" : "members"}`
          : `Admission by invitation · ${n} ${n === 1 ? "member" : "members"}`,
      href: `/society/${soc.id}`, hue: "var(--color-brand)",
    });
  }

  return out.sort((a, z) => z.at - a.at).slice(0, 8);
}

/** How old the newest item is, in ms — the strip decides from this whether it
 *  has any right to pulse. A live dot over a four-day-old item is theatre. */
export function breakingAge(rows: { at: number }[]): number | null {
  return rows.length ? NOW - Math.max(...rows.map((r) => r.at)) : null;
}

/* ⛔ ROUND ELEVEN · N5 · THE FOURTH FORMATTER, AND `FOUND-NOT-FIXED.md` 5 SAID
   THERE WERE THREE. This one is byte-for-byte the rounding `gbpShort` had —
   **£12,500 → £13k, rounded UP past a figure the record holds** — on the
   Breaking strip, which is the Wire's loudest claim about what just happened.
   Counting the copies before fixing them is how you find out the entry was
   itself short by one. `money()` is the product's formatter. */
function fmtGbp(v: number) {
  const m = money(v);
  return `£${m.figure}${m.unit}`;
}

/* J4 · PEOPLE WORTH FOLLOWING, RELEVANT TO YOU.
   Not a global leaderboard. Somebody is relevant when they work in a field YOU
   have confirmed work in, or sit one introduction from somebody you have already
   worked with — and the card says which of the two it is, because a suggestion
   that cannot say why it was made is an advertisement. */
export type Suggestion = { handle: string; why: string; short: string; shared: string[] };

export function worthFollowing(me: string, k = 4): Suggestion[] {
  const mine = neighbours(me).map((e) => other(e, me));
  const direct = new Set(mine);
  const myFields = new Set(
    BRICKS.filter((b) => b.holder === me && ["verified", "settled"].includes(b.state)).map((b) => b.domain),
  );

  const seconds = new Map<string, string[]>();
  for (const h of mine) {
    for (const e of neighbours(h)) {
      const o = other(e, h);
      if (o === me || direct.has(o)) continue;
      const via = seconds.get(o) ?? [];
      via.push(h);
      seconds.set(o, via);
    }
  }

  const rows: Suggestion[] = [];
  for (const [h, via] of seconds) {
    const m = MEMBER_BY_HANDLE[h];
    if (!m || m.removed || m.consent.mayIntroduce === "nobody") continue;
    const theirs = new Set(
      BRICKS.filter((b) => b.holder === h && ["verified", "settled"].includes(b.state)).map((b) => b.domain),
    );
    const shared = [...theirs].filter((d) => myFields.has(d));
    const viaName = MEMBER_BY_HANDLE[via[0]]?.name.split(" ")[0] ?? via[0];
    rows.push({
      handle: h,
      why: shared.length
        ? `Works in ${shared.length === 1 ? "your field" : `${shared.length} of your fields`}, and ${viaName} has worked with them`
        : `${viaName} has worked with them${via.length > 1 ? `, and ${via.length - 1} ${via.length === 2 ? "other" : "others"} you know` : ""}`,
      short: shared.length ? `${shared.length} shared ${shared.length === 1 ? "field" : "fields"}` : `via ${viaName}`,
      shared,
    });
  }

  /* Shared fields first, then how many people connect you to them. */
  return rows
    .sort((a, z) => z.shared.length - a.shared.length || (seconds.get(z.handle)?.length ?? 0) - (seconds.get(a.handle)?.length ?? 0))
    .slice(0, k);
}

/* ⛔ ROUND THREE W4 · THE MISSING AXIS OF A CHRONOLOGICAL SURFACE.
   "What just happened" sat over a column whose newest post is four minutes old
   and whose oldest is six days, with NO day marker anywhere in 9 982px. Nothing
   on the page told a reader they had crossed out of today. The headline was not
   wrong — the top seven posts are from today — it was unsupported, and a claim
   nobody can check reads as a claim nobody meant.

   The marker is Clay's, refero screen 5713e05d-2f08-4283-beda-10271fd5b82a: a
   small flush-left all-caps label above the group, no rule, no chrome, carried
   entirely by the space around it. Pantara's addition is the count — a day on
   this platform is a quantity of work, so the label says how much happened. */
export function dayKey(ms: number): number {
  return Math.floor(ms / DAY);
}

/* ─── ROUND 21 · D8 · THE DAY AXIS READS THE SAME CLOCK THE ROWS DO ─────────
   ⛔ **THIS SAID `dayKey(NOW)` AND IT WOULD HAVE PUT "TODAY" OVER A ROW READING
   `11d`.** *`ago()` retired the sentence "`NOW` is the present"; a day axis that
   did not would have been the two-clocks fault `WireClock.tsx:62` wrote down —
   one screen, two presents, disagreeing by the age of the pin.*
   ⚑ **The caller passes the instant the page was served**, so the mark, the
   count beside it and every age under it are one reading. */
export function dayLabel(ms: number, now: number = present()): string {
  const d = dayKey(now) - dayKey(ms);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  const dt = new Date(ms);
  return `${WEEKDAYS[dt.getUTCDay()]} ${dt.getUTCDate()} ${MONTHS_LONG[dt.getUTCMonth()]}`;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

/** Marks the first post of each day, with how many posts that day holds. */
export function dayMarks<T extends { at: number }>(rows: T[], now: number = present()): (null | { label: string; n: number })[] {
  const counts = new Map<number, number>();
  for (const r of rows) counts.set(dayKey(r.at), (counts.get(dayKey(r.at)) ?? 0) + 1);
  let last: number | null = null;
  return rows.map((r) => {
    const k = dayKey(r.at);
    if (k === last) return null;
    last = k;
    return { label: dayLabel(r.at, now), n: counts.get(k) ?? 1 };
  });
}


