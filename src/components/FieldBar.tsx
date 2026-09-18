"use client";
import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { SpringNum } from "./draw";
import { useMotionUITheme } from "./motion-ui/ui-theme";

/* ─── ROUND 9V · V-F3 · THE MARKET'S SIGNATURE — WHERE THE MONEY IS ──────────

   ⛔ THE DOOR SAID "62 OPEN RIGHT NOW · £6.71m COMMITTED AND UNCLAIMED" AND
   NEITHER FIGURE HAD A SHAPE. A market's first question is not how much is on
   the table, it is WHERE — and twelve fields with a settled hue each is this
   product's single most distinctive asset, spent on almost nothing.

   One bar. Twelve segments. Each one a field, sized by that field's share of
   what is open, in that field's own colour, and each one a link into it. It is
   the twelve hues at once, which until now only `/welcome` and the Wire's Board
   did — and it answers *where is the money* in one glance rather than in nine
   lenses.

   ⚑ IT IS NOT THE WIRE'S BOARD. The Board is a matrix of what has SETTLED, over
   twelve months. This is one proportional reading of what is OPEN, right now.
   Different question, different shape, same palette — which is what a palette
   is for.

   ⛔ BOUND TO A REAL EVENT: the field filter, which is this tab's own control.
   Pick a field and its segment holds while the other eleven recede, so the
   filter is visibly a SUBSET of the market rather than a different page.

   MOTION SOURCE · `motion`'s layout-independent `animate` on `flex-grow`, with
   the `signature` token from `motion.theme.ts` — and Motion's own documentation
   is the reason it is not a view transition: motion://docs/react/react-animate-view
   states plainly that view transitions are NOT interruptible and layout
   animations are, "a far better candidate for micro-interactions where
   responsiveness matters". A filter is a micro-interaction.

   ⛔ AND A MARKET HAS TWO SHAPES, WHICH THE FIRST VERSION OF THIS GOT WRONG.
   Drawn by VALUE, Capital takes 490px of 760 and four fields are under fifteen
   — which is TRUE, and it is the finding: most of the money on this market is
   in one field. But it is only half the market. Drawn by COUNT, the same
   twelve are nearly even, because a Capital job is worth a hundred IT jobs and
   there are not a hundred of them.

   So the bar has a toggle and both readings are real: **where the money is**,
   and **where the work is**. The gap between the two shapes is the most
   interesting thing on the Market's door, and neither picture alone says it.

   ⛔ AT REST every segment carries its true share in the served markup as a
   flex ratio. Nothing here is revealed; the motion is the change between two
   true readings.                                                             */

export type Field = { id: string; name: string; gbp: number; n: number; hue: string; deep: string };

export function FieldBar({ fields, active, total, hrefs }: {
  fields: Field[];
  active?: string;
  total: number;
  /* ⛔ THE SERVER BUILDS EVERY URL. A function cannot cross from a server
     component into a client one — Next refuses to serialise it — and this
     product already has the answer in `FilterBar`: "the server builds every
     URL; this component only decides which one to show". Same contract here,
     and it keeps every field a real link. */
  hrefs: Record<string, string>;
}) {
  const reduced = useReducedMotion();
  const theme = useMotionUITheme();
  const [over, setOver] = React.useState<string | null>(null);
  const [by, setBy] = React.useState<"value" | "count">("value");
  const shown = over ?? active ?? null;
  const T = reduced
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: theme.transitions.signature.stiffness, damping: theme.transitions.signature.damping };

  const lead = shown ? fields.find((f) => f.id === shown) : null;
  const totalN = fields.reduce((t, f) => t + f.n, 0);
  const shareOf = (f: Field) => by === "value"
    ? (total > 0 ? f.gbp / total : 0)
    : (totalN > 0 ? f.n / totalN : 0);

  return (
    <div className="fb-field">
      <div className="fb-track" onMouseLeave={() => setOver(null)}>
        {fields.map((f) => {
          const share = shareOf(f);
          const dim = shown !== null && shown !== f.id;
          return (
            <motion.span key={f.id} style={{ display: "block", flexBasis: 0, minWidth: 3 }}
              animate={{ flexGrow: Math.max(share, 0.012) }} transition={T}>
            <Link href={hrefs[f.id] ?? "/market"}
              onMouseEnter={() => setOver(f.id)} onFocus={() => setOver(f.id)}
              title={`${f.name} · ${f.n} open`} aria-label={`${f.name}, ${f.n} open`}
              style={{ flexBasis: 0, minWidth: 3 }}>
              <motion.span className="fb-seg" style={{ background: f.hue }}
                animate={{ opacity: dim ? 0.24 : 1, transform: shown === f.id ? "scaleY(1.28)" : "scaleY(1)" }}
                transition={T} />
            </Link>
            </motion.span>
          );
        })}
      </div>
      <div className="fb-read">
        {/* ⛔ TWO READINGS, BOTH TRUE. The gap between them is the finding. */}
        <span className="fb-by" role="group" aria-label="What the width means">
          {(["value", "count"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setBy(k)} aria-pressed={by === k}
              data-on={by === k ? "true" : undefined}>
              {k === "value" ? "money" : "jobs"}
            </button>
          ))}
        </span>
        {lead ? (
          <>
            <span aria-hidden className="fb-dot" style={{ background: lead.hue }} />
            <b>{lead.name}</b>
            <SpringNum value={lead.gbp} prefix="£" compact size={13} weight={750} />
            <i><SpringNum value={lead.n} size={11.5} weight={650} tone="inherit" /> open</i>
          </>
        ) : (
          <i>
            {by === "value"
              ? "Width is what is open in each field. Capital is most of the money and eight jobs of it."
              : "Width is how many jobs are open in each field. The same twelve, nearly even."}
          </i>
        )}
      </div>
    </div>
  );
}
