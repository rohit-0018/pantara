/* ─── ROUND 21 · D7 · A LIKE LEAVES THE BROWSER ─────────────────────────────

   ⛔ **THE HANDLER WAS `setLiked((l) => !l)` AND THE FIGURE BESIDE IT WAS
   `p.post.likes.length + (liked && !p.liked ? 1 : 0)`** — *an optimistic number
   with nothing behind it.* **This repo has already killed one figure for being
   arithmetic wearing a measurement's clothes** (round three, "seen": replies ×
   37 + likes × 11 + 42). *A product whose moat is trust does not ship a count
   it cannot name the rows behind.*

   ⚑ **THE ANSWER IS THE COUNT OF ROWS, NOT A DELTA.** The caller draws what
   comes back rather than adding one to what it had — so two members pressing at
   the same moment converge instead of disagreeing, and a press that failed
   cannot leave a number on screen that no row supports.

   ⛔ **AND IT IS A TOGGLE IN ONE TRANSACTION.** *One member counts once however
   many times they press it* — `types.ts` has said so in a comment since round
   one and `post_likes_pair` is the first thing that enforces it.           */
import { NextResponse } from "next/server";
import { sql, tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const who = await viewer();
  if (!who) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "unreadable" }, { status: 400 }); }
  const label = String(b.post ?? "");
  if (!label) return NextResponse.json({ error: "no post named" }, { status: 400 });

  const post = (await sql<{ id: string }>(`select id::text as id from posts where label = $1`, [label]))[0];
  /* ⛔ A POST THAT IS NOT IN THE TABLE IS NOT A POST TO LIKE. `/wire` falls back
     to the generated array when the database is unreachable, so this is a state
     a member can actually reach — and a 404 that says which row is missing
     beats a foreign-key error the caller cannot read. */
  if (!post) return NextResponse.json({ error: "that post is not in the record" }, { status: 404 });

  try {
    const liked = await tx(async (q) => {
      const had = await q<{ n: number }>(
        `select count(*)::int as n from post_likes where post_id = $1 and member_id = $2`,
        [post.id, who.id]);
      if (had[0].n) {
        await q(`delete from post_likes where post_id = $1 and member_id = $2`, [post.id, who.id]);
        return false;
      }
      await q(`insert into post_likes (post_id, member_id) values ($1,$2)`, [post.id, who.id]);
      return true;
    });
    const rows = await sql<{ n: number }>(
      `select count(*)::int as n from post_likes where post_id = $1`, [post.id]);
    return NextResponse.json({ liked, count: rows[0].n });
  } catch (e) {
    console.error("[pantara] /api/like refused a write:", e);
    return NextResponse.json({ error: "the record refused it — nothing changed" }, { status: 500 });
  }
}
