"use client";
import * as React from "react";
import { useReducedMotion } from "motion/react";
import { Monolith } from "./Monolith";

/* THE ASK — the box you type in IS the surface.
   His words: "the textbox maybe with cool animations centre, with usage and
   credit on some other part which is positioned in the smart manner."

   Research: OHZI (refero style 7524da9c) floats an emissive form behind centred
   type on a near-black void and puts nothing else on the screen. Lusion
   (15c1f822) frames its 3D forms rather than bleeding them. Suno (9844e7bf)
   makes the input a subdued translucent panel with the primary action as the
   brightest object.

   So: the monolith drifts behind, the field is the centre line, the allowance
   sits in the corner where it can be checked and not read, and typing makes the
   whole field rise and the form behind it brighten. */

export function AskBox({
  allowance, used, examples,
}: { allowance: number; used: number; examples: string[] }) {
  const reduced = useReducedMotion();
  const [v, setV] = React.useState("");

  const live = v.trim().length > 0;

  const left = Math.max(0, allowance - used);
  const pct = Math.min(1, used / Math.max(1, allowance));

  return (
    <div style={{
      position: "relative", borderRadius: "var(--r-room)", overflow: "hidden",
      background: "var(--color-brand-deep)", color: "var(--color-oink)",
      minHeight: "calc(100dvh - var(--topbar) - 120px)",
      display: "grid", placeItems: "center", padding: "clamp(28px, 5vw, 72px)",
    }}>
      {/* the form in the void */}
      <div aria-hidden style={{
        position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none",
        opacity: live ? 0.82 : 0.6, transform: live && !reduced ? "scale(1.05)" : "scale(1)",
        transition: "opacity 420ms var(--ease-out), transform 620ms cubic-bezier(.16,1,.3,1)",
      }}>
        <Monolith size={860} count={15} />
      </div>
      {/* the scrim: OHZI's form sits BEHIND the type, never across it */}
      <span aria-hidden style={{
        position: "absolute", inset: 0, pointerEvents: "none",
        background: "radial-gradient(58% 46% at 50% 46%, rgba(22,12,39,.93) 0%, rgba(22,12,39,.72) 46%, rgba(22,12,39,0) 78%)",
      }} />

      <div style={{ position: "relative", width: "min(760px, 100%)", display: "grid", gap: 26, justifyItems: "center", textAlign: "center" }}>
        <span className="arrive" style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".18em", textTransform: "uppercase", color: "var(--color-oink-3)" }}>
          Pantara Analyst
        </span>
        <h1 className="display arrive" style={{ fontSize: "clamp(34px, 5.6vw, 70px)", textWrap: "balance", ["--delay" as string]: "60ms" }}>
          Say what you want<br />in a sentence.
        </h1>

        <form
          className="arrive"
          onSubmit={(e) => { e.preventDefault(); if (live) window.location.href = `/analyst?q=${encodeURIComponent(v.trim())}#ask`; }}
          style={{
            transform: live && !reduced ? "translateY(-4px)" : "none",
            ["--delay" as string]: "120ms",
            width: "100%", display: "flex", gap: 10, alignItems: "center",
            padding: 10, borderRadius: 20,
            background: "color-mix(in srgb, #fff 9%, var(--color-brand-deep))",
            backdropFilter: "blur(10px)",
            outline: live ? "2px solid var(--color-brand)" : "2px solid rgba(255,255,255,.12)",
            outlineOffset: -1,
            transition: "outline-color 200ms var(--ease-out), background-color 200ms var(--ease-out), transform 320ms var(--ease-out)",
          }}>
          <span style={{ position: "relative", flex: 1, minWidth: 0, display: "grid" }}>
            <input value={v} onChange={(e) => setV(e.target.value)} aria-label="Ask the analyst"
              style={{ gridArea: "1 / 1", fontSize: "clamp(15px, 1.5vw, 18px)", padding: "0 14px", minHeight: 48, color: "var(--color-oink)", background: "transparent" }} />
            {!live && (
              <span style={{ gridArea: "1 / 1", padding: "0 14px", display: "flex", alignItems: "center", pointerEvents: "none", overflow: "hidden" }}>
                <span style={{ fontSize: "clamp(15px, 1.5vw, 18px)", color: "var(--color-oink-3)", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>
                  Say what you want, or ask it anything
                </span>
              </span>
            )}
          </span>
          <button type="submit" disabled={!live} style={{
            height: 48, padding: "0 24px", borderRadius: 13, fontSize: 15, fontWeight: 700,
            background: live ? "var(--color-brand)" : "rgba(255,255,255,.1)",
            color: live ? "#fff" : "var(--color-oink-3)",
            cursor: live ? "pointer" : "default",
            transition: "background-color 200ms var(--ease-out), color 200ms var(--ease-out)",
          }}>Ask</button>
        </form>

        <div className="arrive" style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", ["--delay" as string]: "160ms" }}>
          {examples.map((ex, k) => (
            <button key={ex} type="button" onClick={() => setV(ex)}
              style={{
                height: 34, padding: "0 14px", borderRadius: 10, fontSize: 12.5, fontWeight: 600,
                background: "rgba(255,255,255,.08)", color: "var(--color-oink-2)",
                transition: "background-color var(--d-fast) var(--ease-out), color var(--d-fast) var(--ease-out)",
              }}
              className="ask-eg">{ex}</button>
          ))}
        </div>

        <span className="arrive" style={{ fontSize: 14, color: "var(--color-oink-2)", maxWidth: "48ch", lineHeight: 1.45, ["--delay" as string]: "200ms" }}>
          It breaks an objective into priced jobs, and finds people on what they finished.
        </span>
      </div>

      {/* the allowance: in the corner, where it is checked and not read */}
      <div style={{
        position: "absolute", right: "clamp(16px, 2.4vw, 28px)", bottom: "clamp(16px, 2.4vw, 28px)",
        display: "grid", gap: 7, justifyItems: "end", pointerEvents: "none",
      }}>
        <span style={{ display: "inline-flex", alignItems: "baseline", gap: 7 }}>
          <span className="fig" data-figure={String(left)} style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.03em" }}>{left}</span>
          <span style={{ fontSize: 12, color: "var(--color-oink-3)" }}>units left this month</span>
        </span>
        <span style={{ width: 132, height: 3, borderRadius: 99, background: "rgba(255,255,255,.14)", display: "block", overflow: "hidden" }}>
          <span className="grow-x" style={{ display: "block", height: "100%", width: `${pct * 100}%`, background: "var(--color-brand)", borderRadius: 99 }} />
        </span>
      </div>
    </div>
  );
}
