import * as React from "react";
import Link from "next/link";
import { Money, StateMark } from "./prim";
import { DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { TIMING_LABEL } from "@/lib/types";
import { paySplit, readiness, unlocks, depth, bricksOf, isClosed } from "@/lib/blocks";
import { BLOCK_BY_ID, BRICK_BY_CODE } from "@/lib/seed";
import { gbp } from "@/lib/fmt";
import type { Brick, ConsiderationPart } from "@/lib/types";
import type { BlockRoll } from "@/lib/blocks";
import { TieDraw } from "./blockdraw";

/* ─── §AD6 · WHAT A JOB BELONGS TO, READ FROM ACROSS A WALL ──────────────────

   REFERENCE: Relume's sitemap editor (refero screen 145ca264, image opened).
   Its tree joins nodes with ORTHOGONAL ELBOWS that leave the bottom edge of a
   parent and enter the top edge of a child — so a node's place in the structure
   is legible from the stubs on its own box, before you trace a single line.

   That is the mechanism taken here, rotated: Pantara's cards are read down a
   column, so the ties run out of the LEFT edge, which already carries the
   state rule. A brick with something before it has a stub at the top of that
   rule; a brick with something after it has one at the bottom. A SOLO BRICK HAS
   NEITHER, and §AD5's two kinds of job are then distinguishable at a glance in
   a mixed wall without reading a word.

   Palette, radii and type are Pantara's. Relume's beige and its hairline grey
   decide nothing here.                                                        */

export function BlockTie({ before, after, hue, waiting }: {
  before: boolean; after: boolean; hue: string; waiting?: boolean;
}) {
  if (!before && !after) return null;
  return (
    <>
      {before && (
        <span aria-hidden style={{
          position: "absolute", left: 0, top: 13, width: 15, height: 3, borderRadius: "0 2px 2px 0",
          background: waiting ? "var(--color-ink-4)" : hue,
        }} />
      )}
      {after && (
        <span aria-hidden style={{
          position: "absolute", left: 0, bottom: 13, width: 15, height: 3, borderRadius: "0 2px 2px 0",
          background: hue, opacity: 0.55,
        }} />
      )}
    </>
  );
}

/** The pill a job wears when it belongs to a project: which one, and where in it.
    ⛔ A CARD IS ALREADY A LINK, so this is a span unless a caller that is not
    inside one asks for `linked`. Nested anchors are invalid HTML, they break
    hydration, and a screen reader offers the inner one as a separate target. */
/* ⛔ ROUND ELEVEN · B7 + FB1 · `linked` DEFAULTS TO TRUE, BECAUSE NOT ONE OF
   THE THREE CALL SITES EVER PASSED IT. Every block pill in the product —
   coloured, rounded, sitting on a brick card where everything else is a door —
   **looked like a button and did nothing.** `§FB1` says the same thing from
   his side: *"the pill is not a link — you cannot go brick → block from the
   market."*

   A prop nobody passes is a default nobody chose. And an inert pill that reads
   as a control is what walk rule 13 exists to refuse; it survived because the
   rule measures controls, and this was a `<span>`.

   ⛔ AND DEFAULTING IT TO TRUE FAILED IMMEDIATELY, WHICH IS THE REAL FINDING:
   **every one of the three call sites sits inside a card-wide `<Link>`**
   (`brick.tsx:151`, `brick.tsx:268`, and `/work`'s `SharedJob`), so an anchor
   here is an anchor inside an anchor — invalid HTML, and React refused it with
   a hydration error on five routes at once.

   **The pill cannot become a door until the card stops being one.** That is
   `④ FB1`'s actual requirement — *"a route from it to `/block/BL-xxxx`"* —
   and it is done there, in the commit that changes the card, rather than
   half-done here. Left inert and documented rather than quietly reverted. */
export function BlockTag({ b, size = 11.5, linked = true }: { b: Brick; size?: number; linked?: boolean }) {
  const blk = b.block ? BLOCK_BY_ID[b.block] : null;
  if (!blk) return (
    <span style={{ fontSize: size, color: "var(--color-ink-3)", whiteSpace: "nowrap" }}>Stands alone</span>
  );
  const rows = bricksOf(blk.id);
  const i = rows.findIndex((x) => x.code === b.code);

  /* ─── ROUND ELEVEN · FB1 · ONE CONSTANT, LABELLED, CARD-LEVEL DEVICE ───────

     ⛔ WHAT WAS MEASURED, AND EVERY PART OF IT IS ANSWERED HERE.
     · **an 11.5px inline tag and nothing above it** → a full-width row at the
       foot of the card, 34px tall, which clears rule 5's thumb floor.
     · **the pill carried the BLOCK's identity hue — 10 distinct colour pairs
       across 23 pills** — so nothing repeated often enough to be learned, and
       it competed with two other coloured objects on the same card that mean
       FIELD → **one constant treatment**, the product's own `--color-block`
       ground, on every block on every card. A device you can learn is a
       device that looks the same twice.
     · **the word "block" appeared ONCE on the whole rendered page** → it is
       the first thing this row says.
     · **the pill was not a link** → it is, and `over` lifts it above the
       card's stretched anchor. See `.card-link` in `globals.css`.

     ⚑ THE FIELD HUE IS DELIBERATELY ABSENT. Colour on a brick card already
     means field, in the rail and in the domain mark. A block is not a field
     and must not borrow the channel that says one. */
  /* ⛔ ONE LINE, AND IT TOOK THREE TRIES THAT THE SCREEN AND THE GATE DECIDED.
     · Five items on one line left the NAME at zero width on a 230px card —
       "IN A BLOCK · 5 of 5 →" with the one thing a reader needs squeezed out.
     · Two lines fixed the name and **walk rule 4 failed it**: the card is a
       fixed height and the extra row clipped the take control by **27px on
       five routes.** A device that pushes the card's own action off the card
       is worse than the tag it replaced.
     · So: one line, and the SHRINK ORDER is corrected instead of the layout.
       The name was truncating first only because it was last; it flexes now
       and everything else holds its size. The label is one word rather than
       three, which is what bought the room.
     ⚑ The full phrase survives in the `aria-label`, so nothing is lost to the
     reader who is listening rather than looking. */
  const inner = (
    <>
      <span className="bt-mark" aria-hidden />
      <span className="bt-say">Block</span>
      <span className="bt-name">{blk.name}</span>
      <span className="fig bt-of">{i + 1}/{rows.length}</span>
      {linked && <span className="bt-go" aria-hidden>→</span>}
    </>
  );
  if (!linked) return <span className="bt">{inner}</span>;
  return (
    <Link href={`/block/${blk.id}`} className="bt over"
      aria-label={`${blk.name} — this is job ${i + 1} of ${rows.length} in that block`}>{inner}</Link>
  );
}

/** §AD6 · what must finish first, by name. A waiting job is not a worse job —
    it is a job whose turn has not come, and the record says whose turn it is. */
/* ⛔ ROUND 16 · J3 · `linked` DEFAULTS TO TRUE, AND THE REASON IS THE SAME ONE
   `FB1` GAVE FOR THE BLOCK PILL — which is exactly why this was missed. That
   round fixed the pill, on these cards, for this reason, and left the
   dependency codes beside it doing the identical thing.

   ⛔ AND THESE WERE WORSE THAN THE PILL EVER WAS. The pill was inert: a control
   that did nothing. `Waits on PR-0115` sits inside a card that opens FE-0164,
   so pressing the thing that names a place TOOK YOU TO A DIFFERENT PLACE.
   Measured by `npm run job`: 22 on the market, 27 on My Work, 5 in a room, 3 on
   a venture. *An object that names a place and goes somewhere else is the one
   fault a reader cannot learn around.*

   The card stopped being an anchor in round eleven — it is a `div.card-link`
   with a stretched anchor inside it — so a link here is a sibling of that
   anchor rather than a child of it, and `.over` lifts it above. The `linked`
   prop stays for the one caller that is inside a real `<a>`. */
export function Waits({ b, size = 11.5, linked = true }: { b: Brick; size?: number; linked?: boolean }) {
  const r = readiness(b);
  if (r.state !== "waiting") return null;
  const d = depth(b.code);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, flexWrap: "wrap", fontSize: size, color: "var(--color-ink-3)" }}>
      <span aria-hidden style={{
        width: 6, height: 6, borderRadius: 2, background: "var(--color-ink-4)", flex: "0 0 auto",
      }} />
      <span>Waits on</span>
      {r.blockedBy.slice(0, 2).map((x) => linked ? (
        <Link key={x.code} href={`/brick/${x.code}`} className="fig hoverable over"
          style={{ color: "var(--color-ink-2)", fontWeight: 600 }}>{x.code}</Link>
      ) : (
        <span key={x.code} className="fig" style={{ color: "var(--color-ink-2)", fontWeight: 600 }}>{x.code}</span>
      ))}
      {r.blockedBy.length > 2 && <span className="fig">+{r.blockedBy.length - 2}</span>}
      {d > 1 && <span style={{ color: "var(--color-ink-3)" }}>· {d} deep</span>}
    </span>
  );
}

