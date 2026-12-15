// The project's map (Kirill, 2026-11-22): every brick a node in its step's column, joined to what it waits on; the jobs from the
// project's rows and, for the owner, the bricks of its Studio plan that are not jobs (Pantara AI's own, or not posted yet). Pure:
// rows in, nodes and a layout out, so the page and the tests read one shape.

export type MapState = "done" | "held" | "open" | "waiting" | "ended" | "draft";
export type AiState = "idle" | "running" | "done" | "failed";
export type MapNode = {
  id: string; kind: "job" | "brick"; /** a stand-in brick drawn so the run can be previewed on a project with no plan */ sample?: boolean;
  title: string; code: string | null; field: { name: string; solid: string; deep: string };
  state: MapState; /** the job's own word for where it is (Taken, Delivered, Withdrawn) */ label: string; after: string[]; mine: boolean;
  /** Pantara AI makes this brick; null: the market does */ ai: { state: AiState; href: string | null; what: string | null } | null;
  price: string | null; holder: string | null; due: string | null; href: string | null;
  waitsOn: string[]; blockedBy: string[]; unseenBlockers: number; frees: number; planId: string | null; seq: number | null;
  /** a plan row the market never gets: the owner's own job, or one past the plan's limit until an upgrade */ hold?: "yours" | "locked";
};

export type MapJob = {
  id: string; code: string; title: string; state: string; label: string; derived: string; mine: boolean; field_name: string; hue_solid: string; hue_deep: string;
  price: string; holder_name: string | null; due: string | null; waitsOn: string[]; blockedBy: string[]; unseenBlockers: number; frees: number;
};
export type MapBrick = {
  planId: string; seq: number; title: string; fieldName: string; hue: { solid: string; deep: string }; after: { seq: number }[]; postedJobId: string | null;
  price: string | null; ai?: { by: "market" | "ai"; what: string | null; work: { state: "running" | "done" | "failed"; href: string } | null } | null;
  yours?: { done: boolean }; locked?: boolean;
};

const STATE: Record<string, MapState> = { done: "done", ended: "ended", blocked: "waiting", open: "open", running: "held" };

/** The jobs and the plan bricks that are not jobs yet, as nodes; a brick that became one of the project's jobs is drawn as the job. */
export function mapNodes(jobs: MapJob[], deps: { job_id: string; depends_on_job_id: string }[], bricks: MapBrick[]): MapNode[] {
  const ids = new Set(jobs.map((j) => j.id));
  const out: MapNode[] = jobs.map((j) => ({
    id: j.id, kind: "job", title: j.title, code: j.code, field: { name: j.field_name, solid: j.hue_solid, deep: j.hue_deep },
    state: STATE[j.derived] ?? "open", label: j.derived === "blocked" ? "Waiting" : j.label, after: deps.filter((d) => d.job_id === j.id && ids.has(d.depends_on_job_id)).map((d) => d.depends_on_job_id),
    mine: j.mine, ai: null, price: j.price, holder: j.holder_name, due: j.due, href: `/jobs/${j.code}`,
    waitsOn: j.waitsOn, blockedBy: j.blockedBy, unseenBlockers: j.unseenBlockers, frees: j.frees, planId: null, seq: null,
  }));
  const key = (b: { planId: string; seq: number }) => `${b.planId}:${b.seq}`;
  const bySeq = new Map(bricks.map((b) => [key(b), b]));
  // a brick's place in the map: its job when posted into this project, itself while it is not a job, nothing when its job left the project
  const nodeOf = (planId: string, seq: number): string | null => {
    const b = bySeq.get(`${planId}:${seq}`);
    if (!b) return null;
    if (b.postedJobId) return ids.has(b.postedJobId) ? b.postedJobId : null;
    return key(b);
  };
  for (const b of bricks) {
    if (b.postedJobId) continue;
    const work = b.ai?.by === "ai" ? b.ai.work : null;
    // the same words as brickState: the owner's own job is never a market brick, a locked one waits on an upgrade (QA 2026-12-14 A)
    const hold = b.yours ? (b.yours.done ? undefined : "yours") : b.locked && !work ? "locked" : undefined;
    out.push({
      id: key(b), kind: "brick", title: b.title, code: `#${b.seq}`, field: { name: b.fieldName, solid: b.hue.solid, deep: b.hue.deep },
      state: work?.state === "done" || b.yours?.done ? "done" : "draft", label: b.yours ? (b.yours.done ? "Done" : "Yours") : hold ? "Locked" : b.ai?.by === "ai" ? "Not started" : "Not posted yet", after: b.after.map((a) => nodeOf(b.planId, a.seq)).filter((x): x is string => !!x),
      mine: false, ai: b.ai?.by === "ai" ? { state: work?.state ?? "idle", href: work?.href ?? null, what: b.ai.what } : null,
      price: b.yours ? null : b.price, holder: null, due: null, href: `/studio/${b.planId}`, waitsOn: [], blockedBy: [], unseenBlockers: 0,
      frees: bricks.filter((x) => !x.postedJobId && x.planId === b.planId && x.after.some((a) => a.seq === b.seq)).length, planId: b.planId, seq: b.seq, ...(hold && { hold }),
    });
  }
  return out;
}

