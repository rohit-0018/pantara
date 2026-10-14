"use server";
/* ─── ROUND 23 · G5 · “I am posting this job.” ──────────────────────────────

   ⛔ **THE CENTRAL ACT OF THIS ENTIRE PRODUCT WAS `onClick={() =>
   setPosted(true)}`.** *`MakeDesk.tsx:412` — a boolean. Driven for the brief:
   pressing it left `localStorage` at zero keys, the desk collapsed into a green
   "Posted —" pill, and after a reload the pill was gone.* **Nothing was
   written, nothing reached the market, nobody was told.**

   ⛔ **THE CODE IS MINTED INSIDE THE STATEMENT, FROM THE TABLE'S OWN MAX.**
   *`PR-0346` is the key everything points at, and two members posting in the
   same second must not be able to mint the same one.* **`max(the numeric tail)
   + 7` in the same insert is the database deciding, and the unique index is
   there if it is ever wrong.** ⚑ *Seven is the record's own step — `seed.ts`'s
   `nextCode` counts by sevens — so a posted code sits in the same series as
   every other.*

   ⚑ **NO MONEY MOVES.** `R26` owns escrow. The price is the consideration
   STATED and nothing is held; the Workshop says so beside the control.     */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { refreshJobs } from "@/lib/db/jobs";
import { refreshMembers } from "@/lib/db/members";
import { DOMAINS } from "@/lib/taxonomy";
import { ASSET_LABEL } from "@/lib/types";
import { did, refused, type Did, mustBeVerified } from "./_shape";

