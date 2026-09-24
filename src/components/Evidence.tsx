"use client";

/* ─── ROUND 12 · G13 · THE ANSWERS THE FIGURE WAS COUNTED FROM ───────────────

   ⛔ THE TEST OF WHETHER THIS ROUND SHIPPED, in `BRIEF-12`'s own words: *open
   the brick and walk backwards to the answers that did not mention you. If that
   walk breaks anywhere, it did not ship.* This is the far end of that walk.

   ── DESIGNED, NOT TYPED · `notes/geo-references.md` ④ ──────────────────────

   > **Canva · design analytics** — refero `055c7255-c182-4689-af75-81ab33b30668`,
   > opened. ⛔ **THE FIGURE AND ITS ROWS ARE ONE OBJECT, STACKED.** `6` in large
   > type, a rule under it, then the column headers, then the rows that ARE the
   > six — each with its own facts and a `›` to open it. No separate details
   > page and no modal on a modal. **The reader never has to hold the figure in
   > their head while they look for its rows.**

   ⛔ WHAT IS REFUSED FROM IT: the modal. Canva can afford one because analytics
   is a side errand there. Here the evidence IS the subject, and a subject does
   not live in an overlay.

   ⛔ AND THE DEFAULT VIEW IS THE ANSWERS THAT DID NOT NAME YOU, because those
   are the finding. A drill-down that opens on the six that went well is a
   drill-down arranged to flatter.

   ── THE MOVEMENT · `motion://examples/react/scroll-container` ───────────────

   `useScroll({ container })` — the scroll position of THIS list, not the page —
   with `useMotionValueEvent` fading the overflow edges so a hundred and fifty
   rows read as one body rather than a cut.

   ⚑ **AND IT IS MADE INTO A FACT RATHER THAN A FLOURISH.** The figure is *6 of
   151*, so the rail says how many of the 151 you have actually looked at. On a
   surface whose whole argument is that a number walks back to its rows, "you
   have read 38 of them" is the one sentence the mechanism can carry. */

import * as React from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useScroll, useReducedMotion } from "motion/react";
import type { Observation } from "@/lib/geo/model";
import type { EngineSurface } from "@/lib/geo/model";

const OPAQUE = "#000";
const CLEAR = "#0000";

/** the overflow mask, straight from the example — the top edge only fades once
    you have moved off it, and the bottom stops fading when you reach the end */
function useEdgeMask(progress: ReturnType<typeof useScroll>["scrollYProgress"]) {
  const mask = useMotionValue(`linear-gradient(180deg, ${OPAQUE}, ${OPAQUE} 0%, ${OPAQUE} 88%, ${CLEAR})`);
  useMotionValueEvent(progress, "change", (v) => {
    if (v === 0) animate(mask, `linear-gradient(180deg, ${OPAQUE}, ${OPAQUE} 0%, ${OPAQUE} 88%, ${CLEAR})`);
    else if (v === 1) animate(mask, `linear-gradient(180deg, ${CLEAR}, ${OPAQUE} 12%, ${OPAQUE} 100%, ${OPAQUE})`);
    else animate(mask, `linear-gradient(180deg, ${CLEAR}, ${OPAQUE} 12%, ${OPAQUE} 88%, ${CLEAR})`);
  });
  return mask;
}

/* ⛔ ROUND 26 · K5 · THE THREE TABS SAY WHO. *"Did not name you" · "Named you"
   — `brand` was already a prop and the tabs said "you" beside it, so a member
   reading a named business's evidence was told 145 answers had named THEM.*
   ⚑ **`brand` is the answer and it was already here; `yours` picks between the
   two readings so the House member still reads their own in the second person.** */