/** Two stand-in Pantara AI bricks, marked as samples, so the run and its finished states can be seen on a project whose plan has none:
 *  one that can start now, one after the last of the work. */
export function withSamples(nodes: MapNode[], studioHref: string): MapNode[] {
  if (nodes.some((n) => n.ai)) return nodes;
  const feeds = new Set(nodes.flatMap((n) => n.after));
  const last = nodes.filter((n) => !feeds.has(n.id) && n.state !== "ended").slice(0, 2).map((n) => n.id);
  const base = { kind: "brick" as const, sample: true, code: null, state: "draft" as const, label: "Pantara AI makes it", mine: false, price: null, holder: null, due: null, href: studioHref,
    waitsOn: [], blockedBy: [], unseenBlockers: 0, planId: null, seq: null };
  return [...nodes,
    { ...base, id: "sample:brand", title: "Brand kit", field: { name: "Design", solid: "#ff9159", deep: "#a3522b" }, after: [], frees: 0, ai: { state: "idle", href: null, what: "Logo, colours and type" } },
    { ...base, id: "sample:launch", title: "Launch page", field: { name: "Front end", solid: "#8b47e0", deep: "#542a8a" }, after: last.length ? last : ["sample:brand"], frees: 0, ai: { state: "idle", href: null, what: "A one-page site draft" } },
  ];
}

/** Each node's column: the longest chain of nodes it waits on. A missing id, or one that would close a loop, counts nothing. */
export function depthsOf(nodes: { id: string; after: string[] }[]): Map<string, number> {
  const by = new Map(nodes.map((n) => [n.id, n]));
  const at = new Map<string, number>();
  const walk = (id: string, path: Set<string>): number => {
    const n = by.get(id);
    if (!n || path.has(id)) return -1;
    if (!at.has(id)) {
      const next = new Set(path).add(id);
      at.set(id, 1 + Math.max(-1, ...n.after.map((d) => walk(d, next))));
    }
    return at.get(id)!;
  };
  for (const n of nodes) walk(n.id, new Set());
  return at;
}

export const NODE = { w: 212, h: 100, /** the add place is a button, not a brick: narrower */ addW: 164, col: 56, /** between the sub-columns of one long step */ sub: 22, row: 18, padX: 28, padTop: 44, padBottom: 28 } as const;
export type Placed = { x: number; y: number; col: number };
export type MapLayout = { at: Record<string, Placed>; cols: number; /** where each step begins */ colX: number[]; /** each column's right edge and where the next one begins: where a view may end without cutting a brick */ cuts: [number, number][]; width: number; height: number; edges: { from: string; to: string; d: string; done: boolean }[]; add: { x: number; y: number } };
/** A step with more nodes than this wraps into sub-columns (user 2026-11-26). */
export const PER_COL = 4;
const ADD = "\u0000add";

/** Columns by depth, a short column centred against the tallest; a step of more than `perCol` nodes wraps into sub-columns side by side.
 *  Within a column a node sits near what it waits on, so lines cross less. The "add a brick" place is a column of its own after the last. */
