"use client";
import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { useMotionUITheme } from "./motion-ui/ui-theme";

/* ─── ROUND 9V · V-F5 · THE LOADING LANGUAGE, BUILT ONCE ─────────────────────

   ⛔ MEASURED: THIS PRODUCT HAS NO LOADING STATE AT ALL. `find src/app -name
   loading.tsx` returns nothing, and there is no skeleton component anywhere in
   the tree. Twenty-three tabs, sixty-three routes, and not one of them has ever
   said what it looks like while it is thinking.

   V-F5: "Branded skeletons in surface tones, or a loader derived from the mark.
   ⛔ Never a library default spinner. One loading language everywhere." So it is
   one file, and every route's `loading.tsx` is three lines that call it.

   ⛔ THE LOADER IS THE MARK, AND THE MARK IS ALREADY A GRID THAT FILLS. Pantara's
   mark is an n×n grid with some cells filled — `MarkGrid` in `Mark.tsx` has
   taken a `filled` array since round one. A load is that grid FILLING, one cell
   at a time, on the product's own `ambient` cadence. Nothing is invented: the
   loader is the identity, animated by the thing the identity already does.

   ⛔ AND THE SKELETON IS IN SURFACE TONES, NOT GREY. A skeleton the colour of
   `--color-sunk` is the recessed well this product already uses for a track, an
   input and an empty state — so a loading surface reads as the same room with
   its contents not yet arrived, rather than as a different, greyer product.

   ⚑ NO SHIMMER. A sweeping gradient says "something is moving" when nothing is;
   it is the one loading idiom that lies. The skeleton is still and the MARK
   moves, because the mark is the thing that is actually working.

   MOTION SOURCE · each cell arriving is Motion's `ui` spring from
   `motion.theme.ts`, the same token every control in the product resolves; the
   SEQUENCE is one interval walking the four cells, at the `ambient` cycle
   divided by four. ⚑ `ambient` because §④'s rule for perpetual motion is that
   it must be slow enough not to be a distraction with a duration, and a loader
   is perpetual motion on a screen somebody is already waiting at.

   ⚑ IT IS AN INTERVAL AND NOT `stagger()`, and the difference matters: a
   stagger plays once over a set, and a loader does not know how long it has.
   The first version of this comment said `stagger()` while the code used an
   interval — a comment that describes a mechanism the file does not have is
   the fault this round has corrected four times in other people's files, so it
   is corrected here in mine.

   ⛔ `prefers-reduced-motion` and the `minimal` kill-switch both stop the fill
   and leave the mark whole — which still says "this is Pantara and it is
   working", because a static mark with every cell filled is the mark.          */

const CELLS = 4;              /* a 2×2, which is the mark's own shape */

export function Loading({
  what, lines = 3, size = 44,
}: {
  /** what the route is fetching, in the product's own words. A loader that
   *  cannot say what it is waiting for is a spinner with extra steps. */
  what?: string;
  /** how many skeleton rows sit under the mark */
  lines?: number;
  size?: number;
}) {
  const reduced = useReducedMotion();
  const theme = useMotionUITheme();
  const still = !!reduced || theme.minimal;
  const [n, setN] = React.useState(still ? CELLS : 1);

  /* the ambient cycle, one cell at a time — so the loader's cadence moves when
     the product's cadence moves, and there is no number to keep in sync */
  const step = (theme.transitions.ambient.duration * 1000) / CELLS;
  React.useEffect(() => {
    if (still) return;
    const t = setInterval(() => setN((k) => (k % CELLS) + 1), step);
    return () => clearInterval(t);
  }, [still, step]);

  const pad = size * 0.22, gap = size * 0.055;
  const cell = (size - pad * 2 - gap) / 2;
  const COL = ["var(--color-brand)", "var(--color-verified)"];

  return (
    <div className="ld" role="status" aria-live="polite">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden style={{ display: "block" }}>
        <rect width={size} height={size} rx={size * 0.31} fill="var(--color-brand-deep)" />
        {Array.from({ length: CELLS }, (_, i) => {
          const col = i % 2, row = Math.floor(i / 2);
          const on = i < n;
          return (
            <motion.rect key={i}
              x={pad + col * (cell + gap)} y={pad + row * (cell + gap)}
              width={cell} height={cell} rx={cell * 0.3}
              fill={on ? COL[i % COL.length] : "#fff"}
              animate={{ opacity: on ? 1 : 0.22 }}
              transition={{
                type: "spring",
                stiffness: theme.transitions.ui.stiffness,
                damping: theme.transitions.ui.damping,
              }}
            />
          );
        })}
      </svg>

      <span className="ld-said">{what ?? "Reading the record"}</span>

      <span className="ld-bones" aria-hidden>
        {Array.from({ length: lines }, (_, i) => (
          <span key={i} style={{ width: `${[72, 94, 58][i % 3]}%` }} />
        ))}
      </span>
    </div>
  );
}
