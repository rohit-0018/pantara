"use server";
/* ─── ROUND 36 · N6 · THE LIBRARY GROWS ─────────────────────────────────────

   ⛔ **HIS RULING, THIRD CONSEQUENCE, CARRIED IN THE MIGRATION SINCE ROUND 24:**
   > **"A TEMPLATE IS A ROW, NOT A FILE. Operators write them up, they grow with
   > the record, and the day a human corrects a model's cut, that correction
   > becomes a template."**

   ⛔ **AND THE FLYWHEEL HAD NEVER TURNED ONCE.** *`templates` carries a `source`
   — `platform` or a handle — and every row said `platform`. `refreshTemplates`
   was exported and called by nobody. The only `insert into templates` in the
   repository was a seed script.*

   ⚑ **SO THE TRADE IS WRITTEN UP FROM A CUT THAT EXISTS, AND THAT IS THE WHOLE
   DESIGN.** *A form asking a member for a label, a domain, a term list and a
   row set is a form nobody fills in — and every one of those fields is already
   sitting in a cut they have just built and corrected.* **The member's decision
   is "this one was right, let the next person have it"; everything else is read
   off the conversation.**

   ⛔ **THERE IS NO OPERATOR ROLE AND THIS DOES NOT INVENT ONE.** *`templates.
   source` says a handle is enough, and the row's own trap says not to.* **Any
   verified member may write up a trade they built.**

   ⚑ **AND ITS NAME IS A SENTENCE A MEMBER WOULD SAY, WHICH `npm run acts` RULE
   5 INSISTED ON.** *It was `writeUpATrade` and the gate was right: a `write…`
   act reads as a statement about a table. `cutter.ts` already has the phrase —
   "the fallback teaches the library" — and that is the thing being done.*

   ⛒ **AND A BAD TEMPLATE IS WORSE THAN NO TEMPLATE, BECAUSE IT IS
   DETERMINISTIC.** *So a row whose `typeCode` the 44-code registry does not
   hold is refused here, not dropped quietly — `starters.ts` says the same thing
   from the other side, and it is `F5` once more.*                           */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { refreshTemplates } from "@/lib/db/templates";
import { termsOf } from "@/lib/cut/cutter";
import { titleOf } from "@/lib/making";
import { TYPE_BY_CODE } from "@/lib/taxonomy";
import { did, refused, type Did, mustBeVerified } from "./_shape";
import type { DraftBrick } from "@/lib/types";

/* ⛔ BELOW EVERY TEMPLATE PANTARA WROTE, AND THAT IS NOT MODESTY. *The five
   platform trades carry 0.42 to 0.72 — figures argued over a record of finished
   work.* **A trade one person wrote up once, from one conversation, has not
   earned any of those**, and `fits()` sorts on the number of terms matched
   FIRST, so a member's trade still wins where it is genuinely the closer
   subject. The confidence only settles a tie, which is exactly what it is for. */
const FIRST_TIME = 0.35;

