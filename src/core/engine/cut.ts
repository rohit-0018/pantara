// The one shape a cut has, whichever path made it (design/19). Templates are written in it, the model is made to answer in it,
// and normaliseCut() is the only door into a plan: unknown job types out, numbering dense, every dependency earlier and acyclic.
import type { CutRow, Registry } from "../ports/engine";

/** The order work happens in. A cut lists its rows ground → build → verify → ship; a row never waits on a later phase. */
export const PHASES = ["ground", "build", "verify", "ship"] as const;
export type Phase = (typeof PHASES)[number];
export const PHASE_WORDS: Record<Phase, string> = {
  ground: "what must exist before anything is built: the entity, the opinion, the identity, the schedule",
  build: "the thing itself, made",
  verify: "proof it holds: review, invariants, simulation, measurement",
  ship: "put in front of people, with a way back",
};

export const LIMITS = { rows: 24, title: 160, scope: 600, criteria: 5, criterion: 200 } as const;
/** What the cut is asked for (client call 2026-11-03, "simple bricks"); LIMITS stay the hard ceilings a hand edit or a template may reach. */
export const SIMPLE = { titleWords: 7, criteria: 3, rows: 8 } as const;

/** The rules every cut follows; the model reads this verbatim, a template author reads it in design/19. */
export const FORMAT_RULES = `A cut is a list of discrete jobs, each one thing a supplier could be paid for on its own.
Each row has: seq (1, 2, 3 … in the order the work happens), typeCode (one from the registry, exactly), title (what is delivered, as a noun phrase, no verb at the front), phase (ground | build | verify | ship), scope (one or two short sentences: what is in and what is out), criteria (two or three lines, each a check the poster can make when it is handed over: a number, a document, a passing run, a signed thing), dependsOn (the seqs it cannot start before; only earlier rows).
Keep every brick simple: write for a business owner, not a specialist. A title is at most ${SIMPLE.titleWords} everyday words ("Security audit of the contracts", "Company set-up in the UK", "Landing page with a waitlist"); no jargon, no figures, no qualifiers a newcomer would have to look up. The scope and checks may name the technical detail; the title never does. When the examples are written in specialist words, keep their shape and write plainer.
Rows run ground → build → verify → ship. Verification rows depend on the rows they verify. A ship row depends on the verification that clears it.
Between three and eight rows is usual; never more than twelve. Do not split one deliverable into steps, do not merge two trades into one row, and leave out work the objective does not need yet.
Never invent a job type: a need the registry has no type for is still a row, marked as a general job in the field it belongs to (Other work when no field fits), never left out.
Never price anything; prices come from settled work.`;

type Loose = Partial<CutRow> & { seq?: unknown; typeCode?: unknown; title?: unknown; dependsOn?: unknown; scope?: unknown; criteria?: unknown; phase?: unknown; gap?: unknown; field?: unknown };

const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

/**
 * Pure. Rows the registry knows (or marked gap with a field the registry has) come out in a dependency-respecting order, numbered
 * 1..n, deduplicated, each dependency pointing at an earlier row; a loop is broken by dropping the edge that closes it.
 * Row order is kept where it already respects the dependencies, so a hand-ordered template comes out as written.
 */
export function normaliseCut(input: unknown, registry: Registry): CutRow[] {
  if (!Array.isArray(input)) return [];
  const byCode = new Map(registry.filter((r) => r.active).map((r) => [r.code, r]));
  const fields = new Set(registry.map((r) => r.field));
  const seen = new Set<string>();
  const rows: (CutRow & { key: number })[] = [];
  for (const [i, raw] of (input as Loose[]).entries()) {
    if (!raw || typeof raw !== "object") continue;
    const typeCode = clean(raw.typeCode, 40);
    const title = clean(raw.title, LIMITS.title);
    const known = byCode.get(typeCode);
    const gap = raw.gap === true && typeof raw.field === "string" && fields.has(raw.field);
    if (title.length < 3 || (!known && !gap)) continue;
    const dedupe = `${known ? typeCode : "gap"}|${title.toLowerCase()}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    const phase = PHASES.includes(raw.phase as Phase) ? (raw.phase as Phase) : undefined;
    const criteria = Array.isArray(raw.criteria) ? [...new Set(raw.criteria.map((c) => clean(c, LIMITS.criterion)).filter(Boolean))].slice(0, LIMITS.criteria) : [];
    const scope = clean(raw.scope, LIMITS.scope) || undefined;
    const seq = typeof raw.seq === "number" && Number.isInteger(raw.seq) ? raw.seq : i + 1;
    const dependsOn = Array.isArray(raw.dependsOn) ? [...new Set(raw.dependsOn.filter((d): d is number => typeof d === "number" && Number.isInteger(d) && d !== seq))] : [];
    rows.push({ key: seq, seq, typeCode: known ? typeCode : typeCode || "GAP", field: known ? known.field : (raw.field as string), title, dependsOn, ...(scope ? { scope } : {}), ...(criteria.length ? { criteria } : {}), ...(phase ? { phase } : {}), ...(gap ? { gap: true } : {}) });
    if (rows.length === LIMITS.rows) break;
  }
  // dependencies are keyed by the seq the author wrote; ones that point nowhere are dropped
  const keys = new Set(rows.map((r) => r.key));
  for (const r of rows) r.dependsOn = r.dependsOn.filter((d) => keys.has(d));
  // stable topological order: the first row in written order whose dependencies are all placed; a loop is broken at the row written first
  const placed: typeof rows = [];
  const done = new Set<number>();
  const pending = [...rows];
  while (pending.length) {
    let i = pending.findIndex((r) => r.dependsOn.every((d) => done.has(d)));
    if (i < 0) { i = 0; pending[0]!.dependsOn = pending[0]!.dependsOn.filter((d) => done.has(d)); }
    const [r] = pending.splice(i, 1);
    placed.push(r!); done.add(r!.key);
  }
  const renumber = new Map(placed.map((r, i) => [r.key, i + 1]));
  return placed.map((r) => { const { key, ...rest } = r; void key; return { ...rest, seq: renumber.get(r.key)!, dependsOn: r.dependsOn.map((d) => renumber.get(d)!).sort((a, b) => a - b) }; });
}
