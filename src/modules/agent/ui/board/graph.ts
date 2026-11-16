// The plan's jobs as a dependency map (client call 2026-11-07, P10): pure layout, so the thread and the canvas lay a plan out the same way.
export type GraphRow = { seq: number; after: number[]; /** a capital row the company may not post yet: never counted as able to start */ locked?: boolean };
export type Node = { seq: number; col: number; row: number; x: number; y: number };
export type Edge = { from: number; to: number; d: string };
export type Layout = { nodes: Node[]; edges: Edge[]; cols: number; rows: number; width: number; height: number };

export const NODE_W = 168, NODE_H = 46, COL_GAP = 40, ROW_GAP = 14, PAD = 8;

/** Each job's column: the longest chain of jobs it waits on; a missing seq, or one that would close a loop, counts nothing. */
export function depths(rows: GraphRow[]): Map<number, number> {
  const by = new Map(rows.map((r) => [r.seq, r]));
  const at = new Map<number, number>();
  const walk = (seq: number, path: Set<number>): number => {
    const r = by.get(seq);
    if (!r || path.has(seq)) return -1;
    if (!at.has(seq)) {
      const next = new Set(path).add(seq);
      at.set(seq, 1 + Math.max(-1, ...r.after.map((d) => walk(d, next))));
    }
    return at.get(seq)!;
  };
  for (const r of rows) walk(r.seq, new Set());
  return at;
}

/** Columns by depth; within a column, jobs sit near the average row of what they wait on, so lines cross less. */
export function layout(rows: GraphRow[]): Layout {
  const depth = depths(rows);
  const cols = rows.length ? Math.max(...depth.values()) + 1 : 0;
  const rowOf = new Map<number, number>();
  const byCol: number[][] = Array.from({ length: cols }, () => []);
  for (const r of [...rows].sort((a, b) => a.seq - b.seq)) byCol[depth.get(r.seq)!]!.push(r.seq);
  const after = new Map(rows.map((r) => [r.seq, r.after.filter((d) => depth.has(d) && depth.get(d)! < depth.get(r.seq)!)]));
  byCol.forEach((col, c) => {
    if (c > 0) {
      const pull = (s: number) => { const p = after.get(s)!; return p.length ? p.reduce((a, d) => a + rowOf.get(d)!, 0) / p.length : Infinity; };
      col.sort((a, b) => pull(a) - pull(b) || a - b);
    }
    col.forEach((s, i) => rowOf.set(s, i));
  });
  const height = Math.max(0, ...byCol.map((c) => c.length));
  const nodes = rows.map((r) => {
    const col = depth.get(r.seq)!, row = rowOf.get(r.seq)!, n = byCol[col]!.length;
    const offset = ((height - n) * (NODE_H + ROW_GAP)) / 2; // a short column sits centred against the tallest
    return { seq: r.seq, col, row, x: PAD + col * (NODE_W + COL_GAP), y: PAD + offset + row * (NODE_H + ROW_GAP) };
  });
  const pos = new Map(nodes.map((n) => [n.seq, n]));
  const edges = rows.flatMap((r) => after.get(r.seq)!.map((d) => {
    const a = pos.get(d)!, b = pos.get(r.seq)!;
    const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2, x2 = b.x, y2 = b.y + NODE_H / 2, mid = (x1 + x2) / 2;
    return { from: d, to: r.seq, d: `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}` };
  }));
  return { nodes, edges, cols, rows: height, width: cols ? PAD * 2 + cols * NODE_W + (cols - 1) * COL_GAP : 0, height: height ? PAD * 2 + height * NODE_H + (height - 1) * ROW_GAP : 0 };
}

/** Everything a job waits on and everything waiting on it, itself included: the chain a hover lights. */
export function chainOf(rows: GraphRow[], seq: number): Set<number> {
  const up = new Map(rows.map((r) => [r.seq, r.after]));
  const down = new Map<number, number[]>();
  for (const r of rows) for (const d of r.after) down.set(d, [...(down.get(d) ?? []), r.seq]);
  const reach = (next: Map<number, number[]>) => {
    const seen = new Set<number>([seq]); const todo = [seq];
    while (todo.length) for (const n of next.get(todo.pop()!) ?? []) if (!seen.has(n)) { seen.add(n); todo.push(n); }
    return seen;
  };
  return new Set([...reach(up), ...reach(down)]);
}

/** At most three plain readings of the shape: where it splits, where it merges, how long the longest chain is. */
export function shapeNotes(rows: GraphRow[]): string[] {
  if (rows.length < 2) return [];
  const known = new Set(rows.map((r) => r.seq));
  const unlocks = new Map<number, number>();
  for (const r of rows) for (const d of r.after) if (known.has(d)) unlocks.set(d, (unlocks.get(d) ?? 0) + 1);
  const notes: string[] = [];
  const split = [...unlocks].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  if (split && split[1] > 1) notes.push(`Job ${split[0]} opens ${split[1]} jobs once it is done.`);
  const merge = rows.map((r) => ({ seq: r.seq, n: r.after.filter((d) => known.has(d)).length })).sort((a, b) => b.n - a.n || a.seq - b.seq)[0]!;
  if (merge.n > 1) notes.push(`Job ${merge.seq} waits for ${merge.n} jobs to finish.`);
  const start = rows.filter((r) => !r.locked && !r.after.some((d) => known.has(d))).length;
  const steps = Math.max(...depths(rows).values()) + 1;
  notes.push(start === rows.length ? `All ${rows.length} jobs can start at once.` : `${start} can start now; the longest chain is ${steps} job${steps === 1 ? "" : "s"} in a row.`);
  return notes.slice(0, 3);
}
