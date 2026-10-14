"use client";

/* ─── ROUND 12 · G10 + G11 · THE TWO-COLUMN CARD, AND THE REFUSALS ───────────

   ⛔ DESIGNED, NOT TYPED. `BRIEF-12` §5b: this file was written as a mechanism
   brief and named refero zero times while creating six new surfaces, and every
   flat surface in this product's history came from that same cause.
   `notes/geo-references.md` ① and ② carry the lock; what it decided:

   > **GitHub · pull request files** — refero `4b64c360-ee73-4c4e-91e2-1c7a9b923f8b`,
   > opened. Left is what was there, right is what is proposed, the two locked to
   > the same row. **The change is marked AT THE LINE — a gutter mark and a tinted
   > row — never at the card.** `Review changes` sits ABOVE both columns and
   > belongs to neither.
   >
   > **Cursor · agent review** — refero `8b5529af-39e5-49a6-955e-fc3fbe43aaeb`.
   > The same structure one level quieter: **a vertical stack of small two-column
   > objects, not one enormous split pane** — which is the version that survives
   > a 390px screen.
   >
   > **Understory · reports** — refero `ad8a45d2-eac8-4944-a438-82c48f5b3619`.
   > **A failed row lives in the same list as a finished one, in the same shape**,
   > and you open it and read the error. Not a separate drawer.

   ⛔ WHAT IS REFUSED FROM THE REFERENCE: red and green as the change colours.
   This product has twelve domain hues and a state palette in which green means
   *both sides ticked*; spending it on "a line changed" is how a colour stops
   meaning one thing.

   ⛔ AND A LINE WITH NOTHING ON ITS RIGHT IS NOT A DIFF. A signed row is one
   line. Only the rows where something actually changed open two columns —
   otherwise the two columns distinguish nothing and are paint.

   ⛔ NOTHING IS IN A DRAWER. `ROUND-17` §②: notice is not permission, and the
   notice was in a drawer. A refusal you have to press to read is the same fault,
   so every reason and every changed line is on the page at rest.

   ── THE MOVEMENT, AND IT LANDS ON THE ACT IT DESCRIBES ─────────────────────

   `motion://examples/react/add-to-basket` — `arc()` as an animation path, with
   an explicit impact velocity handed to the spring that receives it. Neither is
   anywhere else in this product (`MECHANISMS.md`, 26 rows).

   It fires on the override and nowhere else, because the override IS a verdict
   landing: he disagrees with the Clerk, and the new mark travels from the line
   he is overruling onto the verdict slot, which takes the hit and settles. **A
   mechanism that fires on an entrance would be decoration; this one fires on
   the one press that changes what the record says.** */

import * as React from "react";
import Link from "next/link";
import { arc, motion, useAnimate, useReducedMotion } from "motion/react";
import type { Countersigned, Verdict } from "@/lib/geo/clerk";
import { DomainMark } from "@/components/prim";
import { ActBtn } from "@/components/ActBtn";
import { money } from "@/lib/fmt";

const WORD: Record<Verdict, string> = { signed: "will sign", narrowed: "narrowed", refused: "refused" };

/* ⛔ A RING IN THE MARK'S OWN DEPTH, NOT A GROUND ON EVERY ROW.
   `ROUND-14` §②: a ground on every member of a set distinguishes nothing and is
   paint. Three verdicts, three depths of one hue, and only the two that are not
   a plain signature carry any weight at all. */
const TONE: Record<Verdict, { ink: string; ground: string }> = {
  signed: { ink: "var(--color-ink-3)", ground: "transparent" },
  narrowed: { ink: "var(--color-brand-deep)", ground: "color-mix(in srgb, var(--color-brand) 12%, var(--color-paper))" },
  refused: { ink: "var(--color-ink)", ground: "var(--color-sunk)" },
};

export function Countersign({ rows, marketName, postedAs }: {
  rows: Countersigned[]; marketName: string;
  /** draft code → the brick code it was signed as. A line in the market is past overriding. */
  postedAs: Record<string, string>;
}) {
  return (
    <div className="cs-list">
      {rows.map((row) => (
        <Row key={row.brick.code} row={row} marketName={marketName} posted={postedAs[row.brick.code] ?? null} />
      ))}
    </div>
  );
}

