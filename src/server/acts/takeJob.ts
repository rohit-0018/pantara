"use server";
/* ─── ROUND 23 · G3 · “I take this job.” ────────────────────────────────────

   ⛔ **THE GUARD IS THE `WHERE` AND THERE IS NO `if` ABOVE IT.** *Only an OPEN
   job · that nobody holds · that you did not issue.* **Each of those is a
   clause, so a second caller cannot bypass one** — and a member who is not
   entitled does not get a refusal from the application, they get zero rows.

   ⚑ **`state = 'open'` IS NOT DECORATION.** A job already held would otherwise
   change hands silently on a double press, which is the shape of every
   race-condition bug this product could have.                              */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshJobs } from "@/lib/db/jobs";
import { refreshMembers } from "@/lib/db/members";
import { did, refused, type Did, mustBeVerified, isReal, noCounterparty } from "./_shape";

export async function takeJob(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to hold it.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const moved = await sql<{ label: string }>(
    `update jobs set holder = $1, state = 'held', moved_at = $2
      where jobs.label = $3 and jobs.state = 'open' and jobs.holder is null and jobs.issuer <> $1
        -- ⛔ ROUND 37 · N1 · AND SOMEBODY CAN ANSWER FOR THE OTHER SIDE.
        -- The launch blocker: 41 of the 76 open jobs are takeable by a member
        -- who joined this morning, and the accounts issuing them have no
        -- credentials row, so they can never tick. A job taken from one reaches
        -- delivered and stops there for ever.
        -- ⛔ It is a clause and not a check above the statement, because the
        -- refusal has to hold on a path that rendered no screen and read no
        -- cache. _shape.ts carries the reasoning.
        and ${isReal("jobs.issuer")}
        -- ⛔ ROUND 36 · N4 · AND NOTHING IT WAITS ON IS STILL OPEN. A FIFTH
        -- CLAUSE, not a check above the statement: the four above it are what
        -- stop a second caller, and a rule enforced anywhere else is a rule a
        -- second caller walks past.
        -- ⚑ settled and verified is blocks.ts's isClosed, to the word — the act
        -- and the eleven surfaces that draw this rule must not disagree about
        -- what closed means.
        -- ⚑ A code this store has never been told about is treated as
        -- satisfied, exactly as readiness() does: a dependency on an unknown
        -- job is not evidence that the work is blocked.
        and not exists (
          select 1 from jobs n
           where n.label = any (jobs.depends_on)
             and n.state not in ('settled', 'verified'))
      returning jobs.label`,
    [who.id, Date.now(), code]);

  if (!moved.length) {
    /* ⛔ `G11`, AND THE ROW ASKS FOR IT BY NAME: A REFUSAL SAYS WHAT WOULD MAKE
       IT PASS. *Read AFTER the guard has already refused, so it cannot widen
       what the guard allows — it only explains the refusal the `where` made.*
       ⚑ **AND IT IS ASKED ONLY OF THE JOB THAT WAS ACTUALLY REFUSED**, so the
       common refusals — not open, already held, yours — cost nothing. */
    const blocking = await sql<{ label: string; state: string }>(
      `select n.label, n.state from jobs j
         join jobs n on n.label = any (j.depends_on)
        where j.label = $1 and n.state not in ('settled', 'verified')
        order by n.label`, [code]);
    if (blocking.length) {
      const names = blocking.map((b) => b.label);
      const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
      const one = names.length === 1;
      /* ⛔ THE WHOLE OF `G11` IS IN `says`, AND THE THIRD ARGUMENT IS AN `href`.
         *Driven while writing this: the first version passed the "what would
         make it pass" sentence as the third argument, which `_shape.ts` spends
         on `Did.href` — a paragraph in a link.* **The link is the job that is
         in the way, which is the screen a member would actually go to.** */
      return refused(
        `Not yet — this one waits on ${one ? "" : "all of "}${list}, and ${one ? "it is" : "they are"} not finished. `
        + `${one ? "It has" : "They have"} to be delivered and ticked by both sides; the moment ${one ? "it is" : "they are"}, this job is yours to take and nobody has to let you have it.`,
        "not-yet",
        `/brick/${names[0]}`);
    }
    /* ⛔ AND WHICH OF THE FIVE CLAUSES REFUSED IT, WHERE THE ANSWER IS THE ONE
       A MEMBER CANNOT POSSIBLY GUESS. *"It is not open, or somebody already
       holds it, or it is yours" is a true sentence and a useless one when the
       real answer is that nobody can answer for the other side.* ⚑ **Read after
       the guard, so it explains the refusal rather than widening it.** */
    /* ⛔ AND IT ASKS ONLY THE TABLE THAT KNOWS. *The first version joined
       `members` for a handle it never used and named the column `m.handle` —
       `members` keys on `label`, so the statement threw, the action returned no
       pill at all, and the gate read the silence as a refusal.* **A join that
       carries nothing is a join that can only cost you.** */
    const ghost = await sql<{ label: string }>(
      `select j.label from jobs j
        where j.label = $1 and not ${isReal("j.issuer")}`, [code]);
    if (ghost.length) return refused(
      noCounterparty(
        "taking it",
        "Every job on the Market that a person can actually answer for is still open to you — and if you posted this one, it is yours to re-scope."),
      "not-here");
    return refused(
      "It is not open, or somebody already holds it, or it is yours — a job you issued is not a job you can take.",
      "not-yours");
  }
  /* ⛔ STEP ⑤: the next read sees it. A write nobody can see is a leak. */
  refreshJobs();
  /* ⛔ ROUND 37 · N3 · AND THE MEMBER'S OWN STANDING IN THE CENSUSES. *This
     act is one of the real events that puts a member into `ACTIVE` — so the
     population that ten call sites count has changed, and an overlay nobody
     refreshes is a write nobody can see.* ⛑ **Driven: without this the census
     moved on the NEXT member's page load, and `npm run counted` reported the
     change against the wrong person.** */
  refreshMembers();
  return did("Taken — the clock is running.", `jobs.holder[${code}]`, { code, state: "held" }, `/brick/${code}`);
}
