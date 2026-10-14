"use server";
/* ─── ROUND 27 · K2 · “This is how I think it should end.” ──────────────────

   > # ⛔ **DRIVEN BEFORE THE ROW: `disputeJob` runs ONE statement — a state change — and `refund` is a settlement kind NO ACT WRITES.**
   > *`lib/seed.ts:1386` is the only line in the tree that has ever produced
   > one.* **With real money that is a buyer whose funds sit still, with no
   > mechanism to return them and no authority named to decide.**

   ⛔ **THE AUTHORITY IS A PARAMETER AND IT IS EMPTY** — `lib/money/resolve.ts`
   carries the ruling and the hole. *The one authority that exists is both
   parties agreeing, which appoints nobody: the money moves because the two
   people whose money it is have said the same thing about it.*

   ⚑ **SO THIS ACT SAYS A THING; IT DOES NOT DECIDE ONE.** *The member's
   sentence is a row in `resolutions`. When the other party's row says the same,
   the same transaction writes the settlement — because a resolution that lands
   and a movement that does not is money that has been agreed and has not
   moved.* **That is rule 1's allowance used exactly as `tickJob` uses it, and
   the two acts are the same shape for the same reason.**

   ⛔ **WHICH SIDE YOU ARE ON IS READ FROM THE JOB, NEVER PASSED IN.** *A `by`
   parameter would be an impersonation hole with a friendly signature* — rule 2,
   and `npm run acts` checks it rather than taking this comment's word.

   ⛔ **AND A PARTIAL RESOLUTION WRITES TWO ROWS, NOT ONE ADJUSTED FIGURE.**
   *The row's own requirement. An adjusted figure is a number somebody changed;
   two rows are two movements, each with a direction, an amount and a cause.*  */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { refreshJobs } from "@/lib/db/jobs";
import { refreshSettlements } from "@/lib/db/settled";
import { uuidv7 } from "@/lib/db/uuid";
import { agreed, OUTCOME, type Outcome } from "@/lib/money/resolve";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function sayHowItEnds(code: string, outcome: string, backGbp: number, why: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nothing to say.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const said = String(outcome ?? "") as Outcome;
  if (!OUTCOME[said]) return refused("Back to the issuer, on to the holder, or split it. Nothing else is an ending.", "refused");
  const back = Math.max(0, Math.round(Number(backGbp) || 0));
  const note = String(why ?? "").trim();
  /* ⛔ A CAUSE IS REQUIRED AND THE TABLE SAYS SO. *§M5: "a release with no cause
     is a number that appeared." A row a MEMBER causes may not be the first
     without one.* */
  if (note.length < 4) return refused("Say why in a line. Every row that moves money on this platform carries its cause.", "refused");

  const out = await tx(async (q) => {
    const at = Date.now();
    /* ⛔ ONE STATEMENT, AND THE GUARD IS ITS `where`. *Only a party to a
       disputed job, and only while it is disputed.* ⚑ `on conflict … do update`
       is a member changing their mind, not a second row — the primary key is
       `(job, said_by)` and that is the rule. */
    const mine = await q<{ said_by: string }>(
      `insert into resolutions (job, said_by, outcome, back_gbp, why, at)
       select j.label,
              case when j.issuer = $1 then 'issuer-side' else 'holder-side' end,
              $2::text, $3::bigint, $4::text, $5::bigint
         from jobs j
        where j.label = $6 and j.state = 'disputed'
          and ($1 in (j.issuer, j.holder))
       on conflict (job, said_by) do update
          set outcome = excluded.outcome, back_gbp = excluded.back_gbp,
              why = excluded.why, at = excluded.at
       returning said_by`,
      [who.id, said, back, note, at, code]);

    if (!mine.length) return null;

    /* ⛔ AND WHETHER THE OTHER SIDE HAS SAID THE SAME THING. *Two rows, one per
       side, and `agreed()` is the one place that decides what "the same" means
       — a split only agrees with a split at the same figure.* */
    const both = await q<{ said_by: string; outcome: string; back_gbp: string }>(
      `select said_by, outcome, back_gbp::text from resolutions where job = $1`, [code]);
    const side = (s: string) => {
      const r = both.find((x) => x.said_by === s);
      return r ? { outcome: r.outcome as Outcome, back: Number(r.back_gbp) } : null;
    };
    const deal = agreed(side("issuer-side"), side("holder-side"));
    if (!deal) return { side: mine[0].said_by, moved: 0, rows: 0 };

    /* ⛔ THE MONEY, AND IT IS THE SAME TRANSACTION AS THE AGREEMENT. */
    const job = await q<{ label: string; issuer: string; holder: string | null; price: string }>(
      `select label, issuer, holder, price::text from jobs where label = $1`, [code]);
    const j = job[0];
    if (!j || !j.holder) return { side: mine[0].said_by, moved: 0, rows: 0 };
    const price = Number(j.price) || 0;
    const toIssuer = deal.outcome === "issuer" ? price : deal.outcome === "split" ? Math.min(price, deal.back) : 0;
    const toHolder = price - toIssuer;

    /* ⛔ TWO ROWS FOR A SPLIT. *Never one row with an adjusted figure.* ⚑ And a
       zero-value leg is not written: a movement of nothing did not happen. */
    const legs: [string, string, string, number][] = [];
    if (toIssuer > 0) legs.push(["refund", j.issuer, j.issuer, toIssuer]);
    if (toHolder > 0) legs.push(["release", j.issuer, j.holder, toHolder]);
    for (let i = 0; i < legs.length; i++) {
      const [kind, from, to, gbp] = legs[i];
      await q(
        `insert into settlements (id, job, kind, cause, decided_by, from_h, to_h, part, gbp, at)
         values ($1::uuid, $2::text, $3::text, $4::text, 'both', $5::text, $6::text, 0, $7::bigint, $8::bigint)`,
        /* ⛔ `at + i`, NOT `legs.indexOf(...)`. *The first draft looked the leg
           up in the array it was already iterating, with a fresh tuple literal
           — `indexOf` compares by reference, so it returned -1 every time and
           both legs of a split would have been minted from one timestamp.*
           **A uuidv7 is time-ordered, and two rows from one millisecond is an
           order nobody can reproduce.** */
        [uuidv7(at + i), code, kind, note, from, to, gbp, at]);
    }

    /* ⛔ AND THE JOB LEAVES `disputed`. *A dispute that is resolved and still
       reads as disputed is the state machine disagreeing with the money.* */
    await q(`update jobs set state = $1, moved_at = $2 where label = $3 and state = 'disputed'`,
      [toHolder > 0 ? "settled" : "returned", at, code]);

    return { side: mine[0].said_by, moved: toIssuer + toHolder, rows: legs.length };
  });

  if (!out)
    return refused("Only the two parties to a disputed job may say how it ends, and only while it is disputed.", "not-yours");

  refreshJobs();
  refreshSettlements();

  if (!out.rows)
    return did(
      `Said. Nothing moves until the other side says the same — ${OUTCOME[said].name.toLowerCase()}.`,
      `resolutions[${code}]`, { code, outcome: said, agreed: false }, `/brick/${code}`);

  return did(
    `Agreed, and the money moved in ${out.rows} ${out.rows === 1 ? "row" : "rows"}.`,
    `settlements[${code}]`, { code, outcome: said, agreed: true, rows: out.rows, moved: out.moved }, `/brick/${code}`);
}
