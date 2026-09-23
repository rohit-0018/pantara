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
import { sql, tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { CODE_RE, HANDLE_RE, plan, type Known } from "@/lib/mentions";
import { MEMBER_BY_HANDLE } from "@/lib/seed";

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
  const tail = b.deferred ? String(b.deferred).trim() : "";
  /* ⚑ THE DEFERRED HALF IS PART OF THE POST AND NAMES THINGS TOO. A member who
     writes a handle below the fold meant it exactly as much as one who wrote it
     above — the split is a reading decision, not a writing one. One ref row
     serves both halves, because `as_typed` is found wherever it appears. */
  const written = [body, tail].filter(Boolean).join("\n\n");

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
  /* ⛔ ROUND 21 · D6 · THIS LINE WAS `id.slice(0, 8)` AND IT WAS A COLLISION
     WAITING FOR A SECOND POST. A UUIDv7's first eight hex characters are the
     TOP 32 BITS of a 48-bit millisecond stamp — **they change once every 65.5
     seconds** — so any two posts written inside the same minute minted the same
     label and the second was refused by `posts_label_key`.
     ⚑ **`D5`'s own gate could never have seen it: `writes.mjs` posts exactly one
     post per run.** `D6`'s posts two, and got a 500 with nothing in the log but
     a status code — which is why the catch below now says what it caught.
     **The full 48-bit stamp plus four random characters: ordered by time, unique
     inside a millisecond, and still readable.** */
  const label = `p-live-${id.slice(0, 8)}${id.slice(9, 13)}${id.slice(-4)}`;

  /* ─── ROUND 21 · D6 · WHAT THE POST NAMES, RESOLVED AGAINST THE DATABASE ──

     ⛔ **THE TOKENS ARE RESOLVED AGAINST THE IDENTITY TABLES, NOT AGAINST THE
     GENERATED ARRAY** — which is the whole of `D1`'s dividend. A handle becomes
     a member's id and a code becomes a job's id, and `post_refs` will not hold
     a row pointing at neither.

     ⚑ **AND ONE SEAM IS NAMED RATHER THAN HIDDEN: the IDENTITY is a row and the
     CONSENT is still generated.** `D1` moved identity and deliberately no
     attributes, so `mayTagIntoWork` is read from `MEMBER_BY_HANDLE` — the same
     place every other surface reads it today. *Round 22 moves the attributes and
     this line changes with them.*                                            */
  const wantHandles = [...new Set([...written.matchAll(HANDLE_RE)].map((m) => m[1].toLowerCase()))];
  const wantCodes = [...new Set([...written.matchAll(CODE_RE)].map((m) => m[1]))];

  const [mRows, jRows, pRows] = await Promise.all([
    wantHandles.length
      ? sql<{ label: string; id: string }>(`select label, id::text as id from members where label = any($1)`, [wantHandles])
      : Promise.resolve([]),
    wantCodes.length
      ? sql<{ label: string; id: string }>(`select label, id::text as id from jobs where label = any($1)`, [wantCodes])
      : Promise.resolve([]),
    wantCodes.length
      ? sql<{ label: string; id: string }>(`select label, id::text as id from projects where label = any($1)`, [wantCodes])
      : Promise.resolve([]),
  ]);
  const idOf: Record<string, string> = {};
  for (const r of mRows) idOf[`member:${r.label}`] = r.id;
  for (const r of jRows) idOf[`job:${r.label}`] = r.id;
  for (const r of pRows) idOf[`project:${r.label}`] = r.id;

  const known: Known = {
    members: mRows.map((r) => r.label),
    jobs: jRows.map((r) => r.label),
    projects: pRows.map((r) => r.label),
    tagIntoWork: Object.fromEntries(
      mRows.map((r) => [r.label, !!MEMBER_BY_HANDLE[r.label]?.consent.mayTagIntoWork])),
  };
  const named = plan(written, known);

  /* ─── ROUND 21 · D7 · A REPLY IS A POST WITH A PARENT ─────────────────────
     ⛔ **AND IT GOES THROUGH THIS PATH RATHER THAN A SECOND ONE.** A reply is
     already a row in this table — 33 of them in the record, `Post.parent` — so
     a separate endpoint would be a second write path for one kind of row, with
     its own copy of the viewer check, the refusal, the transaction and `D6`'s
     name resolution. *Two write paths is how one of them quietly stops
     resolving names.* **The reply control sends a parent; everything else is
     the same act.** */
  const parentLabel = b.parent ? String(b.parent) : "";
  const parent = parentLabel
    ? (await sql<{ id: string }>(`select id::text as id from posts where label = $1`, [parentLabel]))[0]
    : null;
  if (parentLabel && !parent)
    return NextResponse.json({ error: "the post you are answering is not in the record" }, { status: 404 });

  try {
    const soc = b.audience && b.audience !== "everyone"
      ? (await sql<{ id: string }>(`select id::text as id from societies where label = $1`, [String(b.audience)]))[0]
      : null;
    /* ⛔ THE POST AND WHAT IT NAMES ARE ONE TRANSACTION. A post that saved and
       references that did not is a post whose links silently do not work, and
       nothing on the screen would say so. */
    await tx(async (q) => {
      await q(
        `insert into posts (id, label, author, kind, body, deferred, society, parent, at, house)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,false)`,
        [id, label, who.id, act, body,
         tail || null, soc?.id ?? null, parent?.id ?? null, at]);
      for (const r of named.refs) {
        const target = idOf[`${r.kind}:${r.key}`];
        if (!target) continue;   /* unreachable: `plan` only names what resolved */
        await q(
          `insert into post_refs (post_id, kind, member_id, job_id, project_id, as_typed)
           values ($1,$2,$3,$4,$5,$6)`,
          [id, r.kind,
           r.kind === "member" ? target : null,
           r.kind === "job" ? target : null,
           r.kind === "project" ? target : null,
           r.typed]);
      }
    });
  } catch (e) {
    /* ⛔ THE FAILURE PATH IS PART OF THE ROW. The caller keeps the words; this
       says what happened in one sentence and renders nothing as if it saved.
       ⚑ AND THE SERVER SAYS WHAT IT WAS. `D6`'s gate hit a 500 here and the
       only evidence anywhere was the status code — a refusal that tells the
       member one sentence must tell the log the reason, or the next one costs
       an hour. */
    console.error("[pantara] /api/post refused a write:", e);
    return NextResponse.json({ error: "the record refused it — nothing was written" }, { status: 500 });
  }

  /* ⚑ THE ANSWER CARRIES WHAT WAS STORED AND WHAT STAYED AS WORDS. The
     composer says both before the press and the written card says both after
     it, from this — one rule, two readers, no chance of disagreeing. */
  return NextResponse.json({ id: label, at, author: who.handle, refs: named.refs, words: named.words });
}
