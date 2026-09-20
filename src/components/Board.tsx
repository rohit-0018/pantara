import Link from "next/link";
import { SpringNum } from "./draw";
import { DOMAIN_HUE, inkOn } from "@/lib/palette";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { money } from "@/lib/fmt";
import type { BoardCell, BoardMonth } from "@/lib/board";
import type { DomainId } from "@/lib/types";

/* ⛔ ROUND THREE P1 · THE BOARD.
   Source, opened in full: Bloomberg Live, refero screen
   ce1eb55d-49f9-41c3-bace-0b3dade075c4 — the SEASONAL PERFORMANCE matrix that
   sits dead centre of that page. Twelve rows, nine period columns, an `Avg`
   column on the right and a `Yearly` row along the bottom; mono figures, one
   cell per period, 1px rules, no chrome. The prose is the sidebar. That
   arrangement — a grid of numbers as the CENTRE of a live market page — is the
   whole borrowing.

   Row rhythm from 19–86, refero style 7a8c99db-5ce7-4fa4-b491-8f1fcac18991:
   tabular rows at 5px above and 8px below with a 1px bottom rule, one face, one
   weight. Mono for every numeral and sans for labels only, with the numerals
   tracked back, from Uniswap Cup, refero style
   46156b44-5f16-42f5-8257-c921ba0385c5 — and from the same reference, the rule
   that the accent on a selected cell is a BACKGROUND and never a text colour.

   ⛔ NOT TAKEN: Bloomberg's black ground, its red and green, its serif. 19–86's
   0px radius and its achromatic palette. Uniswap Cup's fuchsia and its Space
   Mono. The palette, the three faces and the five radii are Pantara's.

   TWELVE HUES ON ONE SCREEN. Until now only `/welcome` painted the whole
   palette at once. A cell is its field's hue mixed toward paper by how much
   settled in it, so the board is read as a heat map of twelve markets and the
   hue means what it means everywhere else in this product: the field, and
   nothing else. NO COLOUR IS SPENT ON UP OR DOWN.

   AN EMPTY CELL IS CONTENT. It is the only place in the product that says where
   the market is thin, which is the one thing both sides of it need to know. */

const PAPER = "#fbf9f7";

/** Mix a hex toward paper by `pct` — returns a concrete hex so `inkOn` can
 *  decide what may be written on it with the same arithmetic the contrast lens
 *  uses. `color-mix` in CSS would hide the result from that check. */
function mix(hex: string, pct: number): string {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(PAPER.slice(1), 16);
  const ch = (s: number) => Math.round((((a >> s) & 255) * pct + ((b >> s) & 255) * (100 - pct)) / 100);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
}

/** The deepest point on a hue's ramp where `--color-ink` still clears 4.5:1 —
 *  the same arithmetic `inkOn` and the contrast lens both use. */
function deepest(hex: string, wanted: number): number {
  let p = wanted;
  while (p > 8 && inkOn(mix(hex, p)) !== "var(--color-ink)") p -= 3;
  return p;
}

/* ⛔ ROUND ELEVEN · N5 · `gbpShort` IS DELETED AND THIS IS `money()`.
   It was the third of three formatters and the only one that could print a
   figure the record does not hold: **£12,500 came out as £13k**, rounded UP,
   on a board whose whole claim is that every cell is a settlement. `£6,300`
   came out as `£6k`, losing three hundred pounds on a job in the band where
   most of this market sits.

   ⚑ The em-dash for nothing is kept, because an empty cell saying `£0` is the
   fault this board already fixed once — see the note on the mid-tone trap
   below. `money()` has no opinion about emptiness, so that part stays here. */
function gbpShort(v: number): string {
  if (v <= 0) return "—";
  const m = money(v);
  return `£${m.figure}${m.unit}`;
}

