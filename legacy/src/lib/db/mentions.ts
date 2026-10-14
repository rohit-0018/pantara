/* ─── ROUND 21 · D6 · READING A REFERENCE FROM THE OTHER END ────────────────

   ⛔ **THE POINT OF A REFERENCE IS THAT IT RESOLVES BOTH WAYS.** The feed reads
   *what this post names*; this reads *what names this member* — the same rows,
   entered from the other side, which is the half that makes it interoperable
   rather than decorative. *His words: "if i tag someone on the wire it can work
   smoothly along side the clerk and all other functionalities in the app."*

   ⛔ **AND IT IS THE PUBLIC POSTS ONLY, WHICH IS A VISIBILITY DECISION AND NOT
   A DETAIL.** A post written into a room is readable by that room. Listing it
   on a member's record — a page a stranger can open — would take a scoped row
   and publish it. `D2` says it in one line: *a foreign key answers does this
   thing exist, it does not answer may this viewer see it.* **`p.society is
   null` is the sentinel `D3` established: the absence of a room IS "everyone".*/
import { sql } from "./pg";

export interface NamedIn { post: string; author: string; body: string; at: number }

/** public posts that name this member, newest first. */
export async function namedIn(handle: string, limit = 6): Promise<NamedIn[]> {
  const rows = await sql<Record<string, unknown>>(
    `select p.label as post, m.label as author, p.body, p.at
       from post_refs r
       join posts   p on p.id = r.post_id
       join members m on m.id = p.author
       join members t on t.id = r.member_id
      where t.label = $1 and p.society is null
      order by p.at desc
      limit $2`, [handle, limit]);
  return rows.map((r) => ({
    post: String(r.post), author: String(r.author), body: String(r.body), at: Number(r.at),
  }));
}
