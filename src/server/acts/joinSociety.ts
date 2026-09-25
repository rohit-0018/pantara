"use server";
/* ─── ROUND 28 · L2 · “I am joining this room.” ─────────────────────────────

   > # ⛔ **THE CONTROL WAS AN `ActBtn` WITH `records=` AND NO `act`.** *`society/[id]/page.tsx:219` — it declared what it WOULD record and recorded nothing.*
   > **And it could not have: the `societies` table was `id` and `label`, so no
   > act could check a bar.**

   ⛔ **THE BAR IS CHECKED SERVER-SIDE, AND `lib/bar.ts` IS THE ONE PLACE IT
   LIVES.** *The page computes the same clauses from the same function — the
   moment a join writes a row, a bar the surface computes and a bar the server
   checks are two bars.*

   ⚑ **AND THE TWO GUARDS A `where` CAN HOLD ARE IN THE `where`:** *the cap, and
   not being in already.* **The bar itself is five clauses over standing,
   domains worked, capital band and entity kind — a `where` that computed those
   would be a `where` with a subquery per clause, and the refusal has to name
   which one failed anyway.**

   ⛔ **`Infinity` IS "NO CAP", AND IT IS HIS RULING.** *"Some societies should
   not have a cap on members, there can be unlimited members in each society."*
   **The table holds `null`; the boundary turns it into a number every `<` this
   product already writes compares correctly.**                             */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshSocieties } from "@/lib/db/societies";
import { refreshMembers } from "@/lib/db/members";
import { SOCIETIES, MEMBERSHIPS } from "@/lib/seed";
import { joinRefusal } from "@/lib/bar";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function joinSociety(id: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to add.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const s = SOCIETIES.find((x) => x.id === String(id ?? ""));
  if (!s) return refused("There is no room by that name.", "not-here");

  const already = MEMBERSHIPS.some((m) => m.society === s.id && m.handle === who.handle);
  const inIt = MEMBERSHIPS.filter((m) => m.society === s.id).length;
  const no = joinRefusal(who.handle, s, already, inIt);
  if (no) return refused(no, already ? "refused" : "not-yours");

  const at = Date.now();
  const wrote = await sql<{ role: string }>(
    `insert into society_members (society_id, member_id, role, since)
     select s.id, $1::uuid, 'member', $2::bigint
       from societies s
      where s.label = $3::text
        and s.route = 'bar'
        /* ⛔ THE CAP, AS A WHERE CLAUSE. A null cap is no cap, and a
           comparison with null is null — which is why the OR is here rather
           than a coalesce to some large number pretending to be infinity.
           ⚑ AND NO BACKTICK IN THIS COMMENT: it sits inside a template
           literal, and one backtick ends the literal. CLAUDE.md names it and
           db/posts.ts paid for it in round 21. */
        and (s.cap is null or (select count(*) from society_members x where x.society_id = s.id) < s.cap)
     on conflict (society_id, member_id) do nothing
     returning role`,
    [who.id, at, s.id]);

  if (!wrote.length)
    return refused("The room did not take it — its door or its cap moved while you were reading.", "refused");

  refreshSocieties();

  /* ⛔ ROUND 37 · N3 · AND THE MEMBER'S OWN STANDING IN THE CENSUSES. *This

     act is one of the real events that puts a member into `ACTIVE` — so the

     population that ten call sites count has changed, and an overlay nobody

     refreshes is a write nobody can see.* ⛑ **Driven: without this the census

     moved on the NEXT member's page load, and `npm run counted` reported the

     change against the wrong person.** */

  refreshMembers();

  return did(`You are in ${s.name}. The roster says so, and it will tomorrow.`,
    `society_members[${s.id}/${who.handle}]`, { society: s.id }, `/society/${s.id}`);
}