export function Board({
  months, rows, cols, grand, max, sel, base,
}: {
  months: BoardMonth[];
  rows: { domain: DomainId; cells: BoardCell[]; total: BoardCell }[];
  cols: BoardCell[];
  grand: BoardCell;
  max: number;
  sel: { f?: string; m?: string };
  /* ⛔ ROUND 14 · THE BOARD'S OWN ROUTE, PASSED IN. Every cell href was the
     literal string "/wire" — written when the board only ever lived there — so
     moving the component to `/consensus` gave it a grid of 156 links OFF the
     page it is on. A component that hardcodes its own address cannot move, and
     "cannot move" is how a surface ends up with something that is not its
     subject. Found by driving the tab: the clicker reported zero controls on a
     page holding a 156-cell board, because every one of them left. */
  base: string;
}) {
  const track = `54px repeat(${months.length}, minmax(0, 1fr)) 78px`;
  const yearsShown = [...new Set(months.map((m) => m.year))];

  return (
    <section aria-label="Settlements by field and month" style={{
      background: "var(--color-surface)", borderRadius: "var(--r-room)",
      padding: "18px 20px 16px", display: "grid", gap: 12, minWidth: 0,
    }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 3 }}>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.17em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
            The board
          </span>
          <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 20, letterSpacing: "-0.03em", lineHeight: 1.1 }}>
            Where the market is
          </h2>
        </div>
        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45, maxWidth: "46ch" }}>
          Every settlement of the last {months.length} months, by field and by month. A cell is that field&rsquo;s
          hue, deeper where more of it closed. <b style={{ fontWeight: 650, color: "var(--color-ink-2)" }}>An empty cell
          is the answer to a question</b> — it is where nothing has settled at all.
        </span>
      </div>

      {/* the matrix. `overflow-x` on the wrapper, never on the page. */}
      <div className="bd-scroll" style={{ overflowX: "auto", overflowY: "hidden" }}>
        <div className="bd" style={{ display: "grid", gridTemplateColumns: track, minWidth: 620, rowGap: 0, columnGap: 2 }}>

          {/* header row — the months, and the year printed once where it turns */}
          <span className="bd-h" />
          {months.map((m, i) => {
            /* ⛔ THE LAST COLUMN IS A PARTIAL MONTH and comparing it against
               eleven whole ones is the oldest lie a dashboard tells. It says
               so, on the column, rather than in a caption nobody reads. */
            const partial = i === months.length - 1;
            return (
              <Link key={m.key} href={sel.m === m.key && !sel.f ? base : `${base}?m=${m.key}`}
                className="bd-h bd-ctl" title={partial ? `Every field in ${m.label} ${m.year} so far — the month is not over` : `Every field in ${m.label} ${m.year}`}
                style={{ textAlign: "center", background: sel.m === m.key && !sel.f ? "var(--color-ink)" : undefined,
                         color: sel.m === m.key && !sel.f ? "var(--color-paper)" : undefined }}>
                {m.label}
                {/* ⛔ OPACITY IS NOT A COLOUR. These two lines were set at 0.62
                    and the contrast lens read them off the painted pixels at
                    2.55:1 — because opacity multiplies the whole difference
                    against the ground, and the token was already at the floor.
                    Full strength, one size smaller. */}
                {partial ? (
                  <i style={{ fontStyle: "normal", display: "block", fontSize: 10, letterSpacing: "0.02em" }}>to date</i>
                ) : (i === 0 || m.label === "Jan") && yearsShown.length > 1 ? (
                  <i style={{ fontStyle: "normal", display: "block", fontSize: 10 }}>{String(m.year).slice(2)}</i>
                ) : null}
              </Link>
            );
          })}
          <span className="bd-h" style={{ textAlign: "right" }}>Year</span>

          {rows.map((r) => {
            const hue = DOMAIN_HUE[r.domain];
            const rowSel = sel.f === r.domain && !sel.m;
            return (
              <div key={r.domain} style={{ display: "contents" }}>
                <Link href={rowSel ? base : `${base}?f=${r.domain}`} className="bd-lab bd-ctl"
                  title={`${DOMAIN_BY_ID[r.domain]?.name ?? r.domain} — the whole year`}
                  style={{ background: rowSel ? "var(--color-ink)" : undefined, color: rowSel ? "var(--color-paper)" : undefined }}>
                  <span aria-hidden style={{ width: 7, height: 7, borderRadius: 2, background: hue.solid, flex: "0 0 auto" }} />
                  <span className="fig" style={{ fontSize: 11.5, fontWeight: 700 }}>{r.domain}</span>
                </Link>

                {r.cells.map((c, i) => {
                  const on = sel.f === r.domain && sel.m === months[i].key;
                  /* ⛔ THE MID-TONE TRAP. The ramp ran to 80% and at 80% of Navy
                     the cell is #6979ac, where INK reads 3.3:1 and WHITE reads
                     4.37 — neither clears the floor, and `inkOn` returned the
                     less bad of two failures. `deepest` walks the ramp back
                     until ink passes, so every cell on the board is read in one
                     colour and no hue gets a darker ceiling than it has earned.
                     Navy and Crimson stop earlier than Lime. That is correct:
                     the ramp is bounded by legibility, not by taste. */
                  const pct = c.n === 0 ? 0 : deepest(hue.solid, 16 + Math.round(64 * (c.n / max)));
                  const bg = c.n === 0 ? "var(--color-sunk)" : mix(hue.solid, pct);
                  /* the empty mark was ink-4 on sunk at 1.81:1 — a dot nobody
                     could see, on the cell whose whole job is to be noticed */
                  const fg = c.n === 0 ? "var(--color-ink-3)" : "var(--color-ink)";
                  return (
                    <Link key={months[i].key}
                      href={on ? base : `${base}?f=${r.domain}&m=${months[i].key}`}
                      className="bd-cell bd-ctl"
                      title={c.n === 0
                        ? `Nothing settled in ${DOMAIN_BY_ID[r.domain]?.name ?? r.domain} in ${months[i].label} ${months[i].year}`
                        : `${c.n} settled · ${gbpShort(c.gbp)} · ${months[i].label} ${months[i].year}`}
                      style={on
                        ? { background: "var(--color-ink)", color: "var(--color-paper)" }
                        : { background: bg, color: fg }}>
                      {c.n === 0 ? "·" : c.n}
                    </Link>
                  );
                })}

                <span className="bd-tot">
                  <b className="fig">{r.total.n}</b>
                  <i className="fig">{gbpShort(r.total.gbp)}</i>
                </span>
              </div>
            );
          })}

          {/* the margin row — Bloomberg's `Yearly`, which is what stops every
              figure above it from being a number with no denominator */}
          <span className="bd-lab" style={{ color: "var(--color-ink-3)", fontWeight: 650, fontSize: 10, letterSpacing: "0.07em", textTransform: "uppercase" }}>All</span>
          {cols.map((c, i) => (
            <span key={months[i].key} className="bd-cell bd-foot">{c.n || "·"}</span>
          ))}
          {/* ⛔ 9V V-F1 · THE GRAND TOTAL MOVES AND THE TWELVE ROW TOTALS DO
              NOT, AND THAT IS A DECISION. This is the board's denominator —
              every cell above it is a share of this — and it is the one figure
              on the grid that changes when the window does. Twelve row totals
              springing in one column would be twelve motions in a single
              glance, which fails §⑥d.5's simultaneity check, and the grid
              already carries that comparison in colour. See `STILL.md`. */}
          <span className="bd-tot bd-foot">
            <SpringNum value={grand.n} size={11.5} weight={750} tone="var(--color-ink)" />
            <SpringNum value={grand.gbp} prefix="£" compact size={10} weight={600} tone="var(--color-ink-3)" />
          </span>
        </div>
      </div>
    </section>
  );
}