/** And the other half of the edge: what is sitting behind this one. */
export function Holding({ code, size = 11.5 }: { code: string; size?: number }) {
  const rows = unlocks(code);
  if (!rows.length) return null;
  return (
    /* ⛔ ROUND 14 · S3 · "when it closes" IS IMPLIED BY "Frees". This line is
       on every card that unlocks anything, and `/work` shows twenty-seven of
       them — about fifty words spent on a clause that adds nothing a reader
       does not already know about a dependency. */
    <span title={`Frees ${rows.length} when this one closes`} style={{ fontSize: size, color: "var(--color-ink-3)" }}>
      Frees <span className="fig" style={{ fontWeight: 600, color: "var(--color-ink-2)" }}>{rows.length}</span>
      {rows.length === 1 ? " job" : " jobs"}
    </span>
  );
}

/* ─── §AF2 · WHAT YOU GET UP FRONT AND WHAT YOU GET LATER ────────────────────

   Without reading a paragraph. Two figures and one bar: the filled length is
   money that moves before the work does, the rest is money that moves after.
   A job with nothing up front draws no fill and says so in three words.       */

/* ⛔ A LINE THAT APPEARS ON EVERY CARD SAYS NOTHING. Most jobs pay after the
   work, so "Nothing up front" on nine cards in ten is chrome, not information —
   and the wall is already fighting sameness. The card speaks only when there IS
   money before the work; the job's own page always states both, in `PayTiming`. */
