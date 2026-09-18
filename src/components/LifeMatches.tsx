"use client";
import * as React from "react";
import { DOMAIN_HUE } from "@/lib/palette";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Avatar } from "./Picture";
import { Icon } from "./icons";

/* L3 · THE MATCH DECK.
   Research: Delphi (refero style 7f19b230) — warm parchment, a refined display
   headline, floating cards with tightly cropped human presence, barely-there
   shadows, a calm rhythm. Portrait (0a8a4374) — rounded tiles, a soft chromatic
   edge, a curated collage rather than a table.

   A place about people must not look like a ledger with different rows. So this
   is a deck, not a grid: cards you go through one at a time, each naming why it
   was put in front of you, with two actions — ask for an introduction through
   somebody you have both worked with, or pass.

   Passing is remembered for the session and the card leaves; nothing is ranked
   by how recently anybody logged in. */

export type MatchRow = {
  handle: string; name: string; place: string; line: string; reason: string;
  mutual: boolean;
  offers: { id: string; label: string; hue: string }[];
  wants: { id: string; label: string; hue: string }[];
  fields: string[];
  via: { handle: string; name: string }[];
  direct: boolean;
  confirmed: number;
};

export function LifeMatches({ rows }: { rows: MatchRow[] }) {
  const reduced = useReducedMotion();
  /* The deck is complete in the served HTML. The entrance belongs to cards that
     ARRIVE — a filter changing, a pass being undone — never to the first paint. */
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => { setMounted(true); }, []);
  const [passed, setPassed] = React.useState<string[]>([]);
  const [asked, setAsked] = React.useState<string[]>([]);
  const live = rows.filter((r) => !passed.includes(r.handle));

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
        <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.022em" }}>
          {live.length} {live.length === 1 ? "person fits" : "people fit"}
        </span>
        {passed.length > 0 && (
          <button type="button" onClick={() => setPassed([])} style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
            Bring back the {passed.length} you passed
          </button>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(330px, 1fr))", gap: 14 }}>
        <AnimatePresence mode="popLayout">
          {live.map((r, i) => (
            <motion.div key={r.handle} layout
              initial={mounted && !reduced ? { opacity: 0, y: 14 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: -10 }}
              transition={{ type: "spring", stiffness: 300, damping: 28, delay: reduced ? 0 : Math.min(i * 0.03, 0.2) }}
            >
              <Card r={r} asked={asked.includes(r.handle)}
                onAsk={() => setAsked((a) => [...a, r.handle])}
                onPass={() => setPassed((p) => [...p, r.handle])} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Card({ r, asked, onAsk, onPass }: { r: MatchRow; asked: boolean; onAsk: () => void; onPass: () => void }) {
  const reduced = useReducedMotion();
  return (
    <div style={{
      background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 20,
      display: "grid", gap: 14, alignContent: "start", height: "100%",
      outline: r.mutual ? "2px solid var(--color-d-ds)" : "none", outlineOffset: -2,
    }}>
      <div style={{ display: "flex", gap: 13, alignItems: "flex-start", minWidth: 0 }}>
        <Avatar handle={r.handle} size={52} />
        <div style={{ display: "grid", gap: 3, minWidth: 0, flex: 1 }}>
          <Link href={`/record/${r.handle}`}>
            <span style={{ fontSize: 16.5, fontWeight: 700, letterSpacing: "-0.024em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>{r.name}</span>
          </Link>
          <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>
            {r.place} · <span className="fig">{r.confirmed}</span> confirmed
          </span>
        </div>
        {r.mutual && (
          <span style={{
            flex: "0 0 auto", fontSize: 10.5, fontWeight: 700, padding: "4px 9px", borderRadius: "var(--r-xs)",
            /* ⛔ ROUND NINE · white on the DS solid measured 2.22:1. `solid`
               fills and `deep` writes — the rule this product states and this
               badge broke on the one word it exists to shout. */
            background: DOMAIN_HUE.DS.room, color: DOMAIN_HUE.DS.deep, letterSpacing: ".04em",
          }}>BOTH WAYS</span>
        )}
      </div>

      <span style={{ fontSize: 14, lineHeight: 1.5, color: "var(--color-ink-2)" }}>“{r.line}”</span>

      <div style={{ display: "grid", gap: 8 }}>
        <Row label="Offering" items={r.offers} />
        <Row label="Looking for" items={r.wants} />
      </div>

      {r.fields.length > 0 && (
        <span style={{ fontSize: 12, color: "var(--color-ink-3)" }}>
          Confirmed work in {r.fields.join(", ")}
        </span>
      )}

      {/* the reason is not optional — a match that cannot say why it was made is
          an advertisement */}
      <span style={{
        fontSize: 12.5, fontWeight: 600, padding: "9px 12px", borderRadius: "var(--r-xs)",
        /* the same fault as the chips above: Peach solid on 12% of itself
           is 2.03:1, and Peach ships a room and a deep for exactly this */
        background: r.mutual ? "var(--color-d-ds-room)" : "var(--color-sunk)",
        color: r.mutual ? "var(--color-d-ds-deep)" : "var(--color-ink-2)", lineHeight: 1.4,
      }}>{r.reason}</span>

      <div style={{ display: "grid", gap: 8, marginTop: "auto" }}>
        {r.via.length > 0 ? (
          <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
            {r.via.map((v) => v.name).join(", ")} {r.via.length === 1 ? "has" : "have"} worked with both of you
          </span>
        ) : (
          <span style={{ fontSize: 12, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
            {r.direct
              ? "You share nobody. They accept a direct ask."
              : "You share nobody, and they do not take direct asks. Work with somebody they have worked with first."}
          </span>
        )}

        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={onAsk} disabled={asked || (!r.via.length && !r.direct)}
            style={{
              flex: 1, height: 40, borderRadius: "var(--r-xs)", fontSize: 13.5, fontWeight: 700,
              display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
              background: asked ? "var(--color-verified-room)" : (!r.via.length && !r.direct) ? "var(--color-sunk)" : "var(--color-ink)",
              color: asked ? "var(--color-verified)" : (!r.via.length && !r.direct) ? "var(--color-ink-4)" : "var(--color-paper)",
              cursor: asked || (!r.via.length && !r.direct) ? "default" : "pointer",
              transition: "background-color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui), color var(--motion-ui-transition-ui-duration) var(--motion-ui-transition-ui)",
            }}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={asked ? "on" : "off"}
                initial={reduced ? false : { opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -7 }}
                transition={{ duration: 0.22, ease: [0.26, 0.02, 0.23, 0.94] }}
                style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                {asked && <Icon name="onboarding" size={14} />}
                {asked ? "Asked" : r.via.length ? "Ask for an introduction" : "Ask them directly"}
              </motion.span>
            </AnimatePresence>
          </button>
          <button type="button" onClick={onPass} aria-label={`Pass on ${r.name}`}
            style={{
              width: 44, height: 40, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
              background: "var(--color-sunk)", color: "var(--color-ink-3)",
            }}>
            <Icon name="close" size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

/** `var(--color-d-gr)` → `var(--color-d-gr-room)`. Every domain token ships
 *  all three steps, so the step is a suffix and never a second lookup. */
const step = (v: string, s: "room" | "deep") =>
  /^var\(--color-d-[a-z]{2}\)$/.test(v) ? v.replace(/\)$/, `-${s})`) : v;

function Row({ label, items }: { label: string; items: { id: string; label: string; hue: string }[] }) {
  return (
    <span style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
      <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-ink-3)", minWidth: 74 }}>{label}</span>
      <span style={{ display: "flex", gap: 6, flexWrap: "wrap", flex: 1 }}>
        {items.map((x) => (
          /* ⛔ ROUND THREE · SOLID FILLS, DEEP WRITES. These chips set the
             field's SOLID as type on a 14% tint of itself, which is the one
             combination the palette does not support: measured on /life,
             "Will make introductions" on Lime read 1.91:1, "Open to
             collaborating" on Amber 1.94, "Will teach a field" on Peach 1.99,
             "Investing" on Gold 2.31 — twenty strings, one cause. Every hue in
             this product ships three steps for exactly this: the room fills,
             the deep writes, and the solid is for marks and grounds. */
          <span key={x.id} style={{
            fontSize: 11.5, fontWeight: 650, padding: "4px 10px", borderRadius: "var(--r-xs)",
            background: step(x.hue, "room"), color: step(x.hue, "deep"),
          }}>{x.label}</span>
        ))}
      </span>
    </span>
  );
}
