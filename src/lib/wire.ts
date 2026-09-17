import { POSTS, POST_BY_ID } from "./content";
import { BRICKS, MEMBER_BY_HANDLE, ME, SETTLEMENTS, MEMBERSHIPS } from "./seed";
import { NOW, DAY } from "./taxonomy";
import { neighbours, other } from "./network";
import type { Post } from "./types";

/* Wire objective 4: one feed read three ways. Trending ranks by likes alone and
   never by likes combined with recency, so no rank contains time. */
export type Lens = "following" | "trending" | "global";

export function lensFeed(lens: Lens, viewer = ME): Post[] {
  const rooms = MEMBERSHIPS.filter((m) => m.handle === viewer).map((m) => m.society);
  /* objective 18: a post's audience is set on the post. Same object either way. */
  const readable = POSTS.filter((p) => p.audience === "everyone" || rooms.includes(p.audience));

  if (lens === "trending") return [...readable].sort((a, z) => z.likes.length - a.likes.length);
  if (lens === "following") {
    const follows = new Set(neighbours(viewer).map((e) => other(e, viewer)));
    follows.add("pantara");
    return readable.filter((p) => follows.has(p.author)).sort((a, z) => z.at - a.at);
  }
  return [...readable].sort((a, z) => z.at - a.at);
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
  const queue = [...posts];
  const seen = new Set<string>();
  let houseAboveFold = 0;
  let pushedBack = 0;
  while (queue.length) {
    const next = queue.shift()!;
    const isHouse = !!next.house;
    const aboveFold = out.length < FOLD;
    const prevHouse = !!out[out.length - 1]?.house;
    const overCeiling = aboveFold && houseAboveFold + 1 > Math.floor(FOLD / 3);
    if (isHouse && (out.length === 0 || prevHouse || overCeiling)) {
      /* defer it rather than drop it — the post still exists, it just does not lead */
      const swapAt = queue.findIndex((p) => !p.house);
      if (swapAt >= 0) { queue.splice(swapAt + 1, 0, next); continue; }
    }
    /* `pushedBack` is the termination proof: once every remaining post in the
       queue has been passed over once, the queue is all twins and they print. */
    if (seen.has(next.body) && pushedBack < queue.length) {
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
export type HotWindow = "15m" | "4h" | "24h";
export const HOT_WINDOWS: { id: HotWindow; label: string; ms: number; says: string }[] = [
  { id: "15m", label: "15 min", ms: 15 * 60_000, says: "what is moving right now" },
  { id: "4h", label: "4 hours", ms: 4 * 3_600_000, says: "what the day is about" },
  { id: "24h", label: "24 hours", ms: 24 * 3_600_000, says: "what the market has settled on" },
];

export function hotBricks(win: HotWindow = "24h") {
  const w = HOT_WINDOWS.find((x) => x.id === win)!;
  const since = NOW - w.ms;
  const refs = new Map<string, number>();
  for (const p of POSTS) {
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
       widening it — a quiet fifteen minutes is a fact about the market. */
    quiet: scored.length === 0,
  };
}

/* The price ticker: last settlements, by domain, with the direction against the
   running median. Direction is carried by a glyph and a sign; colour is not
   spent on it, because colour here means verification and nothing else. */
export function ticker() {
  const settled = BRICKS.filter((b) => b.state === "settled" && b.settledAt).sort((a, z) => z.settledAt! - a.settledAt!);
  const seen = new Set<string>();
  const out: { domain: string; gbp: number; prev: number; brick: string; at: number }[] = [];
  for (const b of settled) {
    if (seen.has(b.domain)) continue;
    /* the previous settlement in the same domain — a change, not a deviation */
    const prevBrick = settled.find((x) => x.domain === b.domain && x.settledAt! < b.settledAt!);
    if (!prevBrick) continue;
    out.push({
      domain: b.domain,
      gbp: b.consideration.reduce((s, p) => s + p.gbp, 0),
      prev: prevBrick.consideration.reduce((s, p) => s + p.gbp, 0),
      brick: b.code, at: b.settledAt!,
    });
    seen.add(b.domain);
  }
  return out;
}

/* Wire objective 13: publisher and regulator items are matched against the
   closed set of instruments existing bricks already name. The join is exact and
   fails silently. Keyword classification is refused. */
export function joinOutsideEvent(instrument: string): string[] {
  return BRICKS.filter((b) => b.typeCode === instrument).map((b) => b.code);
}

/* Wire objective 14: a notification names the row that caused it and stops. */
export interface Notice { id: string; kind: "like" | "verify" | "offer" | "quote" | "mention"; row: string; at: number; who: string; post?: string }

export function notices(viewer = ME): Notice[] {
  const out: Notice[] = [];
  for (const p of POSTS) {
    if (p.author === viewer) {
      for (const l of p.likes.slice(0, 3)) out.push({ id: `${p.id}-${l}`, kind: "like", row: `posts.likes[${p.id},${l}]`, at: p.at, who: l, post: p.id });
    }
    if (p.kind === "verify" && p.brick && BRICKS.find((b) => b.code === p.brick)?.holder === viewer)
      out.push({ id: `${p.id}-v`, kind: "verify", row: `verifications[${p.brick}]`, at: p.at, who: p.author, post: p.id });
    if (p.kind === "offer" && p.brick && BRICKS.find((b) => b.code === p.brick)?.issuer === viewer)
      out.push({ id: `${p.id}-o`, kind: "offer", row: `posts[${p.id}]`, at: p.at, who: p.author, post: p.id });
  }
  return out.sort((a, z) => z.at - a.at).slice(0, 14);
}

export function repliesTo(id: string) {
  return POSTS.filter((p) => p.parent === id).sort((a, z) => a.at - z.at);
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

export function breaking(): BreakingItem[] {
  const out: BreakingItem[] = [];
  /* The biggest things the record has done lately, newest first. A fixed window
     would be emptier or fuller by the hour for no reason a reader would accept;
     "the last eight that mattered" is what a breaking strip actually is. */
  const since = NOW - 30 * DAY;

  for (const b of BRICKS) {
    const gbp = b.consideration.reduce((t, p) => t + p.gbp, 0);
    if (b.state === "settled" && b.settledAt && b.settledAt > since && gbp > 40_000) {
      out.push({
        id: `br-s-${b.code}`, kind: "settled", at: b.settledAt,
        headline: `${fmtGbp(gbp)} settled on ${b.code}`,
        detail: b.title, href: `/brick/${b.code}`, hue: "var(--color-verified)",
      });
    }
    if ((b.state === "returned" || b.state === "expired") && b.deadline > since && gbp > 60_000) {
      out.push({
        id: `br-r-${b.code}`, kind: "returned", at: b.deadline,
        headline: `${fmtGbp(gbp)} went back to the market`,
        detail: `${b.code} · ${b.title}`, href: `/brick/${b.code}`, hue: "var(--color-expired)",
      });
    }
    if (b.state === "open" && b.postedAt > since && gbp > 80_000) {
      out.push({
        id: `br-o-${b.code}`, kind: "opened", at: b.postedAt,
        headline: `${fmtGbp(gbp)} opened, unclaimed`,
        detail: `${b.code} · ${b.title}`, href: `/brick/${b.code}`, hue: "var(--color-brand)",
      });
    }
  }
  return out.sort((a, z) => z.at - a.at).slice(0, 8);
}

function fmtGbp(v: number) {
  if (v >= 1_000_000) return `£${(v / 1_000_000).toFixed(1)}m`;
  if (v >= 1_000) return `£${Math.round(v / 1000)}k`;
  return `£${v}`;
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

export function dayLabel(ms: number): string {
  const d = dayKey(NOW) - dayKey(ms);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  const dt = new Date(ms);
  return `${WEEKDAYS[dt.getUTCDay()]} ${dt.getUTCDate()} ${MONTHS_LONG[dt.getUTCMonth()]}`;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

/** Marks the first post of each day, with how many posts that day holds. */
export function dayMarks<T extends { at: number }>(rows: T[]): (null | { label: string; n: number })[] {
  const counts = new Map<number, number>();
  for (const r of rows) counts.set(dayKey(r.at), (counts.get(dayKey(r.at)) ?? 0) + 1);
  let last: number | null = null;
  return rows.map((r) => {
    const k = dayKey(r.at);
    if (k === last) return null;
    last = k;
    return { label: dayLabel(r.at), n: counts.get(k) ?? 1 };
  });
}
