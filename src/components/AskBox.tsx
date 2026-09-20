"use client";
import * as React from "react";
import { PLAIN } from "@/lib/surfaces";
import { SpringNum } from "./draw";
import { useRouter } from "next/navigation";
import { Working } from "./Working";
import type { Step } from "@/lib/working";

/* THE ASK — the field is the anchor, and the working runs beside it.

   His words for this surface: "the textbox maybe with cool animations centre,
   with usage and credit on some other part which is positioned in the smart
   manner." And then, about what was here before: "the animation looks like AI
   generation. That is not refero as a fact."

   He was right. The monolith was a drifting glowing form invented at this desk,
   and it is gone.

   Opened instead:
     Meta AI (screen 1064b2fc) — an answer column paired with a STEPS trail that
       carries the evidence. That composition is the page: the ask on the left,
       what it did on the right, joined by nothing but alignment.
     Perplexity (style 5c7acdfb) — the FIELD is the visual anchor. It is the
       largest object, its border is subtle rather than bright, its controls are
       compact and sit inside it, and there is generous negative space around it.
       Accent appears only on the active detail.
     Krea (style 3a63b3fa) — the dark treatment: near-black, luminous white type,
       very subtle grey separations, no bloom and no atmospheric haze.

   The allowance stays in the corner, where it is checked and not read. */

/* ⛔ ROUND THREE · THE BOX SITS ON A TRANSLUCENT WHITE OVERLAY OVER THE DARK
   ROOM, and an overlay lightens what is under it — so the quiet on-dark token,
   which clears 4.80:1 against the room itself, fell to 3.21 against the room
   plus 5% of white. "Ask" and the one line of placeholder text on the product's
   single most prominent input. A token's contrast is a fact about a PAIR, and
   putting a translucent layer under it changes the pair. */
