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
import { likePost } from "@/server/acts/likePost";
import { statusOf } from "@/server/acts/_shape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ⛔ ROUND 23 · G1 · THE ROUTE IS A CALLER NOW. The statement, the guard, the
   transaction and the refusal all live in `src/server/acts/likePost.ts` — one
   seam, and exactly one way to write anything. */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "unreadable" }, { status: 400 }); }
  const label = String(b.post ?? "");
  if (!label) return NextResponse.json({ error: "no post named" }, { status: 400 });

  const out = await likePost(label);
  if (!out.ok) return NextResponse.json({ error: out.says }, { status: statusOf(out.why) });
  /* the act returns what the surface should now show: the count, and whether
     this member is among it. */
  return NextResponse.json(out.shows);
}
