/* ─── ROUND 21 · D3 · THE FEED, FROM THE TABLE ──────────────────────────────

   ⛔ **IT RETURNS THE EXACT SHAPE THE ARRAY RETURNS**, so `wire.ts`, `atlas.ts`
   and `overlay.ts` — the **three** real consumers, not the six a grep once
   claimed — are untouched. *Two of that six were `house.ts:755`'s unrelated
   `export const POSTS: StepKind[]`, which is the fault this round warns about
   committed by the brief that warns about it.*

   ⚑ **THE COLUMNS HOLD IDS AND THE SHAPE HOLDS LABELS, AND THAT IS THE WHOLE
   JOB OF THIS FILE.** `D1` rules that new columns point at the id; every file
   above this line still resolves a member by handle. **The join is where those
   two facts meet, and it is here rather than in 86 places.**                */
import { sql } from "./pg";
import type { Post } from "../types";

/* ─── ⛔ ROUND 38 · N1 · ONE SELECT LIST, ONE JOIN BLOCK, ONE MAPPER ───────

   *The bounded reads below must return the same shape as the whole-table read,
   and the only way to guarantee that is for there to be one of each.* **A second
   copy of forty lines of SQL is a second definition of what a post is, and this
   file exists because that definition lives in one place.**            */
const COLUMNS = `
           p.label                             as id,
           m.label                             as author,
           p.kind, p.body, p.deferred,
           j.label                             as brick,
           b.label                             as block,
           v.label                             as venture,
           pm.label                            as person,
           par.label                           as parent,
           coalesce(s.label, 'everyone')       as audience,
           p.price, p.deadline, p.at, p.house, p.chart, p.outside_event,
           coalesce(
             (select array_agg(lm.label order by lm.label)
                from post_likes pl join members lm on lm.id = pl.member_id
               where pl.post_id = p.id), '{}') as likes,
           /* ⛔ ROUND 21 · D6 · WHAT THE POST NAMES, RESOLVED THROUGH THE ID.
              The coalesce below reads the reference back as the thing's
              CURRENT name — which is the whole difference between a reference
              and a piece of text, and it is what the rename test asserts. */
           coalesce(
             (select json_agg(json_build_object(
                       'kind', r.kind, 'typed', r.as_typed,
                       'label', coalesce(rm.label, rj.label, rp.label))
                     order by r.kind, r.as_typed)
                from post_refs r
           left join members  rm on rm.id = r.member_id
           left join jobs     rj on rj.id = r.job_id
           left join projects rp on rp.id = r.project_id
               where r.post_id = p.id), '[]') as refs`;

const FROM = `
      from posts p
      join members  m   on m.id  = p.author
 left join jobs     j   on j.id  = p.brick
 left join projects b   on b.id  = p.block
 left join ventures v   on v.id  = p.venture
 left join members  pm  on pm.id = p.person
 left join posts    par on par.id = p.parent
 left join societies s  on s.id  = p.society`;

function shape(rows: Record<string, unknown>[]): Post[] {
  return rows.map((r) => {
    const out: Record<string, unknown> = {
      id: r.id, author: r.author, kind: r.kind, body: r.body,
      at: Number(r.at), audience: r.audience,
      likes: (r.likes as string[]) ?? [],
    };
    /* ⚑ AN ABSENT FIELD IS ABSENT, NOT NULL. The array omits a key it does not
       have, and a field-for-field comparison against `undefined` fails on
       `null` — so the shape is rebuilt rather than spread. */
    if (r.deferred != null) out.deferred = r.deferred;
    if (r.brick != null) out.brick = r.brick;
    if (r.block != null) out.block = r.block;
    if (r.venture != null) out.venture = r.venture;
    if (r.person != null) out.person = r.person;
    if (r.parent != null) out.parent = r.parent;
    if (r.price != null) out.price = Number(r.price);
    if (r.deadline != null) out.deadline = Number(r.deadline);
    if (r.house) out.house = true;
    if (r.chart != null) out.chart = r.chart;
    if (r.outside_event != null) out.outsideEvent = r.outside_event;
    /* ⚑ AN ABSENT FIELD IS ABSENT — a post that names nothing has no key here,
       which is every one of the 149 seeded posts and is why `db-posts`'s
       field-for-field comparison does not move. */
    const refs = (r.refs as unknown[]) ?? [];
    if (refs.length) out.refs = refs;
    return out as unknown as Post;
  });
}

/** the feed, ordered as the array is — newest first. */
export async function postsFromDb(): Promise<Post[]> {
  return shape(await sql<Record<string, unknown>>(
    `select ${COLUMNS} ${FROM} order by p.at desc`));
}

