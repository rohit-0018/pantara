/* ─── ROUND 24 · H2 · THE CUTTER SAID NO, AND THE DESK SAYS WHAT WOULD PASS ──

   ⛔ **A REFUSAL IS A SURFACE, NOT AN ERROR.** *`ask.ts` settled this for the
   Analyst in round three — "a refusal that says what it CAN answer, rather than
   a plausible paragraph" — and `geo`'s `G11` made it a law inside that module:
   every refusal says what would make it pass.* **This is the first time it
   leaves the GEO module.**

   ⛔ **AND IT IS ITS OWN COMPONENT RATHER THAN A BRANCH INSIDE `MakeDesk`.**
   *The desk is a cut: three shapes, a configuration table, prices, a post
   control. With no cut there is no desk — mounting one and hiding nine tenths
   of it is how a surface ends up with half its state unreachable.*

   ── THE COMPOSITION · `notes/cut-sources.md` ② ──────────────────────────────

   Refero `355bf55f` (Jace AI), image opened: **the field, then immediately
   under it a full-width helper row — a mark on the left, the words on the
   right.** ⚑ **Here it is the same row carrying a refusal instead of a tip**,
   which is the whole reason that place was chosen in `H1`: the thing that
   answers sits with the thing you typed.

   ⛔ **NO JAVASCRIPT.** *It is a `GET` form to this same route, so the refusal
   state works with scripting off and a re-ask is a navigation exactly as a cut
   is.* `walk`'s no-JS pass is the reason this is not a click handler.        */
import { Btn } from "./prim";

export function CutRefused({ objective, says, wouldPass, hue }: {
  objective: string;
  says: string;
  wouldPass: string;
  hue: { solid: string; room: string; deep: string };
}) {
  return (
    <div style={{ display: "grid", gap: 0 }} data-objective={objective} data-refused="">
      <section style={{
        background: hue.room, borderRadius: "var(--r-room)", padding: "40px clamp(20px, 4vw, 52px) 34px",
        display: "grid", gap: 24,
      }}>
        <div style={{ display: "grid", gap: 10, justifyItems: "center", textAlign: "center" }}>
          <h1 style={{
            fontFamily: "var(--font-display)", fontSize: "clamp(32px, 4.6vw, 52px)",
            letterSpacing: "-0.04em", lineHeight: 1.02, margin: 0, color: hue.deep,
          }}>Make the work</h1>
          <p style={{ fontSize: 15, color: hue.deep, margin: 0, maxWidth: "56ch", lineHeight: 1.5 }}>
            Describe what you need. It comes back as priced jobs, in the order they have to happen.
          </p>
        </div>

        <form method="get" action="/make" style={{
          background: "var(--color-surface)", borderRadius: "var(--r-card)",
          outline: "2px solid var(--color-ink)", outlineOffset: -2,
          padding: "16px 18px 12px", display: "grid", gap: 10, maxWidth: 780, width: "100%", justifySelf: "center",
        }}>
          <label htmlFor="mk-ask" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
            What do you need done?
          </label>
          <textarea id="mk-ask" name="ask" defaultValue={objective} rows={3}
            style={{
              width: "100%", resize: "vertical", minHeight: 74, border: 0, outline: "none", padding: 0,
              background: "transparent", fontSize: 15, lineHeight: 1.5, color: "var(--color-ink)", fontFamily: "inherit",
            }} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 11.5, color: "var(--color-ink-3)" }}>
              <span aria-hidden style={{ width: 7, height: 7, borderRadius: 2, background: "var(--color-brand)" }} />
              Pantara Analyst · 3 credits a cut
            </span>
            <Btn tone="solid" size="sm" type="submit">Cut it into jobs</Btn>
          </div>

          {/* ⛔ THE REFUSAL, IN THE ROW `H1` PUT THE CAVEAT IN. Two sentences and
              they are different KINDS: what it could not do, and what would
              make it possible. A refusal that only says no is a wall. */}
          <span className="mk-example" data-refusal="">
            <b className="fig">cannot cut</b>
            <i>{says}</i>
          </span>
        </form>

        <p style={{ fontSize: 13, color: hue.deep, margin: 0, textAlign: "center", maxWidth: "70ch", justifySelf: "center", lineHeight: 1.5 }}>
          {wouldPass}
        </p>
      </section>
    </div>
  );
}