import { SURFACE_BY_SLUG } from "@/lib/surfaces";
export async function postBrick(draft: {
  domain: string; typeCode: string; title: string; price: number;
  timing?: string; upfront?: number; days?: number;
  /* ⛔ ROUND 28 · L1 · WHAT IT PAYS IN. *One kind per brick this round — the
     act takes a single `price` and builds a one-part consideration, so a
     multi-kind brick has nowhere to put the second figure.* **Several kinds on
     one brick is the Studio's round.** */
  kind?: string;
}): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to issue it.", "nobody");
  /* ⛔ ROUND 25 · J3 · AND THE ADDRESS HAS TO HAVE BEEN PROVEN. *A check stops
     an act, never a read* — `_shape.ts` carries the one sentence and why it is
     an `if` rather than a fourteenth copy of a `where` clause. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const domain = String(draft.domain ?? "");
  if (!DOMAINS.some((d) => d.id === domain))
    return refused("That is not one of the twelve fields — a job lives in a field the Market filters on.", "refused");
  const title = String(draft.title ?? "").trim();
  if (title.length < 4) return refused("Give it a title somebody could search for.", "refused");

  /* ⛔ ROUND 36 · N3 · AND THE TYPE CODE, WHICH THIS ACT HAS NEVER CHECKED.
     > # ⛔ **THE TWO POSTING PATHS DISAGREED ABOUT GAP ROWS AND THE MARKET GOT THE ANSWER.**
     > *`agreeCut` skips every `gap` row — the Analyst writes one when NO registry
     > type fits, and posting it would put a job on the Market that nobody can
     > price and nobody can match — while the `postBrick` loop posted them, and
     > this act checked the domain, the title, the price and the kind but **never
     > the type code**.*
     ⚑ **The Studio's own two button labels already said different numbers for
     the same draft**, one filtering gaps out and one not. *Now both paths answer
     the same, and the refusal says what the row is.* */
  const typeCode = String(draft.typeCode ?? "");
  if (typeCode.startsWith("GAP."))
    return refused(
      "That row is a gap the Analyst wrote because no registry type fits it. Posting it would put a job on the Market nobody can price and nobody can match — say what the work IS and it becomes a job.",
      "refused");
  /* ⛔ A PRICE OF ZERO IS NOT A MISSING PRICE, AND THE WORKSHOP ALREADY SAYS
     SO: *"N rows have no price, because their type has settled under three
     times. They can still be posted — **the market will price them** — but the
     total above does not include them."* **An act that refused those would be
     refusing what the surface beside it promises.** ⚑ A NEGATIVE price is a
     different thing and it is refused. */
  const price = Math.round(Number(draft.price) || 0);
  if (price < 0) return refused("A price cannot be less than nothing.", "refused");

  /* ⛔ ROUND 28 · L1 · AND WHAT IT IS PAID IN, CHECKED AGAINST THE EIGHT.
     *`ASSET_LABEL` is the list and it is the same one the form draws from, so a
     kind the form cannot offer is a kind this act cannot be told.* ⚑ **The
     member's declared kinds are a DEFAULT and not a gate** — `accept.ts` says
     so itself, and it is the only way a brand-new member posts anything but
     cash. */
  const kind = String(draft.kind ?? "cash");
  if (!(kind in ASSET_LABEL))
    return refused("That is not one of the eight things a job can pay in.", "refused");

  const at = Date.now();
  const id = uuidv7(at);
  const deadline = at + (Math.max(1, Math.round(Number(draft.days) || 21)) * 86_400_000);

  let wrote: { label: string }[] = [];
  try {
    wrote = await sql<{ label: string }>(
      `insert into jobs (id, label, issuer, state, domain, type_code, title, brief,
                         price, timing, upfront, deadline, posted_at, moved_at, transferable, kind)
       select $1::uuid,
              /* ⛔ THE DASH. PR-0346 is the shape every code in this record
                 has, and the first version concatenated PR with 1305 — which
                 also broke the LIKE that finds the max, so the next job in the
                 same field minted the same number and the insert collided.
                 One missing character, two faults.
                 ⚑ And a backtick in a comment inside a template literal ends
                 the literal — round 21 paid for that once in db/posts.ts. */
              $2::text || '-' || lpad((coalesce(max(substring(j.label from '[0-9]+$')::int), 94) + 7)::text, 4, '0'),
              $3::uuid, 'open', $2::text, $4::text, $5::text, $6::text,
              $7::bigint, $8::text, $9::double precision, $10::bigint, $11::bigint, $11::bigint, false, $12::text
         from jobs j
        where j.label like $2::text || '-%'
       returning label`,
      [id, domain, who.id, String(draft.typeCode ?? ""), title,
       /* ⛔ ROUND 29 · N3 · THE ONE NAME, AND THIS SENTENCE ENTERS THE RECORD.
          *It is why `0026_one_name.sql` exists: 197 stored rows already carried
          the old one, and a literal changed here would have left them behind.*
          ⚑ **`SURFACES`'s own name for `/make`, not a second copy of it** — the
          six sites this row repaired were six places that typed it. */
       `Posted from ${SURFACE_BY_SLUG.make?.name ?? "Pantara Studio"} by @${who.handle}.`,
       price, String(draft.timing ?? "on-delivery"), Number(draft.upfront ?? 0), deadline, at, kind]);
  } catch (e) {
    console.error("[pantara] postBrick refused:", e);
    return refused("The record refused it — nothing was posted.", "refused");
  }
  if (!wrote.length) return refused("The record refused it — nothing was posted.", "refused");

  refreshJobs();
  /* ⛔ ROUND 37 · N3 · AND THE MEMBER'S OWN STANDING IN THE CENSUSES. *This
     act is one of the real events that puts a member into `ACTIVE` — so the
     population that ten call sites count has changed, and an overlay nobody
     refreshes is a write nobody can see.* ⛑ **Driven: without this the census
     moved on the NEXT member's page load, and `npm run counted` reported the
     change against the wrong person.** */
  refreshMembers();
  const code = wrote[0].label;
  return did(
    price > 0
      ? `${code} is on the Market, paying in ${ASSET_LABEL[kind as keyof typeof ASSET_LABEL].toLowerCase()}.`
      : `${code} is on the Market, unpriced — the market prices it.`,
    `jobs[${code}]`, { code }, `/brick/${code}`);
}
