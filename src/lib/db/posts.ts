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

/** the feed, ordered as the array is — newest first. */
export async function postsFromDb(): Promise<Post[]> {
  const rows = await sql<Record<string, unknown>>(`
    select p.label                             as id,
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
               where r.post_id = p.id), '[]') as refs
      from posts p
      join members  m   on m.id  = p.author
 left join jobs     j   on j.id  = p.brick
 left join projects b   on b.id  = p.block
 left join ventures v   on v.id  = p.venture
 left join members  pm  on pm.id = p.person
 left join posts    par on par.id = p.parent
 left join societies s  on s.id  = p.society
     order by p.at desc`);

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
