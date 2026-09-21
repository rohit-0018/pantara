/* ─── ROUND 12 · G3 · AN ESTIMATE NEVER WEARS A MEASUREMENT'S CLOTHES ────────

   ⛔ `BRIEF-12` G3 IS TWO SENTENCES AND THE SECOND ONE IS THE HARD HALF.
   *Every datapoint carries a `measurement_type`* — that is a field, and
   `npm run geo` checks every figure has one. *An estimate never renders in the
   styling of a measurement* — that is a **rendering** rule, and a rendering
   rule written in a brief is the `ROUND-15` fault waiting to happen: eleven
   times, a rule in the record that nothing reads.

   # SO THE TYPE PICKS THE STYLING, IN ONE PLACE, AND NOWHERE ELSE MAY BRANCH ON IT.

   `npm run geo` law G3b fails any file outside this one that mentions a
   measurement type, because a second file branching on `"estimated"` is a
   second opinion about what an estimate looks like.

   ── THE THREE REGISTERS ────────────────────────────────────────────────────

     COUNTED    `measured` · `derived` — the figure at full weight, with its
                numerator and denominator underneath. Somebody can go and count
                the rows.
     STOOD IN   `estimated` · `inferred` — the figure, lighter, under a dotted
                rule, and the word. ⛔ **A dotted rule rather than a colour: the
                state palette means eight specific things in this product and
                "we guessed" is not one of them** (`ROUND-14` §②).
     ABSENT     `unknown` · `not_tested` · `failed` — ⛔ **NO NUMBER AT ALL.**
                Not a zero, not a dash with a tooltip. A word. `BRIEF-12` G4 is
                that a failure is never a zero, and the surest way to keep that
                true is to give the absent registers no way to print a digit.
*/
import * as React from "react";
import type { Datapoint } from "@/lib/geo/model";
import { REGISTER, REGISTER_WORD } from "@/lib/geo/model";

export function GeoFig({
  point, unit = "%", size = 13, className, tone, sub = true,
}: {
  point: Datapoint;
  /** `%` renders the 0–1 value as a share; `pts` as points of share; `` as itself */
  unit?: "%" | "pts" | "";
  size?: number;
  className?: string;
  tone?: string;
  /** the numerator-over-denominator line. Off where the row has no width for it. */
  sub?: boolean;
}) {
  const register = REGISTER[point.type];
  if (register === "absent" || point.value === null) {
    return (
      <span className={className} style={{ fontSize: 11.5, fontWeight: 600, color: "var(--color-ink-3)" }}>
        {REGISTER_WORD[point.type] ?? "no reading"}
      </span>
    );
  }

  const figure = unit === "%" ? `${Math.round(point.value * 100)}%`
    : unit === "pts" ? `${point.value >= 0 ? "+" : "−"}${Math.abs(point.value * 100).toFixed(1)} pts`
    : String(point.value);
  const stoodIn = register === "stood-in" ? REGISTER_WORD[point.type] : null;

  return (
    <span className={className} style={{ fontSize: size, fontWeight: stoodIn ? 600 : 750, color: tone, fontVariantNumeric: "tabular-nums" }}>
      {/* ⛔ THE WRAPPER ONLY EXISTS WHEN THERE IS A DOTTED RULE TO HANG ON IT.
          A span per figure on every row of a table is eight elements that carry
          nothing, and `measure` counts elements. */}
      {stoodIn ? <span style={{ borderBottom: "1px dotted currentColor", paddingBottom: 1 }}>{figure}</span> : figure}
      {sub && stoodIn && <i>{stoodIn}</i>}
      {sub && !stoodIn && point.numerator !== null && point.denominator !== null && (
        <i>{point.numerator} of {point.denominator}</i>
      )}
    </span>
  );
}