export function PayShape({ parts, size = 13, always }: { parts: ConsiderationPart[]; size?: number; always?: boolean }) {
  const s = paySplit(parts);
  if (!s.total) return null;
  if (!s.upfront && !always) return null;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 9, whiteSpace: "nowrap" }}>
      <span aria-hidden style={{
        display: "inline-flex", width: 34, height: 7, borderRadius: "var(--r-pill)", overflow: "hidden",
        background: "var(--color-sunk)",
      }}>
        <span style={{ width: `${Math.round(s.share * 100)}%`, background: "var(--color-brand)" }} />
      </span>
      {/* ⛔ `--color-ink-4` is MARKS, RULES AND DISABLED, never text — the
          palette says so in capitals. `ink-3` is the quietest text there is. */}
      <span style={{ fontSize: size, color: s.upfront ? "var(--color-ink-2)" : "var(--color-ink-3)", fontWeight: s.upfront ? 600 : 500 }}>
        {s.upfront ? `${gbp(s.upfront)} up front` : "Nothing up front"}
      </span>
    </span>
  );
}

/** The full breakdown, for a job page. Each timing is a row; each row is money
    with a date attached to it rather than a promise. */
export function PayTiming({ parts, notes = true }: { parts: ConsiderationPart[]; notes?: boolean }) {
  const s = paySplit(parts);
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", gap: 3, height: 12, borderRadius: "var(--r-pill)", overflow: "hidden" }}>
        {s.byTiming.map((g, i) => (
          <span key={g.when} className="pay-seg" title={`${TIMING_LABEL[g.when]} · ${gbp(g.gbp)}`} style={{
            ["--delay" as string]: `${Math.min(i * 90, 280)}ms`,
            flex: g.gbp / (s.total || 1), borderRadius: "var(--r-pill)",
            background: g.when === "on-signing" ? "var(--color-brand)"
              : g.when === "on-delivery" ? "var(--color-delivered)"
              : g.when === "on-confirmation" ? "var(--color-verified)" : "var(--color-ink-4)",
          }} />
        ))}
      </div>
      <div style={{ display: "grid", gap: 7 }}>
        {s.byTiming.map((g) => (
          <div key={g.when} style={{
            display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 12, alignItems: "baseline",
          }}>
            <span style={{ fontSize: 13, fontWeight: g.when === "on-signing" ? 650 : 550, color: "var(--color-ink)" }}>
              {TIMING_LABEL[g.when]}
              {/* One job names its instruments. A whole project counts them:
                  forty notes run together are not a breakdown, they are noise. */}
              <span style={{ fontWeight: 500, color: "var(--color-ink-3)" }}>
                {notes
                  ? ` · ${[...new Set(g.parts.map((p) => p.note))].join(" · ")}`
                  : ` · ${g.parts.length} ${g.parts.length === 1 ? "part" : "parts"}, ${
                      [...new Set(g.parts.map((p) => p.kind))].length} ${
                      [...new Set(g.parts.map((p) => p.kind))].length === 1 ? "kind" : "kinds"}`}
              </span>
            </span>
            <Money gbp={g.gbp} size={13} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── The block as an object on the market ───────────────────────────────── */

export function BlockCard({ roll, span }: { roll: BlockRoll; span?: boolean }) {
  const h = DOMAIN_HUE[roll.block.domain];
  const pct = roll.total ? roll.done / roll.total : 0;
  return (
    <Link href={`/block/${roll.block.id}`} style={{ display: "block", height: "100%", gridColumn: span ? "span 2" : undefined }}>
      <div className="hoverable" style={{
        position: "relative", height: "100%", overflow: "hidden",
        background: "var(--color-brand-deep)", color: "var(--color-oink)",
        borderRadius: "var(--r-card)", padding: 20,
        display: "grid", gap: 14, alignContent: "space-between",
      }}>
        {/* THE BLOCK IS THE DARK OBJECT ON A PAPER WALL. A project is not a
            bigger job, so it is not a bigger card — it is a different ground,
            and the twelve hues still run across it. */}
        <span aria-hidden style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 5, background: h.solid }} />
        <div style={{ display: "grid", gap: 9, paddingLeft: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
            <span className="fig" style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>{roll.block.id}</span>
            <span style={{
              fontSize: 11.5, fontWeight: 650, padding: "2px 8px", borderRadius: "var(--r-pill)",
              background: "color-mix(in srgb, var(--color-oink) 13%, transparent)", color: "var(--color-oink)",
            }}>{roll.total} bricks</span>
            {roll.waiting.length > 0 && (
              <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>{roll.waiting.length} waiting</span>
            )}
          </div>
          <span style={{ fontSize: 20, fontWeight: 650, letterSpacing: "-0.025em", lineHeight: 1.22 }}>
            {roll.block.name}
          </span>
          <span style={{
            fontSize: 13, color: "var(--color-oink-2)", lineHeight: 1.45,
            display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
          }}>{roll.block.objective}</span>
        </div>

        {/* the chain, as segments: closed, in hand, ready, waiting */}
        <div style={{ display: "flex", gap: 3, paddingLeft: 8 }}>
          {roll.bricks.map((b) => (
            <span key={b.code} title={`${b.code} · ${b.title}`} style={{
              flex: 1, height: 8, borderRadius: 2,
              background: isClosed(b) ? "var(--color-verified)"
                : b.state === "held" || b.state === "delivered" ? "var(--color-brand)"
                : readiness(b).state === "waiting" ? "color-mix(in srgb, var(--color-oink) 16%, transparent)"
                : "var(--color-oink-3)",
            }} />
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, paddingLeft: 8 }}>
          <span style={{ display: "grid", gap: 3 }}>
            <span className="fig" style={{ fontSize: 17.5, fontWeight: 700 }}>{gbp(roll.gbp)}</span>
            <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>
              {roll.upfront ? `${gbp(roll.upfront)} of it up front` : "Nothing up front"}
            </span>
          </span>
          <span style={{ display: "grid", gap: 3, justifyItems: "end" }}>
            <span className="fig" style={{ fontSize: 17.5, fontWeight: 700 }}>{Math.round(pct * 100)}%</span>
            <span style={{ fontSize: 11.5, color: "var(--color-oink-2)" }}>{roll.done} of {roll.total} closed</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

/* ─── The graph ──────────────────────────────────────────────────────────────

   REFERENCE: Relume's sitemap (refero 145ca264, opened) — rounded nodes in
   ranked rows, joined by orthogonal elbows, with the whole tree centred in a
   quiet field. Structure and connector geometry taken; every colour, radius and
   face is Pantara's, and the node carries a state rule the reference has no
   equivalent for.

   The lines are drawn with Motion's `pathLength`
   (motion://docs/react/react-svg-animation) in `blockdraw.tsx`. AT REST every
   edge is fully drawn — the draw runs once on arrival, from 1 to 1 under
   reduced motion.                                                            */

const NODE_W = 184, NODE_H = 88, COL_GAP = 52, ROW_GAP = 22;

export function DepGraph({ id }: { id: string }) {
  const rows = bricksOf(id);
  if (!rows.length) return null;

  /* rank every brick by how deep in the chain it sits, then lay ranks out as
     columns so the arrow of time runs left to right */
  const byRank: Brick[][] = [];
  for (const b of rows) {
    const d = depth(b.code);
    (byRank[d] ??= []).push(b);
  }
  const cols = byRank.filter(Boolean);
  const tallest = Math.max(...cols.map((c) => c.length));
  const W = cols.length * NODE_W + (cols.length - 1) * COL_GAP;
  const H = tallest * NODE_H + (tallest - 1) * ROW_GAP;

  const at: Record<string, { x: number; y: number }> = {};
  cols.forEach((col, ci) => {
    const off = (H - (col.length * NODE_H + (col.length - 1) * ROW_GAP)) / 2;
    col.forEach((b, ri) => { at[b.code] = { x: ci * (NODE_W + COL_GAP), y: off + ri * (NODE_H + ROW_GAP) }; });
  });

  const edges: { d: string; closed: boolean; key: string }[] = [];
  for (const b of rows) {
    for (const c of b.dependsOn) {
      const from = at[c], to = at[b.code];
      if (!from || !to) continue;
      const x1 = from.x + NODE_W, y1 = from.y + NODE_H / 2;
      const x2 = to.x, y2 = to.y + NODE_H / 2;
      const mid = x1 + (x2 - x1) / 2;
      /* the reference's orthogonal elbow: out, across, in */
      edges.push({
        key: `${c}->${b.code}`,
        d: `M ${x1} ${y1} H ${mid} V ${y2} H ${x2}`,
        closed: isClosed(BRICK_BY_CODE[c]),
      });
    }
  }

  return (
    <div className="dep-scroll" style={{
      overflowX: "auto", overscrollBehaviorX: "contain", paddingBottom: 10,
      /* the graph runs off the right on a narrow panel, so the edge fades
         rather than cutting a node in half with no explanation */
      maskImage: W > 900 ? "linear-gradient(90deg, #000 0, #000 calc(100% - 44px), transparent 100%)" : undefined,
      WebkitMaskImage: W > 900 ? "linear-gradient(90deg, #000 0, #000 calc(100% - 44px), transparent 100%)" : undefined,
    }}>
      <div style={{ position: "relative", width: W, height: H, minWidth: W }}>
        <TieDraw width={W} height={H} edges={edges} />
        {rows.map((b) => {
          const p = at[b.code];
          const h = DOMAIN_HUE[b.domain];
          const r = readiness(b);
          const done = isClosed(b);
          return (
            <Link key={b.code} href={`/brick/${b.code}`} className="hoverable" style={{
              position: "absolute", left: p.x, top: p.y, width: NODE_W, height: NODE_H,
              /* ⛔ ROUND 14 · S3 · FOUR GROUNDS IN A DIAGRAM ABOUT LINES.
                 BRIEF-13 took the pill out of each node; the node itself is
                 still a filled card, and four filled cards side by side say
                 nothing about which of the four you can pick up. Only a node
                 that is READY keeps a ground — that is the one a person is
                 looking for. What is done or waiting keeps its colour bar,
                 its code and its state word, on the paper. */
              background: done || r.state === "waiting" ? "transparent" : "var(--color-surface)",
              borderRadius: "var(--r-sm)", padding: "11px 13px 11px 15px",
              display: "grid", gap: 5, alignContent: "start", overflow: "hidden",
              /* ⛔ ROUND THREE N3 · THE GRAPH'S VISUAL WEIGHT WAS INVERTED.
                 Nodes whose state is `waiting` rendered at 0.78 and everything
                 SETTLED or HELD at 1.0 — so on BL-0130 the four jobs that are
                 FINISHED were drawn at full strength and the four still to be
                 done were faded, and the fade carried their brick codes to
                 3.45:1. The one thing a reader of a project wants is what is
                 left. An encoding that reads backwards is not decoration, it is
                 a lie. Everything is at full strength; what is DONE is the
                 thing that recedes, and it recedes by ground rather than by
                 alpha so it can still be read. */
              opacity: 1,
            }}>
              <span aria-hidden style={{
                position: "absolute", left: 0, top: 0, bottom: 0, width: 4,
                background: done ? "var(--color-verified)" : r.state === "waiting" ? "var(--color-ink-4)" : h.solid,
              }} />
              {/* ⛔ ROUND 13 · F3 · THE STATE IS STILL HERE; ITS PILL IS NOT.
                  Eight nodes each carried a `StateMark` — a pill with a ground,
                  a radius and a colour bar inside it — inside a node that
                  already has a ground, a radius and a colour bar of its own. A
                  box inside a box, eight times, in a diagram whose whole job is
                  to show the LINES between things. The word is the same word in
                  the same hue; only the container is gone, and F3 counts
                  containers. */}
              <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{b.code}</span>
                <span style={{ fontSize: 11.5, fontWeight: 650, color: STATE_HUE[b.state].deep }}>
                  {STATE_HUE[b.state].label}
                </span>
              </span>
              <span style={{
                fontSize: 13, fontWeight: 600, lineHeight: 1.3,
                display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
              }}>{b.title}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