export function AskBox({
  allowance, used, examples, steps, rows,
}: { allowance: number; used: number; examples: string[]; steps: Step[]; rows: number }) {
  const [v, setV] = React.useState("");
  const field = React.useRef<HTMLInputElement>(null);
  const [runKey, setRunKey] = React.useState(0);

  const router = useRouter();
  const live = v.trim().length > 0;
  const left = Math.max(0, allowance - used);
  const pct = Math.min(1, used / Math.max(1, allowance));

  function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!live) return;
    /* ⛔ ROUND NINE · 1,466ms MEASURED, AND EVERY ONE OF THEM ARTIFICIAL.
       A 640ms `setTimeout` waited for a trail replay, and then
       `window.location.href` threw away the whole document and reloaded the
       app shell to reach a route Next can push to. A delay a person cannot
       skip, in front of a navigation that did not need to be one. The trail
       still replays — it just does not gate the move. */
    setRunKey((k) => k + 1);
    router.push(`/analyst?q=${encodeURIComponent(v.trim())}#ask`);
  }

  return (
    <div className="ask-room" style={{
      position: "relative", borderRadius: "var(--r-room)", overflow: "hidden",
      background: "var(--color-brand-deep)", color: "var(--color-oink)",
      padding: "clamp(24px, 4vw, 54px)",
      display: "grid", gridTemplateColumns: "minmax(0,1.15fr) minmax(0,.85fr)",
      gap: "clamp(24px, 4vw, 56px)", alignItems: "center",
    }}>
      {/* ── the ask ──────────────────────────────────────────────────── */}
      <div style={{ display: "grid", gap: 22, minWidth: 0, alignContent: "center" }}>
        <span className="arrive" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".18em", textTransform: "uppercase", color: "var(--color-oink-2)" }}>
          Pantara Analyst
        </span>
        <h1 className="display arrive" style={{ fontSize: "clamp(32px, 4.4vw, 58px)", textWrap: "balance", ["--delay" as string]: "60ms", lineHeight: 1.04 }}>
          Say what you want<br />in a sentence.
        </h1>
        {/* ⛔ ROUND ELEVEN · FB3 · THE FIRST SENTENCE ON THIS TAB WAS A CREDIT
            METER. "Say what you want in a sentence" is an instruction, not an
            answer to *what is this place for* — a stranger who has not yet
            been told the Analyst reads the record has no reason to believe
            the answer. ⚑ `surfaces.ts`'s `plain`, the same line the browser
            tab and the switcher carry; `FB6` found this copy already exists
            three times and disagrees, so a fourth would have been the fault. */}
        <p className="arrive" style={{ fontSize: 15, color: "var(--color-oink-2)", margin: 0, maxWidth: "44ch", lineHeight: 1.5, ["--delay" as string]: "110ms" }}>
          {PLAIN("analyst")}
        </p>

        <form className="arrive" onSubmit={ask} style={{
          ["--delay" as string]: "120ms",
          width: "100%", display: "flex", gap: 10, alignItems: "center",
          padding: 9, borderRadius: "var(--r-card)",
          background: "rgba(255,255,255,.05)",
          outline: live ? "1.5px solid var(--color-brand)" : "1.5px solid rgba(255,255,255,.14)",
          outlineOffset: -1,
          transition: "outline-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
        }}>
          <span style={{ position: "relative", flex: 1, minWidth: 0, display: "grid" }}>
            <input ref={field} value={v} onChange={(e) => setV(e.target.value)} aria-label="Ask the analyst"
              style={{ gridArea: "1 / 1", fontSize: "clamp(15px, 1.4vw, 17.5px)", padding: "0 12px", minHeight: 46, color: "var(--color-oink)", background: "transparent" }} />
            {!live && (
              <span style={{ gridArea: "1 / 1", padding: "0 12px", display: "flex", alignItems: "center", pointerEvents: "none", overflow: "hidden" }}>
                <span style={{ fontSize: "clamp(15px, 1.4vw, 17.5px)", color: "var(--color-oink-2)", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>
                  Say what you want, or ask it anything
                </span>
              </span>
            )}
          </span>
          {/* ⛔ ROUND 16 · §J1 · THE ASK BUTTON WAS INVISIBLE UNTIL YOU HAD
              ALREADY DECIDED TO USE IT. It went grey-on-dark while the box was
              empty — which is every arrival — so the Analyst, the surface the
              founder calls the conversation most of Pantara is used through,
              rendered with NO primary action on it. A control that appears
              only once you have worked out what to do has not told anybody
              what to do.

              ⛔ AND AN EMPTY PRESS IS NOT A DEAD PRESS, which is what walk
              rule 13 forbids. Pressing it with nothing typed puts the cursor
              in the box — the one thing a person who pressed "Ask" without a
              question actually wants. The button is the primary at rest, and
              it does something at rest. */}
          <button type={live ? "submit" : "button"}
            onClick={live ? undefined : (e) => { e.preventDefault(); field.current?.focus(); }}
            aria-label={live ? "Ask" : "Ask — type a question first"}
            style={{
              height: 46, padding: "0 22px", borderRadius: "var(--r-xs)", fontSize: 15, fontWeight: 700,
              background: "var(--color-brand)", color: "var(--color-ink)", cursor: "pointer",
              transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
            }}>Ask</button>
        </form>

        <div className="arrive" style={{ display: "flex", gap: 8, flexWrap: "wrap", ["--delay" as string]: "160ms" }}>
          {examples.map((ex) => (
            <button key={ex} type="button" onClick={() => setV(ex)}
              style={{
                height: 34, padding: "0 13px", borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: 600,
                background: "rgba(255,255,255,.07)", color: "var(--color-oink-2)",
                transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
              }}
              className="ask-eg">{ex}</button>
          ))}
        </div>

        <div className="arrive" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", ["--delay" as string]: "200ms" }}>
          <span style={{ display: "inline-flex", alignItems: "baseline", gap: 7 }}>
            {/* ⛔ 9V V-F1 · the credits figure is the one number on this hero
                that CHANGES while you are looking at it — every question spends
                one — so it is the one that most deserves to travel rather than
                be replaced. */}
            <SpringNum value={left} size={17.5} weight={700} />
            <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>credits left — one pool, shared with the Clerk</span>
          </span>
          <span style={{ width: 118, height: 3, borderRadius: "var(--r-pill)", background: "rgba(255,255,255,.14)", display: "block", overflow: "hidden" }}>
            <span className="grow-x" style={{ display: "block", height: "100%", width: `${pct * 100}%`, background: "var(--color-brand)", borderRadius: "var(--r-pill)" }} />
          </span>
        </div>
      </div>

      {/* ── the working, beside it ───────────────────────────────────── */}
      <div className="ask-trail" style={{ minWidth: 0, borderLeft: "1px solid rgba(255,255,255,.1)", paddingLeft: "clamp(20px, 3vw, 44px)" }}>
        <Working steps={steps} runKey={runKey} rows={rows} />
      </div>
    </div>
  );
}
