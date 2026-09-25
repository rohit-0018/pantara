"use server";
/* ─── ROUND 24 · H3 · “Yes. Build that.” ────────────────────────────────────

   **His words:** *"you come to a consensus you are happy paying x money for x
   bricks."* ⛔ **THE AGREEMENT IS AN ACT, NOT A BUTTON** — it is the moment the
   draft stops being a conversation and becomes jobs other people can take.

   ── THE COMPOSITION IT OBEYS · `notes/cut-sources.md` H3 ② ──────────────────

   > Contra's review step, image opened: **"Both you and Mike are responsible
   > for confirming the terms below are correct."** *Not "confirm" — it names
   > who is bound.* **So this act's own sentence names the issuer**, because
   > from this instant the jobs are theirs to answer for.

   ⛔ **NO MONEY MOVES.** `R26` owns escrow. A posted job STATES its
   consideration and holds nothing, which is exactly what `postBrick` already
   does and what the Workshop already says on the surface.

   ⛔ **AND IT DOES NOT CALL `postBrick`.** *Rule 1: no act calls another act.*
   **It is one transaction with a name of its own** — every job, and the stamp
   that closes the conversation, or nothing.                                  */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { refreshJobs } from "@/lib/db/jobs";
import { refreshMembers } from "@/lib/db/members";
import { refreshProjects } from "@/lib/db/projects";
import { did, refused, type Did, mustBeVerified } from "./_shape";
import type { DraftBrick } from "@/lib/types";

/* ⛔ ROUND 36 · N3 · THE SHAPE IS AN ARGUMENT NOW, AND IT IS STORED. *It lived
   in `MakeDesk.tsx`'s `pick` and died here: the act wrote five independent job
   rows and the pill said "as one block" about a thing that did not exist.*
   **`making.ts` calls this "the decision a person is actually making here" —
   the three shapes are three different graphs and the Studio prices them apart,
   the same five jobs being 31 weeks in sequence and 25 in parallel.**
   ⚑ *It defaults to `parallel` so an older caller keeps working, and the value
   is checked rather than trusted: a shape this product does not have is not a
   shape a member chose.* */
export type Shape = "one" | "sequence" | "parallel";
const SHAPES: Shape[] = ["one", "sequence", "parallel"];

