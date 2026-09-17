import * as React from "react";
import Link from "next/link";
import { Icon, type IconName } from "./icons";
import { LayerRail } from "./LayerRail";

/* THE LAYER — page two of a surface.
   Research: the Manus library (refero 2c79ca25) keeps one quiet line above a
   dense place — where you are on the left, the controls that change what you
   are looking at in the middle, nothing else. It never becomes a second
   navigation. Changing the filter re-filters the same surface in place, and a
   category with nothing in it says so rather than showing an empty grid.

   So a layer carries one sticky line: back to the doorway, the name of the
   layer you are in, and every sibling layer as a small pill so you can move
   sideways without going back. Under it the layer states what it holds and
   how many, at display weight, and then gets out of the way. */

export type Sibling = { href: string; name: string; icon?: IconName; count?: number; active?: boolean };

export function LayerBar({
  home, homeName, here, siblings, hue,
}: {
  home: string; homeName: string; here: string;
  siblings: Sibling[];
  hue: { solid: string; room: string; deep: string };
}) {
  return (
    <div style={{
      position: "sticky", top: "var(--topbar)", zIndex: 20,
      background: "var(--color-paper)", padding: "8px 0 10px",
      display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
    }}>
      <Link href={home} style={{ display: "inline-flex", alignItems: "center", gap: 8, flex: "0 0 auto" }}>
        <span style={{
          width: 28, height: 28, borderRadius: "var(--r-xs)", background: "var(--color-surface)",
          display: "grid", placeItems: "center",
        }} aria-hidden>
          <svg width="13" height="13" viewBox="0 0 13 13">
            <path d="M8 2.5L4 6.5l4 4" fill="none" stroke="var(--color-ink-2)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-ink-3)" }}>{homeName}</span>
      </Link>
      <span aria-hidden style={{ fontSize: 13, color: "var(--color-ink-3)" }}>/</span>
      {/* ⛔ solid used to write, on paper — 2.80:1. Shared chrome, so it was
          every route that uses a Layer. `deep` exists for every hue now. */}
      <span style={{ fontSize: 13.5, fontWeight: 700, color: hue.deep }}>{here}</span>

      <LayerRail>
        {siblings.map((s) => (
          <Link key={s.href} href={s.href} data-active={s.active ? "true" : undefined} style={{ flex: "0 0 auto" }}>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 7, height: 32, padding: "0 12px",
              borderRadius: 10, fontSize: 12.5, fontWeight: 600,
              /* and white on the solid at 2.95:1 — the active pill takes the
                 room/deep pair, which is the rule this product states. */
              background: s.active ? hue.room : "var(--color-surface)",
              color: s.active ? hue.deep : "var(--color-ink-2)",
              outline: s.active ? `1.5px solid ${hue.solid}` : undefined, outlineOffset: -1.5,
              transition: "background-color var(--d-fast) var(--ease-out), color var(--d-fast) var(--ease-out)",
            }}>
              {s.icon && <Icon name={s.icon} size={14} />}
              {s.name}
              {s.count !== undefined && (
                /* ⛔ ROUND THREE · 84% WHITE MIXED WITH THE HUE, SET ON THE
                   HUE'S OWN ROOM — 1.04:1, measured on /market/open,
                   /market/quiet and /market/returned. The count on the ACTIVE
                   lens, the one telling you how many rows you are looking at,
                   was the same colour as the pill under it. A mix toward white
                   on a pale ground is not a quieter ink, it is a disappearing
                   one. It takes the hue's `deep` like every other figure on a
                   room does, and the quiet is the 11px. */
                <span className="fig" style={{ fontSize: 11, fontWeight: 500, color: s.active ? hue.deep : "var(--color-ink-3)" }}>{s.count}</span>
              )}
            </span>
          </Link>
        ))}
      </LayerRail>
    </div>
  );
}

export function LayerHead({
  title, fact, figure, label, hue, icon, actions,
}: {
  title: string; fact?: string; figure?: string; label?: string;
  hue: { solid: string; room: string; deep: string }; icon?: IconName;
  actions?: React.ReactNode;
}) {
  return (
    <div className="arrive" style={{
      background: hue.room, color: hue.deep, borderRadius: "var(--r-room)",
      padding: "clamp(24px, 3.4vw, 40px) clamp(20px, 3vw, 38px)",
      display: "flex", justifyContent: "space-between", gap: 28, flexWrap: "wrap", alignItems: "flex-end",
      ["--room-ink-2" as string]: hue.deep,
    }}>
      <div style={{ display: "grid", gap: 12, maxWidth: 640, minWidth: 0 }}>
        {icon && (
          <span style={{ width: 30, height: 30, borderRadius: "var(--r-xs)", background: hue.solid, color: "#fff", display: "grid", placeItems: "center" }}>
            <Icon name={icon} size={17} />
          </span>
        )}
        <h1 className="display" style={{ fontSize: "clamp(30px, 4.4vw, 54px)", textWrap: "balance" }}>{title}</h1>
        {fact && <p style={{ fontSize: 15.5, color: "var(--room-ink-2)", lineHeight: 1.45, maxWidth: "52ch" }}>{fact}</p>}
        {actions && <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 2 }}>{actions}</div>}
      </div>
      {figure !== undefined && (
        <div style={{ display: "grid", gap: 2, justifyItems: "end", textAlign: "right" }}>
          <span className="fig" data-figure={figure} style={{ fontSize: "clamp(40px, 5.4vw, 68px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1 }}>{figure}</span>
          {label && <span style={{ fontSize: 13, color: "var(--room-ink-2)" }}>{label}</span>}
        </div>
      )}
    </div>
  );
}
