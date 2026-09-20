/* ─── ROUND 17 · §Q5 · THE BOARD'S DATA, IN ITS OWN MODULE ───────────────────

   ⛔ THE BOARD MOVED TO `/consensus` IN ROUND FOURTEEN AND ITS ARITHMETIC DID
   NOT. `lib/wire.ts` went on building the twelve-by-twelve settlement matrix
   for a surface that is not the Wire — so the Wire's module was the authority
   on a thing the Wire no longer shows, and `consensus/page.tsx` imported four
   functions from the feed to draw the tab the founder calls "data across the
   platform".

   ⚑ A HALF-MOVE IS HOW A SURFACE ENDS UP OWNING SOMETHING THAT IS NOT ITS
   SUBJECT — which is exactly the fault `FB9` names in the other direction. The
   component travelled, its hrefs travelled, and the numbers stayed behind.

   Everything below is unchanged from where it was written, including the note
   that decided the granularity, because the reasoning is the record.           */
import { BRICKS } from "./seed";
import { NOW } from "./taxonomy";

/* ⛔ ROUND THREE P1 · THE BOARD — the Wire's third register, and the one it
   never had. A wire service has three: the TAPE (what printed), the BOARD
   (where the market is) and the COPY (what people said). This tab was 9 982px
   of copy with a tape bolted on top and no board at all, which is why its
   headline asked a question its 42 posts could not answer.

   Source, opened in full: Bloomberg Live, refero screen
   ce1eb55d-49f9-41c3-bace-0b3dade075c4. What sits dead centre of that page is
   not a feed — it is a SEASONAL PERFORMANCE matrix, twelve rows by nine columns
   plus an Avg column, mono figures, one cell per period, a summary row along
   the bottom, read at a glance. The prose is the sidebar. Taken: the matrix as
   the centre of a live market page, the margin column and margin row that make
   every figure carry its own denominator, and mono for every numeral with sans
   for labels only. Not taken: its black ground, its red and green, its serif,
   its video, its subscription bar.

   ⛔ AND I CHECKED THE GRANULARITY AGAINST THE DATA BEFORE DRAWING IT, WHICH
   CHANGED THE DESIGN TWICE. Twelve fields by twenty-four hours: the platform
   settles about one brick a day, so 99% of that board is empty. Twelve fields
   by thirteen weeks — the granularity the research proposed — measures 54
   settlements over 156 cells, 0.35 each, and two thirds of it is still blank.
   Twelve fields by TWELVE MONTHS measures 300 settlements over 144 cells at 2.1
   each, and that is a matrix of figures rather than a scatter of dots. A board
   whose cells are mostly empty is not a board, it is a decorative grid, and I
   would have shipped one on the research as written. */
export type BoardCell = { n: number; gbp: number };
export type BoardMonth = { key: string; label: string; year: number };

function monthKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function boardMonths(n = 12): BoardMonth[] {
  const out: BoardMonth[] = [];
  const d = new Date(NOW);
  d.setUTCDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push({ key: monthKey(m.getTime()), label: MON[m.getUTCMonth()], year: m.getUTCFullYear() });
  }
  return out;
}

export function board(n = 12) {
  const months = boardMonths(n);
  const idx = new Map(months.map((m, i) => [m.key, i]));
  const fields = [...new Set(BRICKS.map((b) => b.domain))];
  const grid = new Map<string, BoardCell[]>();
  for (const f of fields) grid.set(f, months.map(() => ({ n: 0, gbp: 0 })));

  for (const b of BRICKS) {
    if (b.state !== "settled" || !b.settledAt) continue;
    const i = idx.get(monthKey(b.settledAt));
    if (i === undefined) continue;
    const cell = grid.get(b.domain)![i];
    cell.n++;
    cell.gbp += b.consideration.reduce((t, p) => t + p.gbp, 0);
  }

  const rows = fields
    .map((domain) => {
      const cells = grid.get(domain)!;
      return {
        domain,
        cells,
        total: cells.reduce<BoardCell>((t, c) => ({ n: t.n + c.n, gbp: t.gbp + c.gbp }), { n: 0, gbp: 0 }),
      };
    })
    .sort((a, z) => z.total.gbp - a.total.gbp);

  const cols = months.map((_, i) =>
    rows.reduce<BoardCell>((t, r) => ({ n: t.n + r.cells[i].n, gbp: t.gbp + r.cells[i].gbp }), { n: 0, gbp: 0 }));
  const grand = cols.reduce<BoardCell>((t, c) => ({ n: t.n + c.n, gbp: t.gbp + c.gbp }), { n: 0, gbp: 0 });
  const max = Math.max(1, ...rows.flatMap((r) => r.cells.map((c) => c.n)));

  return { months, rows, cols, grand, max };
}

/** The drill-down: what is actually in one cell of the Board. */
export function boardCell(domain: string, key: string) {
  return BRICKS
    .filter((b) => b.domain === domain && b.state === "settled" && b.settledAt && monthKey(b.settledAt) === key)
    .sort((a, z) => z.settledAt! - a.settledAt!);
}

/** One field's whole year, or one month across every field. */
export function boardRow(domain: string, months: BoardMonth[]) {
  const keys = new Set(months.map((m) => m.key));
  return BRICKS
    .filter((b) => b.domain === domain && b.state === "settled" && b.settledAt && keys.has(monthKey(b.settledAt)))
    .sort((a, z) => z.settledAt! - a.settledAt!);
}
export function boardCol(key: string) {
  return BRICKS
    .filter((b) => b.state === "settled" && b.settledAt && monthKey(b.settledAt) === key)
    .sort((a, z) => z.settledAt! - a.settledAt!);
}
