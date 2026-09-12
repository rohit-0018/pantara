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

export function applyHouseRules(posts: Post[]): Post[] {
  const out: Post[] = [];
  const queue = [...posts];
  let houseAboveFold = 0;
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
export function hotBricks() {
  const live = BRICKS.filter((b) => b.state === "open" || b.state === "held");
  const opens = live.map((b) => b.opens).sort((a, z) => a - z);
  const cut = opens[Math.floor(opens.length * 0.9)] ?? 0;
  return {
    cut,
    n: live.length,
    bricks: live.filter((b) => b.opens >= cut).sort((a, z) => z.opens - a.opens).slice(0, 6),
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