export async function teachTheLibrary(cutId: string, said = ""): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is nobody to write it up.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  return tx(async (q) => {
    /* ⛔ THE GUARD IS THE `WHERE`: a cut of yours, with rows in it. */
    const found = await q<{ objective: string; rows: unknown }>(
      `select objective, rows from cuts where id = $1::uuid and member_id = $2::uuid`,
      [cutId, who.id]);
    if (!found.length) return refused("That is not a cut of yours.", "not-yours");

    const rows = (typeof found[0].rows === "string" ? JSON.parse(found[0].rows) : found[0].rows) as DraftBrick[];
    const keep = rows.filter((r) => !r.gap);
    if (!keep.length) return refused("There is nothing in that cut to write up.", "refused");

    const stray = keep.filter((r) => !TYPE_BY_CODE[r.typeCode]);
    if (stray.length) return refused(
      `${stray.length === 1 ? "One job in that cut names a type" : `${stray.length} jobs in that cut name types`} the registry does not hold, so nobody could price or match ${stray.length === 1 ? "it" : "them"}.`,
      "refused");

    /* ⛔ THE SENTENCE IT ANSWERS, WHICH IS NOT ALWAYS THE ONE THAT MADE IT.
       *This is the half that makes the flywheel turn rather than spin: a member
       whose sentence was REFUSED has no cut of their own to write up, so they
       build the nearest trade the library does hold and teach it under THEIR
       words.* **That is his ruling word for word — "the day a human corrects a
       model's cut, that correction becomes a template" — and without it the act
       can only ever re-write up trades that already exist.**
       ⚑ *Empty means "the sentence that made it", which is the ordinary case.* */
    const answers = said.trim() || found[0].objective;
    /* ⛔ THE TITLE, NOT THE SENTENCE — SO THE ASK'S GRAMMAR NEVER BECOMES A
       MATCHING TERM. *Driven, and it is this act's own worst fault: `termsOf`
       on "I want a zorbex quexil arranged" returned **`want`**, so a trade
       written up from it matched every later sentence carrying the word want.
       The gate caught it on the next run — a sentence with two invented words
       in it was CUT by a template that had never heard of either.*
       ⛔ **A TEMPLATE THAT FIRES ON A COINCIDENCE IS WORSE THAN NO TEMPLATE,
       BECAUSE IT IS DETERMINISTIC** — the row's own second trap, and the same
       fault `cutter.ts`'s `PLAIN` list was built for, one layer up.
       ⚑ *`titleOf` already strips "I want a / we need to / please" and is the
       one home for that reading; composing the two here keeps `cutter.ts` free
       of an import it does not need.* */
    const terms = termsOf(titleOf(answers));
    /* ⛔ TWO TERMS, BECAUSE THAT IS THE FLOOR THE CUTTER MATCHES ON. *A trade
       written up on one word is a trade that fires on a coincidence, and
       `cutter.ts` refuses a single hit for exactly that reason.* */
    if (terms.length < 2) return refused(
      "That sentence has too little of the trade in it to match on — a template written from it would fire on a coincidence.",
      "refused",
      `/make?cut=${cutId}`);

    const title = titleOf(answers);
    const at = Date.now();
    /* the label is the title, as a slug, and the record refuses a second of the
       same name — which is the right answer: that trade is already written up. */
    const label = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

    const wrote = await q<{ label: string }>(
      `insert into templates (id, label, title, domain, matches, rows, source, confidence, created_at)
       values ($1::uuid, $2::text, $3::text, $4::text, $5::text, $6::jsonb, $7::text, $8::double precision, $9::bigint)
       on conflict (label) do nothing
       returning label`,
      [uuidv7(at), label, title, keep[0].domain, terms.join(" "),
       JSON.stringify(keep.map((r, i) => ({
         seq: i + 1, typeCode: r.typeCode, domain: r.domain, title: r.title,
         openingPrice: 0, dependsOn: r.dependsOn ?? [], timing: r.timing ?? "on-confirmation", upfront: r.upfront ?? 0,
       }))),
       who.handle, FIRST_TIME, at]);

    if (!wrote.length) return refused(
      `"${title}" is already written up, so the next member with that sentence already gets it.`,
      "refused", `/make`);

    /* ⛔ STEP ⑤: the next cut reads it. *`refreshTemplates` was exported and
       called by nobody — this is the call it was written for.* */
    refreshTemplates();
    /* ⛔ AND IT SAYS WHAT THE TRADE WILL MATCH ON, IN WORDS. *A count — "matched
       on 4 terms" — is exactly the figure that cannot tell a member their trade
       is about to fire on the word `want`.* **The row's second trap is that a
       bad template is worse than none because it is deterministic; the terms
       are the thing that makes it bad, so the terms are what the act shows.** */
    return did(
      `Written up — "${title}" is a trade now, matched on ${terms.join(", ")}, and the next member who asks for that gets these ${keep.length} jobs instead of a refusal.`,
      `templates[${label}]`,
      { label, terms, jobs: keep.length, source: who.handle },
      `/make`);
  });
}
