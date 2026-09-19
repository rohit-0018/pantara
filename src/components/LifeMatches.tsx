"use client";
import * as React from "react";
import { DOMAIN_HUE } from "@/lib/palette";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { Carousel, useTickerItem } from "motion-plus/react";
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
  /** ⛔ §M7 · their own contact rule, read once in `lib/reach.ts` and carried
   *  here rather than recomputed per surface. */
  reach: { ok: boolean; why: string; route: "direct" | "introduction" | "room" | "closed" };
};

export function LifeMatches({ rows }: { rows: MatchRow[] }) {
  /* ⛔ `mounted` IS GONE WITH THE GRID IT GUARDED. It existed so the grid's
     per-card entrance fired only for cards that ARRIVE and never on first
     paint — the right rule for a grid, and the deck does not have the problem:
     the Carousel's own track is complete in the served HTML and a passed card
     leaves by the track closing, which is a layout change rather than an
     entrance. A guard whose subject has been deleted is a line nobody can
     reason about later. */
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
          <button type="button" onClick={() => setPassed([])} style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
            Bring back the {passed.length} you passed
          </button>
        )}
      </div>

      {/* ─── ROUND 13 · §④ · IT IS A DECK NOW, WHICH IS WHAT THIS FILE'S OWN
          HEADER HAS CLAIMED SINCE THE DAY IT WAS WRITTEN ────────────────────

          ⛔ THE COMMENT AND THE CODE DISAGREED, AND THE COMMENT WAS RIGHT.
          Forty lines up: *"A place about people must not look like a ledger
          with different rows. So this is a deck, not a grid: cards you go
          through one at a time."* The code under it was
          `repeat(auto-fill, minmax(330px, 1fr))` — a grid, four wide at 1440,
          which is a ledger with different rows. Nobody caught it because the
          header is the most confident paragraph in the file.

          MOTION SOURCE · Motion+ `Carousel` with `useTickerItem`,
          motion://examples/react/carousel-coverflow (MotionScore A), resolved
          through the MCP:

              const { offset, props } = useTickerItem()
              const { rotateY, scale } = useTransform(offset, [-200, 0, 200], {
                rotateY: [20, 0, -20], scale: [0.7, 1, 0.7] })
              <motion.li {...props} style={{ ...props.style, zIndex }}>

          `useTickerItem` had ZERO uses in this product. `Carousel` had one, and
          this is not that one: `Room.tsx` uses the component as a plain pager,
          where this transforms every item by its own distance from centre,
          which is the mechanism the example is actually about.

          ⛔ ONE CHANGE TO THE SOURCE, AND IT IS A LEGIBILITY DECISION, NOT A
          TASTE ONE. The example rotates 20° and scales to 0.7 at the edges.
          These cards carry a person's NAME, why they were put in front of you,
          and two actions — text that has to be readable while it is off-centre,
          because a deck you cannot read ahead in is a deck you stop turning.
          So: no rotation, and the scale floor is 0.88. The travel is the
          horizontal one, which the Carousel owns.

          AMPLITUDE, declared and measured (F2) · a card is 330px wide and one
          throw moves the track by its own width or more; the off-centre scale
          is a 12% change across ±330px of offset. Above 1100 the visible cards
          sit near zero offset, so the transform is a no-op where it would not
          help — it bites exactly where the grid used to stack.

          ⛔ AND IT IS THE SUBTRACTION, NOT ONLY THE MOTION. The grid painted
          every match at once: at 390 that is eleven 330px cards stacked into
          4,000px of scrolling, and `measure` counted /life at 29.5 bordered
          small objects per 100 text nodes, the worst ratio in the product. A
          deck shows one and a half. */}
      {/* ⛔ NO `overflow`, AND THE RENDERED PAGE IS WHY. The prop extends the
            track to the viewport edges, which is the right call for a logo
            strip and the wrong one here: the deck ran out under the fixed
            navigation rail on the left, so the first card was half a card. It
            stays inside the content column and `fade` does the edge instead —
            the source's own `.mask` gradient, as a prop. */}
      <Carousel
        className="life-deck"
        items={live.map((r) => (
          <DeckCard key={r.handle} r={r} asked={asked.includes(r.handle)}
            onAsk={() => setAsked((a) => [...a, r.handle])}
            onPass={() => setPassed((p) => [...p, r.handle])} />
        ))}
        gap={14} itemSize="manual" safeMargin={220} fade={72}
      />
    </div>
  );
}