export function layoutMap(nodes: { id: string; after: string[]; state?: MapState }[], withAdd = false, perCol = PER_COL, tuck = false): MapLayout {
  const depth = depthsOf(nodes);
  const cols = nodes.length ? Math.max(...depth.values()) + 1 : 0;
  const byCol: string[][] = Array.from({ length: cols }, () => []);
  for (const n of nodes) byCol[depth.get(n.id)!]!.push(n.id);
  const rowOf = new Map<string, number>();
  const before = new Map(nodes.map((n) => [n.id, n.after.filter((d) => depth.has(d) && depth.get(d)! < depth.get(n.id)!)]));
  const order = new Map(nodes.map((n, i) => [n.id, i]));
  byCol.forEach((col, c) => {
    if (c > 0) {
      const pull = (id: string) => { const p = before.get(id)!; return p.length ? p.reduce((a, d) => a + rowOf.get(d)!, 0) / p.length : Infinity; };
      col.sort((a, b) => pull(a) - pull(b) || order.get(a)! - order.get(b)!);
    }
    col.forEach((id, i) => rowOf.set(id, i));
  });
  // a long step wraps into the fewest sub-columns that keep each to `perCol`, evened out (9 at 4 a column: three of three)
  // tucked, the add place takes the next slot of the last step instead of a column of its own, when a column would not fit
  const tucked = tuck && withAdd && cols > 0;
  const slots = byCol.map((c, i) => (tucked && i === cols - 1 ? [...c, ADD] : c));
  const subs = slots.map((c) => Math.max(1, Math.ceil(c.length / perCol)));
  const rows = slots.map((c, i) => Math.max(1, Math.ceil(c.length / subs[i]!)));
  const tallest = Math.max(1, ...rows);
  const stackH = (n: number) => n * NODE.h + Math.max(0, n - 1) * NODE.row;
  const stepW = subs.map((s) => s * NODE.w + (s - 1) * NODE.sub);
  const colX: number[] = [];
  stepW.reduce((x, w, c) => { colX[c] = x; return x + w + NODE.col; }, NODE.padX);
  const at: Record<string, Placed> = {};
  let tuckedAt = { x: 0, y: 0 };
  slots.forEach((col, c) => col.forEach((id, i) => {
    const sub = Math.floor(i / rows[c]!), row = i % rows[c]!, inSub = Math.min(rows[c]!, col.length - sub * rows[c]!);
    const x = colX[c]! + sub * (NODE.w + NODE.sub), y = NODE.padTop + (stackH(tallest) - stackH(inSub)) / 2 + row * (NODE.h + NODE.row);
    if (id === ADD) tuckedAt = { x, y }; else at[id] = { col: c, x, y };
  }));
  const stateOf = new Map(nodes.map((n) => [n.id, n.state]));
  const edges = nodes.flatMap((n) => before.get(n.id)!.map((d) => {
    const a = at[d]!, b = at[n.id]!;
    const x1 = a.x + NODE.w, y1 = a.y + NODE.h / 2, x2 = b.x, y2 = b.y + NODE.h / 2, mid = (x1 + x2) / 2;
    return { from: d, to: n.id, d: `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2 - 6} ${y2}`, done: stateOf.get(d) === "done" };
  }));
  const end = cols ? colX[cols - 1]! + stepW[cols - 1]! : NODE.padX;
  const add = tucked ? tuckedAt : { x: withAdd && cols ? end + NODE.col : cols ? colX[cols - 1]! : NODE.padX, y: NODE.padTop + (stackH(tallest) - NODE.h) / 2 };
  const width = end + (withAdd && !tucked ? (cols ? NODE.col : 0) + NODE.addW : 0) + NODE.padX;
  const units = slots.flatMap((c, i) => Array.from({ length: subs[i]! }, (_, j) => colX[i]! + j * (NODE.w + NODE.sub)));
  if (withAdd && !tucked && cols) units.push(add.x);
  const cuts = units.slice(0, -1).map((x, i): [number, number] => [x + NODE.w, units[i + 1]!]);
  return { at, cols, colX, cuts, edges, add, width: Math.max(width, NODE.padX * 2 + NODE.w), height: NODE.padTop + stackH(tallest) + NODE.padBottom };
}

