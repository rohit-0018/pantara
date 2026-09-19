"use client";
import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ScrambleText } from "motion-plus/react";
import { Avatar } from "./Picture";
import { Icon } from "./icons";

/* MOTION SOURCE · arrival into a list that is already full.
   AnimatePresence in `popLayout`, so a row leaving does not push the rows below
   it around while it goes. The enter/exit pair is Motion's exit-animation
   pattern, motion://examples/react/exit-animation (MotionScore S). ⛔ AT REST every row is present and
   readable in the served markup — the travel is added to an arrival, never used
   to gate one. */

/* J1 and J2 · the Wire's right column.
   Hot bricks over three windows, and a breaking strip that rotates. Both are
   read from the record and both open onto the row they came from. */

export type HotRow = { code: string; title: string; domain: string; refs: number; opens: number; gbp: string; hue: string };
export type HotSet = { id: string; label: string; says: string; rows: HotRow[]; quiet: boolean; thin: boolean };
export type BreakRow = { id: string; headline: string; detail: string; href: string; hue: string; ago: string };
export type BreakMeta = { live: boolean; newest: string | null; window: string };

export function Hot({ sets }: { sets: HotSet[] }) {
  const [w, setW] = React.useState(sets[sets.length - 1]?.id ?? "24h");
  const reduced = useReducedMotion();
  const set = sets.find((s) => s.id === w) ?? sets[0];

  return (
    <div style={{ display: "grid", gap: 0 }}>
      <div style={{ padding: "13px 14px 10px", display: "grid", gap: 9 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
          <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>Hot bricks</span>
          {/* ⛔ ROUND 14 · S3 · TWO CAPTIONS FOR ONE LIST. "most referenced"
              sat above the window buttons and `set.says` sat below them, and
              both describe the same five rows — one the ranking, one the
              window. The window buttons already name the window; the caption
              that survives is the one that changes with it. */}
          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{set.says}</span>
        </div>
        <div style={{ display: "flex", gap: 5 }}>
          {sets.map((s) => (
            <button key={s.id} type="button" onClick={() => setW(s.id)}
              style={{
                /* ⛔ ROUND NINE · 28px. Under 1100px this whole column used to be
                   `display: none`, so its controls had never been measured on a
                   phone. They are on one now. */
                flex: 1, height: 32, borderRadius: "var(--r-xs)", fontSize: 11.5, fontWeight: 700,
                background: w === s.id ? "var(--color-ink)" : "var(--color-sunk)",
                color: w === s.id ? "var(--color-paper)" : "var(--color-ink-3)",
                transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
              }}>{s.label}</button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={set.id}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.26, 0.02, 0.23, 0.94] }}
        >
          {set.quiet ? (
            <div style={{ padding: "14px", borderTop: "1px solid var(--color-line-2)" }}>
              <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                Nothing was named in the last {set.label.toLowerCase()}. A quiet window is a fact about the market, not a gap.
              </span>
            </div>
          ) : (<>
            {/* ⛔ ROUND THREE W6 · THE THIN CASE. A list where every score is one
                is not a ranking, and printing it under a numbered column said it
                was. The refusal names the condition and the fallback: the order
                is by opens, and an open is a row. */}
            {set.thin && (
              <div style={{ padding: "10px 14px", borderTop: "1px solid var(--color-line-2)", background: "var(--color-sunk)" }}>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  Each of these was named once in the last {set.label.toLowerCase()}. With every score tied there is no
                  ranking to read — they are ordered by opens, and an open is a row.
                </span>
              </div>
            )}
            {set.rows.map((r, i) => (
            <Link key={r.code} href={`/brick/${r.code}`}>
              <div className="row-hover" style={{
                display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 10, alignItems: "center",
                padding: "10px 14px", borderTop: "1px solid var(--color-line-2)",
              }}>
                <span className="fig" style={{
                  width: 22, height: 22, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
                  background: "var(--color-sunk)", fontSize: 10, fontWeight: 700, color: "var(--color-ink-3)",
                }}>{i + 1}</span>
                <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title}</span>
                  <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{r.code} · {r.gbp}</span>
                </span>
                <span style={{ display: "grid", gap: 1, justifyItems: "end" }}>
                  <span className="fig" data-figure={String(r.refs)} style={{ fontSize: 13, fontWeight: 800, color: r.hue }}>{r.refs}</span>
                  <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>
                    {r.refs === 1 ? "mention" : "mentions"} · {r.opens} opens
                  </span>
                </span>
              </div>
            </Link>
          ))}
          </>)}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** J2 · one item at a time, rotating, each opening onto the row it came from. */
export function Breaking({ rows, meta }: { rows: BreakRow[]; meta: BreakMeta }) {
  const reduced = useReducedMotion();
  const [i, setI] = React.useState(0);
  const [held, setHeld] = React.useState(false);
  /* ⛔ 9V · FALSE UNTIL THE FIRST ROTATION, AND THAT IS STANDING RULE 1, NOT A
     TASTE. `ScrambleText` runs its effect on MOUNT as well as on change, so
     left at its default the leading headline of the Wire would be a field of
     nonsense characters for six hundred milliseconds after hydration — a page
     that arrives illegible, which is the exact fault V-H1 spent this round
     rooting out, in letters instead of opacity. `active={false}` calls the
     instance's own `.finish()`, so the first headline is simply the headline.
     It scrambles from the SECOND item on, when a scramble is describing
     something that actually happened: the strip moved. */
  const [rotated, setRotated] = React.useState(false);

  React.useEffect(() => {
    if (reduced || held || rows.length < 2) return;
    const t = setInterval(() => { setRotated(true); setI((k) => (k + 1) % rows.length); }, 5200);
    return () => clearInterval(t);
  }, [reduced, held, rows.length]);

  if (!rows.length) return null;
  const r = rows[i];

  return (
    <div onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      style={{ background: "var(--color-brand-deep)", color: "var(--color-oink)", borderRadius: "var(--r-card)", overflow: "hidden" }}>
      <div style={{ padding: "11px 14px 8px", display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
        {/* ⛔ ROUND THREE W5 · THE LIVE DOT PULSED OVER A FOUR-DAY-OLD ITEM.
            A pulse is a claim that something is happening now. It is drawn only
            when the newest thing in the strip is from the last six hours; every
            other time the dot is still and the head says how old the newest item
            actually is. A market this size has quiet days and a strip that
            cannot admit one is a strip nobody will believe on a loud one. */}
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <span className={meta.live ? "tape-pulse" : undefined}
            style={{ width: 6, height: 6, borderRadius: "var(--r-pill)", flex: "0 0 auto",
                     background: meta.live ? "var(--color-brand)" : "var(--color-oink-3)" }} />
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".15em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>Breaking</span>
          <span className="fig" style={{ fontSize: 10, color: "var(--color-oink-3)", letterSpacing: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {meta.live ? "live" : meta.newest ? `newest ${meta.newest} ago` : meta.window}
          </span>
        </span>
        <span style={{ display: "flex", gap: 0 }}>
          {rows.slice(0, 8).map((x, k) => (
            /* The dot stays 5px — it is a mark, not a button — and the thumb
               gets a 32px column around it. Visual size and target size are
               two different measurements and only one of them is for the eye. */
            <button key={x.id} type="button" aria-label={`Item ${k + 1}`} onClick={() => setI(k)}
              style={{ height: 32, display: "grid", placeItems: "center", background: "transparent", padding: "0 3px" }}>
              <span style={{
                display: "block", width: k === i ? 14 : 5, height: 5, borderRadius: 3,
                background: k === i ? "var(--color-brand)" : "rgba(255,255,255,.24)",
                transition: "width var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
              }} />
            </button>
          ))}
        </span>
      </div>
      <Link href={r.href}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={r.id}
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: [0.26, 0.02, 0.23, 0.94] }}
            style={{ padding: "0 14px 14px", display: "grid", gap: 5 }}
          >
            {/* ⛔ 9V · V-F2 · THE HEADLINE RESOLVES OUT OF NOISE.
                MOTION SOURCE · Motion+'s `ScrambleText`, motion://docs/react/
                react-scramble-text, resolved through the MCP and its compiled
                source read in `node_modules/motion-plus/dist/es/components/
                ScrambleText/index.mjs` — it holds the string in a motion value
                initialised to the real text, so the served markup is the
                sentence and never a placeholder.

                ⛔ WHY HERE AND NOWHERE ELSE IN THE PRODUCT. A scramble is a
                teleprinter, and this is the one object in twenty-three tabs
                that is literally a wire service: a strip that replaces its own
                lead every few seconds with whatever the record just did. The
                mechanism IS the metaphor, which is the test §④ sets. Anywhere
                else in Pantara it would be decoration on a ledger.

                ⚑ The DETAIL line below it does not scramble — two lines
                resolving at once is noise, and the detail is the part a reader
                is actually trying to read. */}
            <ScrambleText as="span" active={rotated && !reduced}
              duration={0.45} interval={0.03}
              style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.022em", lineHeight: 1.25, color: r.hue }}
            >{r.headline}</ScrambleText>
            <span style={{ fontSize: 13, color: "var(--color-oink-2)", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{r.detail}</span>
            <span style={{ fontSize: 11.5, color: "var(--color-oink-3)" }}>from the record · {r.ago} · {meta.window}</span>
          </motion.div>
        </AnimatePresence>
      </Link>
    </div>
  );
}