export function Evidence({ rows, surfaces, brand, prompts, yours }: {
  rows: Observation[];
  surfaces: Record<string, EngineSurface>;
  brand: string;
  /** is this the reader's own record, or a named business's */
  yours?: boolean;
  /** prompt version id → the exact wording that was asked */
  prompts: Record<string, string>;
}) {
  const [lens, setLens] = React.useState<"missed" | "named" | "failed">("missed");
  const [open, setOpen] = React.useState<string | null>(null);
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ container: ref });
  const mask = useEdgeMask(scrollYProgress);
  const [read, setRead] = React.useState(0);

  const shown = React.useMemo(() => rows.filter((o) =>
    lens === "failed" ? o.status !== "ok" : o.status === "ok" && (lens === "named" ? o.rank !== null : o.rank === null),
  ), [rows, lens]);

  /* ⛔ HOW MANY OF THEM YOU HAVE ACTUALLY LOOKED AT. The figure above is a
     count of rows; this is a count of rows you have been past. */
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setRead((r) => Math.max(r, Math.min(shown.length, Math.round(v * shown.length) + 6)));
  });
  React.useEffect(() => { setRead(Math.min(shown.length, 6)); }, [lens, shown.length]);

  const counts = {
    missed: rows.filter((o) => o.status === "ok" && o.rank === null).length,
    named: rows.filter((o) => o.status === "ok" && o.rank !== null).length,
    failed: rows.filter((o) => o.status !== "ok").length,
  };

  return (
    <div className="ev-wrap">
      <div className="ev-lenses" role="tablist" aria-label="Which answers to read">
        {([["missed", `Did not name ${yours ? "you" : brand}`], ["named", `Named ${yours ? "you" : brand}`], ["failed", "Never came back"]] as const).map(([id, label]) => (
          <button
            key={id} type="button" role="tab" aria-selected={lens === id}
            onClick={() => { setLens(id); setOpen(null); ref.current?.scrollTo({ top: 0 }); }}
            className="ev-lens" data-on={lens === id ? "" : undefined}
          >
            {label} <i className="fig">{counts[id]}</i>
          </button>
        ))}
        <span className="ev-read fig" aria-live="polite">
          {read} of {shown.length} read
        </span>
      </div>

      <motion.div ref={ref} className="ev-list" style={reduced ? undefined : { maskImage: mask, WebkitMaskImage: mask }}>
        {shown.map((o) => {
          const s = surfaces[o.engineSurfaceId];
          const isOpen = open === o.id;
          return (
            <div key={o.id} className="ev-row" data-open={isOpen ? "" : undefined}>
              <button type="button" className="ev-head" onClick={() => setOpen(isOpen ? null : o.id)} aria-expanded={isOpen}>
                <span className="ev-engine">{s?.surfaceName ?? o.engineSurfaceId}</span>
                <span className="ev-q">{prompts[o.promptVersionId] ?? o.promptVersionId}</span>
                <span className="ev-verdict fig">
                  {o.status !== "ok" ? o.status
                    : o.rank !== null ? `named ${o.rank} of ${o.brands.length}`
                    : "not named"}
                </span>
                <span aria-hidden className="ev-chev">{isOpen ? "−" : "›"}</span>
              </button>
              {isOpen && (
                <div className="ev-body">
                  {o.status === "ok" ? (
                    <>
                      <p className="ev-said">{o.response}</p>
                      <p className="ev-meta">
                        <b>Named, in order:</b> {o.brands.join(" · ")}
                      </p>
                      <p className="ev-meta">
                        <b>{o.citations.length ? "Cited" : "Sources"}:</b>{" "}
                        {(o.citations.length ? o.citations : o.sources).join(" · ") || "none shown by this surface"}
                      </p>
                    </>
                  ) : (
                    /* ⛔ G4 · A FAILURE IS NEVER A ZERO. The row says what
                       happened instead of showing an empty answer. */
                    <p className="ev-said">This one {o.status === "timeout" ? "timed out" : o.status === "blocked" ? "was blocked before it answered" : o.status === "rate-limited" ? "was rate-limited" : o.status === "refused" ? "was declined by the engine" : "came back with nothing usable"}. It is not in the bottom of the fraction above, and it is not a zero.</p>
                  )}
                  <p className="ev-meta">
                    <b>Read</b> {new Date(o.runDate).toISOString().slice(0, 10)} · {s?.provider} {s?.model} · {s?.collectionMethod} · {o.language} · classifier {o.classifier}
                  </p>
                </div>
              )}
            </div>
          );
        })}
        {!shown.length && <p className="ev-said">Nothing in this one. {brand} was in every answer that came back.</p>}
      </motion.div>
    </div>
  );
}
