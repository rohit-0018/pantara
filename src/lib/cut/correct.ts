/* ─── ROUND 24 · H3 · WHAT A CORRECTION IS, AND WHAT IT IS NOT ──────────────

   **His three examples, word for word:** *"drop that one", "this is two jobs
   not one", "I will not pay that for the third".*

   ⛔ **THE GRAMMAR IS SMALL AND IT SAYS SO.** *Reading an arbitrary sentence is
   the MODEL path and there is no provider configured — `H2` settled that. So a
   correction is recognised or it is REFUSED BY NAME, in the same voice the
   cutter refuses a sentence it cannot cut.* **A correction quietly ignored is
   the worst thing this row could ship: the member said something, the cut did
   not move, and nothing told them why.**

   ⚑ **AND A REFUSED CORRECTION IS THE MOST VALUABLE TURN IN THE CONVERSATION.**
   *It is the sentence that would have become a template* — `0014`'s own comment
   says so, and `cut_turns` keeps it.                                         */
import type { DraftBrick } from "../types";

export type Change =
  | { kind: "drop"; seq: number }
  | { kind: "split"; seq: number }
  | { kind: "price"; seq: number; gbp: number | null };

export interface Corrected {
  ok: boolean;
  rows: DraftBrick[];
  /** what the surface should now say, in one line. */
  says: string;
  /** ⛔ `G11` again: a refusal says what would make it pass. */
  wouldPass?: string;
}

/* ⛔ ORDINALS, BECAUSE A MEMBER SAYS "the third" AND NOT "seq 3". *Contra's
   review screen — `notes/cut-sources.md` H3 ② — offers the correction AT the
   thing being corrected; this is the same correction said in words, and both
   reach the same rows.* */
const ORDINAL: Record<string, number> = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5,
  sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
};

function nth(text: string, rows: DraftBrick[]): number | null {
  const t = text.toLowerCase();
  for (const [word, n] of Object.entries(ORDINAL)) if (t.includes(word)) return n;
  const m = t.match(/\b(?:job|row|number|#)\s*(\d{1,2})\b/) ?? t.match(/\b(\d{1,2})\b/);
  if (m) return Number(m[1]);
  /* ⛔ "THAT ONE" IS THE LAST ONE THE CONVERSATION TOUCHED, AND THERE IS NO SUCH
     THING YET — so it is refused rather than guessed at. *A guess about WHICH
     job to delete is the one guess this product must never make.* */
  return null;
}

/** the member's sentence, against the draft as it stands. */
export function correct(text: string, rows: DraftBrick[]): Corrected {
  const t = text.trim().toLowerCase();
  const pos = nth(t, rows);
  const at = pos !== null ? rows.find((r) => r.seq === pos) : undefined;
  const miss = (says: string, wouldPass: string): Corrected => ({ ok: false, rows, says, wouldPass });

  const wants = {
    drop: /\b(drop|remove|take out|delete|lose)\b/.test(t),
    split: /\b(two jobs|split|separate|break (it|that) (up|in two))\b/.test(t),
    price: /\b(pay|price|cost|worth|too much|too expensive|cheaper)\b/.test(t),
  };
  const asked = Object.entries(wants).filter(([, v]) => v).map(([k]) => k);

  if (!asked.length) return miss(
    "I did not understand that as a change to the cut.",
    "Three corrections are understood: drop a job, split one in two, or say what you will pay for one. Name which job — \"the third\", or its number.");

  if (!at) return miss(
    pos === null
      ? "I understood the change, and not which job it is about."
      : `There is no job ${pos} in this cut — there ${rows.length === 1 ? "is one job" : `are ${rows.length} jobs`}.`,
    "Name the job by its place: \"drop the third\", or by its number.");

  if (asked.length > 1) return miss(
    "That is more than one change in one sentence, and I would have to guess which you meant first.",
    "Say them one at a time — the cut is still here and nothing has been lost.");

  if (wants.drop) {
    const left = rows.filter((r) => r.seq !== at.seq)
      /* a job that waited on the dropped one waits on nothing now, and the
         chain shortens — `MakeDesk`'s own `dropRow` has done this since round
         three and the rule is not written twice. */
      .map((r) => ({ ...r, dependsOn: r.dependsOn.filter((d) => d !== at.seq) }));
    return { ok: true, rows: left, says: `Dropped "${at.title}". ${left.length} ${left.length === 1 ? "job" : "jobs"} left.` };
  }

  if (wants.split) {
    /* ⛔ A SPLIT INVENTS NO TYPE. *Both halves are the same registry type, which
       is the only honest answer: the member said it is two jobs, not that it is
       two DIFFERENT KINDS of job.* **The second half waits on the first**, which
       is what "this is two jobs not one" almost always means. */
    const max = rows.reduce((m, r) => Math.max(m, r.seq), 0);
    const b: DraftBrick = { ...at, seq: max + 1, title: `${at.title} — second half`, dependsOn: [at.seq] };
    const a: DraftBrick = { ...at, title: `${at.title} — first half` };
    const out = rows.map((r) => (r.seq === at.seq ? a : r)).concat(b);
    return { ok: true, rows: out, says: `Split "${at.title}" in two. The second waits on the first, and both are still ${at.typeCode}.` };
  }

  /* ⛔ AND A PRICE THE MEMBER NAMES IS THE MEMBER'S, NOT THE RECORD'S. The row
     says so on the surface: a price that came from settled comparables and a
     price somebody typed are two different claims and this product does not
     let them wear the same type. */
  const money = t.match(/£\s*([\d,]+(?:\.\d+)?)\s*(k|m)?/);
  const gbp = money
    ? Math.round(Number(money[1].replace(/,/g, "")) * (money[2] === "k" ? 1_000 : money[2] === "m" ? 1_000_000 : 1))
    : null;
  if (gbp === null) return miss(
    "I understood that as a price and you did not say what it is.",
    "Name the figure: \"I will not pay more than £20k for the third\".");
  const out = rows.map((r) => (r.seq === at.seq ? { ...r, openingPrice: gbp, quoted: true } : r));
  return { ok: true, rows: out, says: `"${at.title}" is yours at £${gbp.toLocaleString()} — your figure, not the record's.` };
}