function Row({ row, marketName, posted }: { row: Countersigned; marketName: string; posted: string | null }) {
  const [scope, animate] = useAnimate();
  const reduced = useReducedMotion();
  const [overridden, setOverridden] = React.useState<Verdict | null>(null);
  const verdict = overridden ?? row.verdict;
  const tone = TONE[verdict];
  const m = money(row.brick.price.gbp);
  const failed = row.checks.filter((c) => !c.ok);

  /* ⛔ THE VERDICT LANDS. `arc()` gives the mark a curved path from the line
     being overruled to the verdict slot, and the slot's spring is handed the
     mark's own velocity as an impact rather than starting from rest — which is
     the difference between a thing arriving and a thing appearing.
     `motion://examples/react/add-to-basket`. */
  const land = async (to: Verdict) => {
    /* `useAnimate`'s scope is loosely typed, so the three lookups are narrowed
       here rather than with a type argument the call signature will not take */
    const root = scope.current as HTMLElement | null;
    const from = root?.querySelector("[data-from]") as HTMLElement | null;
    const slot = root?.querySelector("[data-slot]") as HTMLElement | null;
    const mark = root?.querySelector("[data-mark]") as HTMLElement | null;
    setOverridden(to);
    if (reduced || !from || !slot || !mark) return;

    const a = from.getBoundingClientRect();
    const b = slot.getBoundingClientRect();
    await animate(
      mark,
      { x: [a.left - b.left, 0], y: [a.top - b.top, 0], scale: [0.6, 1], opacity: [0, 1] },
      { duration: 0.42, path: arc({ strength: 0.5, peak: 0.16, rotate: 0.9, direction: "cw" }), ease: [0.74, 0.18, 0.93, 0.69] },
    );
    animate(slot, { y: 0 }, { type: "spring", stiffness: 520, damping: 13, y: { inherit: true, velocity: -260 } });
  };

  return (
    <div ref={scope} className="cs-row" style={{ background: tone.ground }}>
      {/* ⛔ THE VERDICT SITS ABOVE BOTH COLUMNS AND BELONGS TO NEITHER — the
          reference's one structural decision, and the reason a reader can scan
          a stack of these without reading any of them. */}
      <div className="cs-head">
        <DomainMark id={row.brick.domain} size={22} />
        <span className="cs-code fig">{row.brick.code}</span>
        <span className="cs-title">{row.brick.title}</span>
        <motion.span data-slot className="cs-verdict" style={{ color: tone.ink }}>
          <motion.i data-mark aria-hidden className="cs-mark" style={{ background: tone.ink }} />
          {overridden ? `${WORD[verdict]} · your call` : WORD[verdict]}
        </motion.span>
        <span className="cs-price fig">
          {row.brick.price.n ? `£${m.figure}${m.unit}` : "no price"}
          {row.brick.price.n > 0 && <i>{row.brick.price.n} settled</i>}
        </span>
      </div>

      {verdict === "signed" && !row.changed ? (
        /* one line. A diff with nothing on its right is not a diff. */
        <p className="cs-one">
          <b>Done when</b> {row.brick.criterion}
        </p>
      ) : (
        <div className="cs-cols">
          <div className="cs-col">
            <span className="cs-colhead">What the Analyst wrote</span>
            <p data-from className="cs-was">{row.changed?.was ?? row.brick.criterion}</p>
          </div>
          <div className="cs-col">
            <span className="cs-colhead">What the Clerk will sign</span>
            {row.changed
              ? <p className="cs-now"><i aria-hidden className="cs-gutter" />{row.changed.now}</p>
              : <p className="cs-none">Nothing, until the line below is answered.</p>}
          </div>
        </div>
      )}

      {/* ⛔ G11 · THE REASON IS ON THE PAGE, NOT BEHIND A PRESS, and it carries
          what would make it pass. A refusal nobody can act on is a badge.

          ⚑ EXCEPT WHERE THE FIX IS ALREADY ON SCREEN. On a narrowed row the
          right-hand column IS `toPass` — *bind the request you send* against
          *A review request is sent to every customer…* — and printing the
          instruction under the thing it describes is the same sentence twice,
          measured. The data still carries it; the row does not repeat it. */}
      {failed.map((c) => (
        <p key={c.id} className="cs-why">
          <b>{c.says}</b>{c.toPass && !row.changed ? <> {c.toPass}</> : null}
        </p>
      ))}
      {/* ⛔ AND A SIGNED ROW GETS NO SENTENCE AT ALL. It read "Priced at the
          median of 17 settled jobs, and the line anybody can check is one you
          can go and do" — directly under the line anybody can check. The sample
          moved onto the price, where it is a fact rather than a restatement. */}
      {verdict !== "signed" && <p className="cs-line">{row.line}</p>}

      {/* ⛔ G10 · HE CAN OVERRIDE EITHER, AND THE OVERRIDE IS WRITTEN ON THE
          BRICK FOREVER. The Clerk is arithmetic, not a court. */}
      {/* ⛔ A LINE ALREADY IN THE MARKET IS PAST OVERRIDING, and the row says
          where it went rather than offering a control that would do nothing —
          `walk` rule 19: every object that names a place goes there. */}
      {posted ? (
        <Link href={`/brick/${posted}`} className="cs-posted">
          You signed this one · it is in the market as {posted}
        </Link>
      ) : !overridden && (
        <span className="cs-act">
          {verdict === "refused" ? (
            <ActBtn
              kind="decides" size="sm" tone="ghost"
              label="Sign it anyway"
              ask={`The Clerk refused this because ${failed[0]?.says.toLowerCase() ?? "it could not be settled"} Signing it puts the line in the market at a price nothing in the record supports, and your override is written on the brick for good.`}
              done="Signed over the Clerk"
              onAct={() => land("signed")}
            />
          ) : (
            <ActBtn
              kind="decides" size="sm" tone="ghost"
              label="Refuse it"
              ask={`This is ${marketName}'s ${row.brick.title.toLowerCase()}, priced at the median of ${row.brick.price.n} settled jobs. Refusing it takes it out of the block, and your override is written on the brick for good.`}
              done="Refused over the Clerk"
              onAct={() => land("refused")}
            />
          )}
        </span>
      )}
    </div>
  );
}
