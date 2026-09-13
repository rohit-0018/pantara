import * as React from "react";
import Link from "next/link";
import { Room } from "./Room";
import { Icon, type IconName } from "./icons";

/* THE DOORWAY — the first screen of every surface.
   Research: Netflix Tudum (9a2c4b14) puts the mark, one line of purpose and one
   live state chip on the centre line, then drops straight into large, separately
   coloured, icon-led tiles that ARE the choices — no paragraph, no chrome, and a
   stranger knows what the place is for and what it holds before scrolling. Wiza
   (d01a1fa0) centres the heading and its one control above the fold and pushes
   every comparison below it. Both say the same thing: the purpose is a line and a
   set of doors, never an explanation.

   So: name, question, live proof, one action, and the ways in. Everything else on
   the surface lives underneath it. */

export type Way = {
  href: string; name: string; icon: IconName;
  figure?: string; label?: string; accent?: string; active?: boolean;
};

export function Doorway({
  eyebrow, icon, job, fact, hue, state, actions, ways, aside, tone = "hue", lit,
}: {
  eyebrow: string;
  icon: IconName;
  job: React.ReactNode;
  fact?: string;
  hue: { solid: string; room: string; deep: string };
  state?: { figure: string; label: string }[];
  actions?: React.ReactNode;
  ways?: Way[];
  aside?: React.ReactNode;
  tone?: "hue" | "dark";
  lit?: boolean;
}) {
  const ground = tone === "dark" ? "var(--color-brand-deep)" : hue.room;
  return (
    <Room tone={tone} hue={hue} lit={lit} style={{ borderRadius: "var(--r-room)" }}>
      {/* The doorway owns the first screen. Everything else on the surface is
          below it, which is the whole point of ④. */}
      <div style={{
        display: "grid", gap: "clamp(22px, 3vw, 34px)", justifyItems: "center", textAlign: "center",
        minHeight: "calc(100dvh - var(--topbar) - 120px)", alignContent: "center",
      }}>
        <div className="arrive" style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
          <span style={{
            width: 26, height: 26, borderRadius: 8, background: hue.solid, color: "#fff",
            display: "grid", placeItems: "center",
          }}><Icon name={icon} size={15} /></span>
          <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.17em", textTransform: "uppercase", color: "var(--room-ink-2)" }}>
            {eyebrow}
          </span>
        </div>

        <div style={{ display: "grid", gap: 14, justifyItems: "center", maxWidth: 880 }}>
          <h1 className="display arrive" style={{ fontSize: "clamp(36px, 6vw, 74px)", textWrap: "balance", ["--delay" as string]: "50ms" }}>
            {job}
          </h1>
          {fact && (
            <p className="arrive" style={{ fontSize: 16.5, color: "var(--room-ink-2)", lineHeight: 1.4, maxWidth: "46ch", ["--delay" as string]: "90ms" }}>
              {fact}
            </p>
          )}
        </div>

        {state && state.length > 0 && (
          <div className="arrive" style={{ display: "flex", gap: "clamp(20px, 4vw, 52px)", flexWrap: "wrap", justifyContent: "center", ["--delay" as string]: "120ms" }}>
            {state.map((s) => (
              <span key={s.label} style={{ display: "grid", gap: 2, justifyItems: "center" }}>
                <span className="fig" data-figure={s.figure} style={{ fontSize: "clamp(26px, 3vw, 34px)", fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1 }}>{s.figure}</span>
                <span style={{ fontSize: 12, color: "var(--room-ink-2)" }}>{s.label}</span>
              </span>
            ))}
          </div>
        )}

        {actions && (
          <div className="arrive" style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", ["--delay" as string]: "150ms" }}>
            {actions}
          </div>
        )}

        {ways && ways.length > 0 && (
          <div style={{
            display: "grid", gap: 10, width: "100%",
            gridTemplateColumns: `repeat(auto-fit, minmax(${ways.length > 4 ? 168 : 196}px, 1fr))`,
            textAlign: "left",
          }}>
            {ways.map((w, i) => (
              <Link key={`${i}-${w.href}`} href={w.href} className="way arrive" style={{
                display: "grid", gap: 12, alignContent: "start", padding: 16, borderRadius: 20,
                background: w.active
                  ? (w.accent ?? hue.solid)
                  : `color-mix(in srgb, ${w.accent ?? hue.solid} ${tone === "dark" ? 26 : 11}%, ${ground})`,
                color: w.active ? "#fff" : undefined,
                ["--way-lit" as string]: w.active ? (w.accent ?? hue.solid) : `color-mix(in srgb, ${w.accent ?? hue.solid} ${tone === "dark" ? 38 : 19}%, ${ground})`,
                ["--delay" as string]: `${180 + i * 45}ms`,
              }}>
                <span style={{
                  width: 34, height: 34, borderRadius: 10, display: "grid", placeItems: "center",
                  background: w.active ? "rgba(255,255,255,.22)" : `color-mix(in srgb, ${w.accent ?? hue.solid} ${tone === "dark" ? 62 : 26}%, ${ground})`,
                  color: w.active || tone === "dark" ? "#fff" : w.accent ?? hue.deep,
                }}><Icon name={w.icon} size={18} /></span>
                <span style={{ display: "grid", gap: 3 }}>
                  <span style={{ fontSize: 14.5, fontWeight: 700, letterSpacing: "-0.02em" }}>{w.name}</span>
                  {w.figure !== undefined && (
                    <span style={{ display: "grid", gap: 1 }}>
                      <span className="fig" data-figure={w.figure} style={{ fontSize: 19, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.15 }}>{w.figure}</span>
                      {w.label && <span style={{ fontSize: 11.5, color: w.active ? "rgba(255,255,255,.86)" : "var(--room-ink-2)", lineHeight: 1.3 }}>{w.label}</span>}
                    </span>
                  )}
                </span>
              </Link>
            ))}
          </div>
        )}

        {aside}
      </div>
    </Room>
  );
}
