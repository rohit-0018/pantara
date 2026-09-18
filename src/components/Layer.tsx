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
              transition: "background-color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap), color var(--motion-ui-transition-snap-duration) var(--motion-ui-transition-snap)",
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

/* ⛔ ROUND THREE §5 · NINE LENSES, ONE ROOM, TO THE BYTE.
   Measured: all nine `LayerHead`s were `rgb(228,236,253)` on `rgb(26,63,143)`
   at 40px, 258–328px tall — the same azure room nine times, around nine
   different objects. That is "certain tabs are repetitive" with a hex value
   attached, and it was nine pages of it inside one tab. And `market.ts` has
   declared an `accent` for `cut`, `soon` and `returned` since round two while
   this component had no such prop, so the field was read by the door's tiles
   and died here.

   ⛔ THE ROOM IS THE ONE THING THAT SHOULD VARY AND IT WAS THE ONE THING THEY
   SHARED. Inverted: there is no room. Source, opened in full — 19–86, refero
   style 7a8c99db-5ce7-4fa4-b491-8f1fcac18991, which is the furthest thing in
   the corpus from a wall of coloured cards (BRIEF-4 §T) and whose entire
   mechanism is two lines from its own do/don't list: "structure content in
   tabular or list formats with clear 1px solid dividers" and "do not use a
   pageMaxWidth". Its page is a MONUMENTAL DISPLAY FIGURE over a full-bleed
   ruled list with 1px rules as the only structural device, and no cards at all.

   Taken: the monumental figure as the anchor, 1px rules as the only structure,
   and the lens's own accent as a 3px rule rather than a 300px fill. NOT taken:
   its black and white, its 0px radius, its 490px Montserrat, its single 400
   weight. Pantara is paper, ink and twelve hues.

   ⛔ It costs about 180px on every one of the nine, and the thing that now
   differs between them is what they are about. */
export function LayerHead({
  title, fact, figure, label, hue, icon, actions, accent,
}: {
  title: string; fact?: string; figure?: string; label?: string;
  hue: { solid: string; room: string; deep: string }; icon?: IconName;
  actions?: React.ReactNode;
  /** the lens's own colour — declared in `market.ts` since round two and read
   *  by nothing until now */
  accent?: string;
}) {
  const ink = accent ?? hue.solid;
  return (
    <div className="arrive lh" style={{ ["--lh-accent" as string]: ink }}>
      <div className="lh-fig">
        {figure !== undefined && (
          <>
            <span className="fig" data-figure={figure}>{figure}</span>
            {label && <i>{label}</i>}
          </>
        )}
      </div>
      <div className="lh-said">
        <span className="lh-name">
          {icon && (
            <span aria-hidden style={{ width: 22, height: 22, borderRadius: "var(--r-xs)", background: ink, color: "#fff", display: "grid", placeItems: "center", flex: "0 0 auto" }}>
              <Icon name={icon} size={13} />
            </span>
          )}
          <h1 className="display">{title}</h1>
        </span>
        {fact && <p>{fact}</p>}
      </div>
      {actions && <div className="lh-do">{actions}</div>}
    </div>
  );
}