/* one card, transformed by its own distance from the centre of the track */
function DeckCard(props: { r: MatchRow; asked: boolean; onAsk: () => void; onPass: () => void }) {
  const t = useTickerItem();
  /* ⛔ THE CAST, AND IT IS A DEPENDENCY FACT RATHER THAN A SHORTCUT.
     `motion-plus` ships its own nested copy of `motion-dom`, so the
     `MotionValue` it hands back is structurally identical to the one
     `motion/react` exports and NOMINALLY different — TypeScript refuses it on
     a private `current` field declared twice. Every value here is the same
     object at runtime. The alternative is an npm `overrides` entry that
     dedupes the nested copy, which is the right long-term fix and is not a
     thing to do in the middle of a visual round. */
  const offset = t.offset as unknown as MotionValue<number>;
  /* the same nominal-type split reaches the item props, whose `style` is typed
     against the nested copy's `MotionStyle`. One cast at the boundary rather
     than a cast per property. */
  const item = t.props as unknown as React.ComponentProps<typeof motion.li>;
  const reduced = useReducedMotion();
  const scale = useTransform(offset, [-330, 0, 330], [0.88, 1, 0.88]);
  const zIndex = useTransform(offset, (v) => Math.max(0, Math.round(1000 - Math.abs(v))));
  return (
    <motion.li {...item} style={{ ...(item.style as object), zIndex, listStyle: "none" }}>
      <motion.div style={reduced ? { width: 330 } : { width: 330, scale }}>
        <Card {...props} />
      </motion.div>
    </motion.li>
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
            <span style={{ fontSize: 17.5, fontWeight: 700, letterSpacing: "-0.024em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "block" }}>{r.name}</span>
          </Link>
          <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
            {r.place} · <span className="fig">{r.confirmed}</span> confirmed
          </span>
        </div>
        {r.mutual && (
          <span style={{
            flex: "0 0 auto", fontSize: 10, fontWeight: 700, padding: "4px 9px", borderRadius: "var(--r-xs)",
            /* ⛔ ROUND NINE · white on the DS solid measured 2.22:1. `solid`
               fills and `deep` writes — the rule this product states and this
               badge broke on the one word it exists to shout. */
            background: DOMAIN_HUE.DS.room, color: DOMAIN_HUE.DS.deep, letterSpacing: ".04em",
          }}>BOTH WAYS</span>
        )}
      </div>

      <span style={{ fontSize: 13, lineHeight: 1.5, color: "var(--color-ink-2)" }}>“{r.line}”</span>

      <div style={{ display: "grid", gap: 8 }}>
        <Row label="Offering" items={r.offers} />
        <Row label="Looking for" items={r.wants} />
      </div>

      {r.fields.length > 0 && (
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
          Confirmed work in {r.fields.join(", ")}
        </span>
      )}

      {/* the reason is not optional — a match that cannot say why it was made is
          an advertisement */}
      <span style={{
        fontSize: 13, fontWeight: 600, padding: "9px 12px", borderRadius: "var(--r-xs)",
        /* the same fault as the chips above: Peach solid on 12% of itself
           is 2.03:1, and Peach ships a room and a deep for exactly this */
        background: r.mutual ? "var(--color-d-ds-room)" : "var(--color-sunk)",
        color: r.mutual ? "var(--color-d-ds-deep)" : "var(--color-ink-2)", lineHeight: 1.4,
      }}>{r.reason}</span>

      <div style={{ display: "grid", gap: 8, marginTop: "auto" }}>
        {r.via.length > 0 ? (
          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
            {r.via.map((v) => v.name).join(", ")} {r.via.length === 1 ? "has" : "have"} worked with both of you
          </span>
        ) : (
          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
            {r.direct
              ? "You share nobody. They accept a direct ask."
              : "You share nobody, and they do not take direct asks. Work with somebody they have worked with first."}
          </span>
        )}

        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={onAsk} disabled={asked || (!r.via.length && !r.direct)}
            style={{
              flex: 1, height: 40, borderRadius: "var(--r-xs)", fontSize: 13, fontWeight: 700,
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
      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--color-ink-3)", minWidth: 74 }}>{label}</span>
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
