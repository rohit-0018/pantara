/* ─── ROUND 21 · D5 · THE WIRE SAVES — TWO ACTS, NOT SIX ────────────────────

   ⛔ **`say` AND `ask` ARE A MEMBER SPEAKING. `cut`, `quote`, `offer` AND
   `verify` CHANGE THE STATE OF SOMEBODY ELSE'S WORK** — *`verify` is half of
   what closes a job and releases money.* **Revision 1 of this round made all
   six real writes and contained no permission model, which means any member
   could stamp any job's approval.** *Those four go to round 23, with the
   permission model, where they belong.*

   ⚑ **AND THE REFUSAL IS EXPLICIT RATHER THAN A MISSING CASE.** A request for
   one of the four returns 403 and says which round owns it — *a write path
   that silently ignores an act is how an act comes back as a bug report.*

   ⛔ **THE VIEWER IS THE AUTHOR, AND IT IS NOT `ME`.** `D4` made the viewer
   request-scoped; this is the first write that depends on it. A post attributed
   to the record's protagonist rather than to whoever pressed the button would
   be `D4` undone on the one surface that proves it.                        */
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SPEAKS = new Set(["say", "ask"]);

/** UUIDv7 — the same layout the seeder mints, and for the same reason: a
 *  time-ordered id whose order is the record's. */
function uuidv7(ms: number) {
  const t = BigInt(ms).toString(16).padStart(12, "0");
  const r = randomUUID().replace(/-/g, "");
  const hex = t + "7" + r.slice(13, 16) + ((parseInt(r[16], 16) & 0x3 | 0x8).toString(16)) + r.slice(17);
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20,32)}`;
}

export async function POST(req: Request) {
  const who = await viewer();
  if (!who) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "unreadable" }, { status: 400 }); }

  const act = String(b.act ?? "");
  const body = String(b.body ?? "").trim();
  if (!body) return NextResponse.json({ error: "nothing to post" }, { status: 400 });

  if (!SPEAKS.has(act))
    return NextResponse.json({
      error: `“${act}” changes somebody else's work and needs a permission model. Round 23 owns it.`,
    }, { status: 403 });

  /* ⚑ THE TIMESTAMP IS THE WALL CLOCK AND THAT IS DELIBERATE — a post written
     now is a fact about now. `D8` is where the pinned clock retires; this row
     is where the first row that disagrees with it arrives, and `WireClock`
     reads the true age rather than counting forward from the pin. */
  const at = Date.now();
  const id = uuidv7(at);
  const label = `p-live-${id.slice(0, 8)}`;

  try {
    const soc = b.audience && b.audience !== "everyone"
      ? (await sql<{ id: string }>(`select id::text as id from societies where label = $1`, [String(b.audience)]))[0]
      : null;
    await sql(
      `insert into posts (id, label, author, kind, body, deferred, society, at, house)
       values ($1,$2,$3,$4,$5,$6,$7,$8,false)`,
      [id, label, who.id, act, body,
       b.deferred ? String(b.deferred).trim() || null : null,
       soc?.id ?? null, at]);
  } catch (e) {
    /* ⛔ THE FAILURE PATH IS PART OF THE ROW. The caller keeps the words; this
       says what happened in one sentence and renders nothing as if it saved. */
    return NextResponse.json({ error: "the record refused it — nothing was written" }, { status: 500 });
  }

  return NextResponse.json({ id: label, at, author: who.handle });
}
