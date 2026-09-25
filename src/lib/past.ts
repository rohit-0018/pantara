/* ─── ROUND 38 · N2 · THE WAY PAST A WALL, AND THERE IS ONE OF IT ───────────

   ⛔ **`src/lib/caps.ts` CLASSES 47 CAPS AS WALLS: rows a member reads, where
   there can be more, with nothing on the page that reaches past them.** *A
   member at the bottom of one of those lists has hit a number somebody typed.*

   > # ⛔ **ONE MECHANISM, NOT FORTY-SEVEN.** *Forty-seven bespoke "show more"s
   > is forty-seven chances to spell the total differently, and this product has
   > paid for that shape before — `BRIEF-16`'s primary action was a prop nobody
   > filled, not a missing component.*

   ⛒ **AND THE ROW'S TRAP IS OBEYED: A SECOND QUERY PARAMETER MUST NOT WEAKEN
   THE FIRST.** *`/wire` validates `?lens=` against a closed set and REFUSES an
   unrecognised value by name rather than quietly defaulting.* **So `?more=`
   is validated the same way: a value that is not a number this product offers
   is refused, and the refusal says what the real ones are.**
   ⚑ *The steps are multiples of the cap rather than free integers, so the set
   is closed and a member cannot ask for a hundred thousand rows.*         */

/** the rungs a wall can be opened to, as multiples of its own cap */
export const STEPS = [1, 3, 10] as const;

export interface Past {
  /** how many rows to render now */
  cap: number;
  /** ⛔ THE CAP THIS LIST STARTS AT, CARRIED RATHER THAN PASSED. *The refusal
   *  has to name it, and a prop would be a second copy of a number the answer
   *  was already computed from — free to disagree the day one moves.* */
  base: number;
  /** the next rung, or null when everything is already shown */
  next: number | null;
  /** what the address asked for and this product does not offer */
  refused: string | null;
}

/**
 * ⛔ HOW FAR PAST THE WALL THIS REQUEST GOES.
 *
 * *`base` is the cap `caps.ts` records, `total` is how many there really are.*
 * ⚑ **A rung beyond the total is not offered** — "show me 300 of 42" is a
 * control that does nothing, and a control that does nothing is worse than none.
 */
export function past(asked: string | string[] | undefined, base: number, total: number): Past {
  /* ⛔ AND THE LAST RUNG REACHES THE TOTAL. *Driven on `/race?b=breadth`: the
     rungs were 12 and 36 over a board of 60, so a member who pressed once saw
     "36 of 60" and no control at all — twenty-four rows unreachable behind a
     mechanism built to make them reachable.* **A way past that stops short is
     the wall again, one rung further along.** */
  const rungs = STEPS.map((s) => base * s).filter((n, i) => i === 0 || n < total);
  if (rungs[rungs.length - 1] < total) rungs.push(total);
  if (asked === undefined) return { cap: rungs[0], base, next: rungs[1] ?? null, refused: null };
  /* ⛔ `?more=1&more=3` ARRIVES AS AN ARRAY, AND IT IS NOT A VALUE THIS PRODUCT
     OFFERS. *Taking the first would be the quiet default the row forbids: the
     address asked for two things and would silently get one.* */
  if (Array.isArray(asked)) return { cap: rungs[0], base, next: rungs[1] ?? null, refused: asked.join(", ").slice(0, 40) };
  const n = Number(asked);
  /* ⛔ A CLOSED SET, AND THE REFUSAL NAMES IT. *Not `Number(asked) || base` —
     that is the quiet default `/wire`'s lens refusal exists to refuse.* */
  if (!rungs.includes(n)) return { cap: rungs[0], base, next: rungs[1] ?? null, refused: String(asked).slice(0, 40) };
  const i = rungs.indexOf(n);
  return { cap: n, base, next: rungs[i + 1] ?? null, refused: null };
}

/** ⛔ THE SENTENCE A WALL SAYS ABOUT ITSELF — THE TOTAL, IN PLAIN WORDS.
 *  ⚑ *Driven on `/market/quiet`, which holds exactly one listing: it read "All 1
 *  listings in this lens." The noun is singularised where the count is one,
 *  because a list of one is the case every plural sentence gets wrong.* */
export function says(shown: number, total: number, what: string): string {
  const [head, ...rest] = what.split(" ");
  const one = [head.replace(/ies$/, "y").replace(/s$/, ""), ...rest].join(" ");
  if (total === 1) return `One ${one}.`;
  if (shown >= total) return `All ${total} ${what}.`;
  return `${shown} of ${total} ${what}.`;
}
