/* ─── ROUND ELEVEN · T1 · THE TYPE SCALE ──────────────────────────────────────

   ⛔ WHAT WAS MEASURED, BEFORE ANY VALUE WAS CHOSEN. 29 distinct `fontSize`
   values across 1,363 inline declarations in `src/**` — 1,296 numeric and 67
   `clamp()`. Twenty of the twenty-nine sit between 8 and 19px, and almost
   every one of those twenty has a neighbour inside 1.0px:

       8.5·2   9.5·14  10·17   10.5·76  11·115  11.5·152  12·178  12.5·235
       13·157  13.5·123  14·60  14.5·34  15·31   15.5·23   16·16   16.5·2
       17·19   18·5    19·9    20·5    21·3    22·6    24·3    26·4
       28·2    30·1    32·1    34·2    42·1

   ⛔ THE LAW THIS IS BUILT AGAINST IS `§FOUR-S`: **the metric is not how many,
   it is how many are INDISTINGUISHABLE from another value.** Telegram runs six
   radii and reads clean because one does most of the work; Zulip runs six and
   reads scratchy because four of them do the same job. **The floor here is
   1.0px and every gap below is at least 1.5px.**

   ⛔ AND THE SECOND CONSTRAINT, WHICH DECIDED THE TOP OF THE SCALE — T2.
   `contrast.mjs` reads WCAG's own two floors: **4.5:1 normally, 3.0:1 for
   LARGE text**, where large is `>= 24px, or >= 18.66px at weight >= 700`. A
   snap that moves a string DOWN across either boundary raises its floor from
   3.0 to 4.5 and can fail a string that was legal before.

   So the rungs are placed so that **no snap crosses a boundary downward**:
   · nothing lands between 18.66 and 24 from above — `20` takes 18–21, and 18
     at weight 700 was NORMAL while 20 is LARGE, so the floor only falls;
   · `24` is itself a rung, so nothing at 24 is demoted;
   · everything at or under 17.5 stays normal-floor on both sides.
   **The only sizes whose floor changes are ones whose floor gets EASIER.**
   Measured before the sweep, which is what T2 asked for, and re-verified by
   running `npm run contrast` across every route after it.

   ⛔ NINE RUNGS, AND WHAT EACH ONE IS FOR. The bottom four carry **94%** of
   every declaration in the product and `meta` + `body` alone carry **74%** —
   one rung doing most of the work is the shape a clean ladder has.            */

export const TYPE = {
  /** uppercase labels, legends, axis ticks, a chip's unit. Absorbs 8.5–10.5. */
  micro: 10,
  /** secondary text, captions, a count beside a thing. Absorbs 11–12. */
  meta: 11.5,
  /** ⛔ THE WORKHORSE — a row, a description, a list line. Absorbs 12.5–13.5. */
  body: 13,
  /** a card's title, a lead sentence. Absorbs 14–15.5. */
  lead: 15,
  /** a small heading inside a panel. Absorbs 16–17. */
  title: 17.5,
  /** a section heading. Absorbs 18–21, and crosses INTO large-text at weight 700. */
  head: 20,
  /** a room's heading, a stated figure. Absorbs 22–26. */
  room: 24,
  /** a display figure. Absorbs 28–34. */
  display: 32,
  /** ⛔ THE HERO FIGURE, AND IT EXISTS BECAUSE OF THE SECOND MEASUREMENT.
   *  The first pass read only inline `fontSize` and stopped the scale at 32.
   *  But **117 more rendered font sizes arrive as a `size` PROP** on the
   *  figure components — `SpringNum`, `FigText`, `Money`, `Tally`, `Fig` —
   *  which set `fontSize: size` internally and are therefore invisible to a
   *  gate that only reads `fontSize:`. Two of them are 44 and 52, and
   *  snapping those to 32 is −27% and −38% on the two largest figures in the
   *  product. ⚑ Adding the rung also fixed the worst case in the first set:
   *  the Race's 42px ordinal was going to lose a quarter of its size, and now
   *  moves 4.8%. Absorbs 42–52. */
  hero: 44,
} as const;

/** every legal bare `fontSize` in `src/**`. `clamp()` is legal and off-scale on
 *  purpose: a responsive hero is a range, not a rung. */
export const RUNGS: readonly number[] = Object.values(TYPE);

/** the nearest rung to a raw size — the sweep's own function, exported so the
 *  `walk` rule and the sweep can never disagree about where a value belongs. */
export function rung(px: number): number {
  return RUNGS.reduce((best, r) => (Math.abs(r - px) < Math.abs(best - px) ? r : best), RUNGS[0]);
}

/* ⛔ ROUND ELEVEN · T5 · THE RUNG BELOW — and it is what the oracle found.
   The source sweep put every WRITTEN size on the scale and the rendered spread
   stayed wide, because **the figure components DERIVE two more sizes from the
   one they are given**: `SpringNum` draws its prefix at `size * 0.66` and its
   suffix at `size * 0.56`, `prim`'s `Fig` at `0.74` and `0.62`. Every money
   figure in the product therefore renders THREE sizes, two of them off any
   ladder — measured product-wide: `8.4×159 · 9.9×159 · 10.9×83 · 11.8×68 ·
   21.1×26`, all of them a £ or a k.

   ⚑ **A scale that only governs what is typed is half a scale.** A derived
   size is still a rendered size, and the instrument counts what renders. */
export function below(px: number, steps = 1): number {
  const i = RUNGS.indexOf(rung(px));
  return RUNGS[Math.max(0, i - steps)];
}