export async function agreeCut(cutId: string, shape: string = "parallel"): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to issue these jobs.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  return tx(async (q) => {
    /* ⛔ THE GUARD IS THE `WHERE`: yours, and not already agreed. A second press
       finds no row and changes nothing, which is the shape of every
       double-submit bug this product could have. */
    const found = await q<{ objective: string; rows: unknown }>(
      `select objective, rows from cuts
        where id = $1::uuid and member_id = $2::uuid and agreed_at is null`,
      [cutId, who.id]);
    if (!found.length) return refused("That is not a draft of yours, or you have already agreed it.", "not-yours");

    const rows = (typeof found[0].rows === "string" ? JSON.parse(found[0].rows) : found[0].rows) as DraftBrick[];
    if (!rows.length) return refused("There are no jobs left in that cut to agree to.", "refused");

    const at = Date.now();
    const made: string[] = [];
    /* ⛔ ROUND 36 · N4 · THE ORDER THE MEMBER CHOSE IS WRITTEN, NOT DISCARDED.
       *`shapes()` builds three genuinely different graphs and `depthOf` prices
       the time off them — the Studio quotes 31 weeks in sequence against 25 in
       parallel — and this act wrote fifteen columns with `dependsOn` in scope
       and unwritten, while `db/jobs.ts` stamped `[]` on the way back.* **So the
       figure a member was shown was a figure about an ordering the record did
       not keep.**
       ⚑ **THE DRAFT SPEAKS IN `seq`, THE RECORD SPEAKS IN LABELS**, and a label
       is only known once its row is written — so the map is filled as we go and
       a dependency on a row that was skipped is dropped rather than dangling. */
    const labelBySeq = new Map<number, string>();

    /* ⛔ THE PROJECT, FIRST AND IN THE SAME TRANSACTION. *A partial project is
       not a thing a member can mean — the project, its shape and all of its
       jobs move together or none of them do.* ⚑ **`BL-` keeps the label shape
       `/block/[id]` and every reader already expects.** */
    const kept: Shape = (SHAPES as string[]).includes(shape) ? shape as Shape : "parallel";
    const project = await q<{ id: string; label: string }>(
      `insert into projects (id, label, owner, objective, shape, created_at)
       select $1::uuid,
              'BL-' || lpad((coalesce(max(substring(p.label from '[0-9]+$')::int), 99) + 7)::text, 4, '0'),
              $2::uuid, $3::text, $4::text, $5::bigint
         from projects p
        where p.label like 'BL-%'
       returning id::text as id, label`,
      [uuidv7(at), who.id, found[0].objective, kept, at]);
    if (!project.length) return refused("The record refused the project — nothing was posted.", "refused");
    for (const r of rows) {
      /* ⛔ A GAP ROW IS NOT POSTED. *The Analyst wrote it because no registry
         type fits; posting it would put a job on the Market that nobody can
         price and nobody can match.* **It stays in the conversation.** */
      if (r.gap) continue;
      /* ⛔ ONE · nothing waits on anything: it is a single job by construction.
         SEQUENCE · a straight chain, every job on the one before it — the
         ordering the member picked, not the one the Analyst drafted.
         PARALLEL · the drafted dependencies and nothing invented on top.
         ⚑ *These three lines are `making.ts`'s `shapes()` read back out of the
         choice: the same rule, applied to rows that now have names.* */
      const waitsOn: string[] =
        kept === "one" ? []
        : kept === "sequence" ? (made.length ? [made[made.length - 1]] : [])
        : r.dependsOn.map((d) => labelBySeq.get(d)).filter((x): x is string => !!x);
      const wrote = await q<{ label: string }>(
        `insert into jobs (id, label, issuer, state, domain, type_code, title, brief,
                           price, timing, upfront, deadline, posted_at, moved_at, transferable, block,
                           depends_on)
         select $1::uuid,
                $2::text || '-' || lpad((coalesce(max(substring(j.label from '[0-9]+$')::int), 94) + 7)::text, 4, '0'),
                $3::uuid, 'open', $2::text, $4::text, $5::text, $6::text,
                $7::bigint, $8::text, $9::double precision, $10::bigint, $11::bigint, $11::bigint, false,
                $12::uuid, $13::text[]
           from jobs j
          where j.label like $2::text || '-%'
         returning label`,
        [uuidv7(at + made.length), r.domain, who.id, r.typeCode, r.title,
         `Agreed from a cut of "${found[0].objective}".`,
         Math.max(0, Math.round(r.openingPrice || 0)), r.timing ?? "on-confirmation",
         Number(r.upfront ?? 0), at + 21 * 86_400_000, at, project[0].id, waitsOn]);
      if (!wrote.length) return refused("The record refused one of the jobs — nothing was posted.", "refused");
      made.push(wrote[0].label);
      labelBySeq.set(r.seq, wrote[0].label);
    }

    await q(`update cuts set agreed_at = $1::bigint, moved_at = $1::bigint where id = $2::uuid`, [at, cutId]);
    refreshJobs();
    /* ⛔ ROUND 37 · N3 · AND THE MEMBER'S OWN STANDING IN THE CENSUSES. *This
       act is one of the real events that puts a member into `ACTIVE` — so the
       population that ten call sites count has changed, and an overlay nobody
       refreshes is a write nobody can see.* ⛑ **Driven: without this the census
       moved on the NEXT member's page load, and `npm run counted` reported the
       change against the wrong person.** */
    refreshMembers();
    refreshProjects();
    /* ⛔ AND THE SENTENCE SAYS ONLY WHAT IS TRUE. *It said "as one block" about
       a thing that did not exist; there IS one now, and it is named.* */
    return did(
      `Agreed — ${made.length} ${made.length === 1 ? "job is" : "jobs are"} on the Market as ${project[0].label}, issued by @${who.handle}, and they are yours to answer for.`,
      `projects[${project[0].label}] jobs[${made.join(" ")}]`,
      { jobs: made, project: project[0].label, shape: kept },
      `/block/${project[0].label}`);
  });
}