/* ─── ⛔ ROUND 38 · N1 · WHAT ONE `/wire` REQUEST ACTUALLY NEEDS ─────────────

   > # ⛔ **THE READ ABOVE SELECTS EVERY POST EVER WRITTEN — no `limit`, no `where` — WITH TWO CORRELATED SUB-SELECTS PER ROW, TO DRAW FORTY-TWO.**
   > *At a hundred thousand posts that is a hundred thousand likes sub-selects
   > and a hundred thousand refs sub-selects, every time anybody opens the Wire.*

   ⛔ **THE LENS PREDICATE IS EXPRESSED ONCE, HERE, AND `wire.ts` HOLDS THE OTHER
   ONE — WHICH IS A DUPLICATION AND IS STATED RATHER THAN HIDDEN.** *`lensPass`
   in `wire.ts` serves the GENERATED RECORD, which is a file of 382 posts that
   cannot grow; this serves the TABLE, which is the platform.* **`npm run lens`
   runs both over the same rows and fails if they disagree**, so the duplication
   is a checked equivalence rather than two beliefs.
   ⚑ *The alternative was to keep one definition in TypeScript and go on loading
   every row to apply it, which is the fault this row exists to end.*

   ⛒ **`society is null` IS `audience = 'everyone'`.** *`0002_posts.sql` says so
   in its own words — "the society id moves to its own nullable key and the
   sentinel becomes the absence of one, which is what it always meant".*        */
const READABLE = `p.parent is null and (p.society is null or s.label = any($1::text[]))`;

/** ⛔ THE COUNT OF WHAT A LENS HOLDS — the whole set, which is the point of a
 *  tab, done as a count rather than as a fold over rows nobody renders. */
export async function lensCountsFromDb(rooms: string[], follows: string[]): Promise<{ following: number; trending: number; global: number }> {
  const [r] = await sql<{ everyone: string; mine: string }>(
    `select count(*) as everyone,
            count(*) filter (where m.label = any($2::text[])) as mine
       ${FROM}
      where ${READABLE}`, [rooms, follows]);
  const everyone = Number(r?.everyone ?? 0);
  /* trending and global differ only in ORDER, never in membership */
  return { following: Number(r?.mine ?? 0), trending: everyone, global: everyone };
}

/** ⛔ THE WINDOW THE FEED IS DRAWN FROM, AND WHY IT IS WIDER THAN THE FEED.
 *
 *  *`applyHouseRules` defers a post past its twin, so a post inside the first
 *  42 can be pushed out and replaced by one below them. Driven on the real
 *  record: a window of exactly `FEED` gives a DIFFERENT order from the
 *  unbounded fold; a window of `2 × FEED` gives an identical one.*
 *  ⛔ **SO THE WINDOW IS A MEASURED APPROXIMATION AND IT IS CHECKED, NOT
 *  ASSUMED** — `npm run lens` folds the window and the whole set and requires
 *  the same forty-two in the same order. */
export async function lensPageFromDb(
  lens: "following" | "trending" | "global",
  rooms: string[], follows: string[], limit: number,
): Promise<Post[]> {
  const order = lens === "trending"
    ? `coalesce((select count(*) from post_likes pl where pl.post_id = p.id), 0) desc, p.at desc`
    : `p.at desc`;
  /* ⛔ EVERY PLACEHOLDER IS REFERENCED, BECAUSE POSTGRES TYPES BY USE.
     *Driven: passing `follows` as `$2` on a lens whose SQL never mentions it
     fails the PARSE — "could not determine data type of parameter $2" — before a
     row is read.* **So the parameters are built beside the clause that uses
     them, which is also the only way the numbering cannot drift.** */
  const params: unknown[] = [rooms];
  let mine = ``;
  if (lens === "following") { params.push(follows); mine = ` and m.label = any($${params.length}::text[])`; }
  params.push(limit);
  return shape(await sql<Record<string, unknown>>(
    `select ${COLUMNS} ${FROM} where ${READABLE}${mine} order by ${order} limit $${params.length}::int`,
    params));
}

/** the replies under the posts being rendered, and no others */
export async function repliesFromDb(ids: string[]): Promise<Post[]> {
  if (!ids.length) return [];
  return shape(await sql<Record<string, unknown>>(
    `select ${COLUMNS} ${FROM} where par.label = any($1::text[]) order by p.at asc`, [ids]));
}

/** ⛔ EVERYTHING A VIEWER COULD BE NOTIFIED BY, AND NOTHING ELSE. *Their own
 *  posts carry the likes; a mention is a `post_refs` row with their id.* */
export async function noticeSourceFromDb(viewer: string, since: number): Promise<Post[]> {
  return shape(await sql<Record<string, unknown>>(
    `select ${COLUMNS} ${FROM}
      where p.at >= $2::bigint
        and (m.label = $1::text
             or exists (select 1 from post_refs r join members rm on rm.id = r.member_id
                         where r.post_id = p.id and rm.label = $1::text)
             or p.kind in ('verify', 'offer'))
      order by p.at desc limit 400`, [viewer, since]));
}

/** the hot-brick windows never look further back than their widest one */
export async function sinceFromDb(since: number): Promise<Post[]> {
  return shape(await sql<Record<string, unknown>>(
    `select ${COLUMNS} ${FROM} where p.at >= $1::bigint order by p.at desc limit 2000`, [since]));
}