/** The wrap (4 to 8 a column, the add place tucked into the last step or not) that shows the whole drawing largest in a box this size:
 *  the plainest unless another reads clearly better. */
export function layoutFor(nodes: { id: string; after: string[]; state?: MapState }[], withAdd: boolean, box: { width: number; height: number }, pad = 16): MapLayout {
  let best = layoutMap(nodes, withAdd);
  if (!box.width || !box.height) return best;
  const size = (l: MapLayout) => Math.min(1, (box.width - pad * 2) / l.width, (box.height - pad * 2) / l.height);
  for (const tuck of withAdd ? [false, true] : [false]) for (let p = PER_COL; p <= 8; p++) {
    const l = layoutMap(nodes, withAdd, p, tuck);
    if (size(l) > size(best) + 0.03) best = l;
  }
  return best;
}

/** Everything a node waits on and everything waiting on it, itself included: the chain a picked node lights. */
export function chainOf(nodes: { id: string; after: string[] }[], id: string): Set<string> {
  const up = new Map(nodes.map((n) => [n.id, n.after]));
  const down = new Map<string, string[]>();
  for (const n of nodes) for (const d of n.after) down.set(d, [...(down.get(d) ?? []), n.id]);
  const reach = (next: Map<string, string[]>) => {
    const seen = new Set<string>([id]); const todo = [id];
    while (todo.length) for (const n of next.get(todo.pop()!) ?? []) if (!seen.has(n)) { seen.add(n); todo.push(n); }
    return seen;
  };
  return new Set([...reach(up), ...reach(down)]);
}

export type View = { x: number; y: number; k: number };
export const ZOOM = { min: 0.35, max: 1.6, step: 1.2 } as const;
const clampK = (k: number) => Math.min(ZOOM.max, Math.max(ZOOM.min, k));

/** The whole drawing, centred; well past a `floor` it opens at step 1 showing whole steps only, the next out of the box (user 2026-11-26). */
export function fitView(content: { width: number; height: number; cuts?: [number, number][] }, box: { width: number; height: number }, pad = 16, floor: number = ZOOM.min): View {
  if (!box.width || !box.height || !content.width || !content.height) return { x: 0, y: 0, k: 1 };
  const raw = Math.min((box.width - pad * 2) / content.width, (box.height - pad * 2) / content.height, 1.1);
  if (raw >= floor * 0.84) { const k = clampK(raw); return { k, x: (box.width - content.width * k) / 2, y: (box.height - content.height * k) / 2 }; }
  const tall = Math.max(floor, (box.height - pad * 2) / content.height);
  let k = floor;
  for (const [end, next] of [...(content.cuts ?? [])].reverse()) {
    const hi = Math.min(tall, (box.width - pad * 2) / end), lo = (box.width - 40) / next; // 40: the right edge's fade hides a column that only begins in it
    if (hi >= floor && Math.max(floor, lo) <= hi) { k = Math.min(1.1, Math.max(floor, lo)); break; }
  }
  return { k, x: pad, y: Math.max(pad, (box.height - content.height * k) / 2) };
}

export const READABLE = 0.86;
/** The view a page opens on: the whole drawing when it fits at a size that reads, else the start of it (step 1 at the left) at that
 *  size, so the words are never shrunk past reading on a phone or a long project; Fit still shows it all. */
export function startView(content: { width: number; height: number }, box: { width: number; height: number }, pad = 16): View {
  const f = fitView(content, box, pad);
  if (f.k >= READABLE || !box.width) return f;
  const k = READABLE;
  return { k, x: pad, y: Math.max(pad, (box.height - content.height * k) / 2) };
}

/** How tall the map's box is on a wide screen: the drawing's height and room for the details beside it, within bounds. */
export const boxHeight = (content: { height: number }) => Math.round(Math.min(620, Math.max(500, content.height + 160)));

/** Zoom to `k`, keeping the point under (cx, cy) of the box where it is. */
export function zoomAt(v: View, k: number, cx: number, cy: number): View {
  const nk = clampK(k);
  const f = nk / v.k;
  return { k: nk, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f };
}
