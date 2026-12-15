// What "Run project" does with a plan's bricks (client call 2026-11-13): Pantara AI starts every brick switched on; the human bricks go out, except those that wait on work Pantara AI has not finished.
import type { Brick } from "../workspace-queries";

/** A brick named in a list asks the map to open it, by its map id `planId:seq` (client call 2026-12-07, 01:06:12). */
export const OPEN_BRICK = "project:open-brick";
/** Asks the Run section to open its confirm-before-post sheet (design/35): nothing posts without it. */
export const REVIEW_RUN = "project:review-run";
export type ReviewAsk = { planId?: string; took: "opened" | "busy" | null };
/** Opens the confirm sheet of the plan's Run section (any Run when no plan is named): "busy" when that sheet cannot open now, "none" when
 *  the page has no Run for it. */
/** A Run section's answer to an ask: it opens its sheet only for its own plan, and says "busy" when its sheet cannot open now. */
export function takeReview(d: ReviewAsk | null | undefined, planId: string, can: boolean): boolean {
  if (!d || d.took === "opened" || (d.planId && d.planId !== planId)) return false;
  if (!can) { d.took ??= "busy"; return false; }
  d.took = "opened";
  return true;
}
export function askReviewRun(planId?: string): "opened" | "busy" | "none" {
  const detail: ReviewAsk = { planId, took: null };
  window.dispatchEvent(new CustomEvent<ReviewAsk>(REVIEW_RUN, { detail }));
  return detail.took ?? "none";
}
/** Asks the page to show only the bricks in one Now-strip state, or all again. */
export type NowKind = "making" | "made" | "waiting" | "market";

/** One state word for a brick, the same words as the Now strip (design/35): said once, never as a second story. */
export function brickState(b: Pick<Brick, "postedJobId" | "ai" | "price" | "jobState" | "capital" | "locked" | "yours">): { kind: NowKind | "next"; word: string } {
  const w = b.ai?.work?.state;
  if (b.yours && !b.postedJobId) return b.yours.done ? { kind: "made", word: "Done" } : { kind: "waiting", word: "Yours" }; // the owner's own job (Checklist 23)
  if (b.locked && !b.postedJobId && !w) return { kind: "waiting", word: "Locked" }; // past the plan's limit until an upgrade (client checklist 2026-12-14)
  if (b.postedJobId) return { kind: b.jobState === "confirmed" || b.jobState === "paid" ? "made" : "market", word: b.jobState && b.jobState !== "open" ? ({ accepted: "In hand", delivered: "Delivered", confirmed: "Done", paid: "Done", disputed: "Disputed" } as Record<string, string>)[b.jobState] ?? "On the Market" : "On the Market" };
  if (w === "running") return { kind: "making", word: "Making" };
  if (w === "done") return { kind: "made", word: "Made" };
  if (w === "failed") return { kind: "waiting", word: "Stopped" };
  if (b.ai?.by !== "ai" && !b.capital && !(b.price !== null && BigInt(b.price) > 0n)) return { kind: "waiting", word: "Needs a price" };
  return { kind: "next", word: b.ai?.by === "ai" ? "Next" : "Not posted" };
}
export const wordOf = (b: Parameters<typeof brickState>[0]) => brickState(b).word;

/** The rows a later row may follow: posted, Pantara AI's, or the owner's own job marked done (QA 2026-12-14 A review). */
export const doneSeqsOf = (bricks: Pick<Brick, "seq" | "postedJobId" | "ai" | "yours">[]) => new Set(bricks.filter((b) => b.postedJobId || b.ai?.by === "ai" || b.yours?.done).map((b) => b.seq));
/** Why a row that is not ready cannot post yet; nothing for the owner's own job or a locked one, which never post from here. */
export const notReadyWhy = (b: Pick<Brick, "yours" | "locked" | "capital" | "price" | "after">): string =>
  b.yours || b.locked ? "" : b.capital?.locked ? b.capital.why ?? "" : b.price === null ? "Set a price to post it." : b.after.length ? "Post what it waits on first." : "";

type Run = Pick<Brick, "seq" | "after" | "postedJobId" | "ai" | "capital" | "price" | "locked" | "yours">;

const priced = (b: Run) => b.price !== null && BigInt(b.price) > 0n;
const aiOpen = (b: Run) => b.ai?.by === "ai" && b.ai.mode !== "preview" && !b.postedJobId && b.ai.work?.state !== "done";

export function runPlan<B extends Run>(bricks: B[]) {
  const by = new Map(bricks.map((b) => [b.seq, b]));
  const waitsOnAi = (b: B, seen = new Set<number>()): boolean => b.after.some((a) => {
    if (seen.has(a.seq)) return false;
    seen.add(a.seq);
    const x = by.get(a.seq);
    return !!x && (aiOpen(x) || (!x.postedJobId && waitsOnAi(x, seen)));
  });
  // a row after the owner's own job waits for its Mark done, as its own line says (doneSeqsOf; QA 2026-12-14 A review)
  const waitsOnYours = (b: B, seen = new Set<number>()): boolean => b.after.some((a) => {
    if (seen.has(a.seq)) return false;
    seen.add(a.seq);
    const x = by.get(a.seq);
    return !!x && !x.postedJobId && ((!!x.yours && !x.yours.done) || waitsOnYours(x, seen));
  });
  const human = bricks.filter((b) => !b.postedJobId && !b.locked && !b.yours && b.ai?.by !== "ai" && !b.capital && priced(b));
  return {
    start: bricks.filter((b) => aiOpen(b) && !b.locked && b.ai!.can && b.ai!.work?.state !== "running"),
    running: bricks.filter((b) => b.ai?.work?.state === "running"),
    post: human.filter((b) => !waitsOnAi(b) && !waitsOnYours(b)),
    unpriced: bricks.filter((b) => !b.postedJobId && !b.locked && !b.yours && b.ai?.by !== "ai" && !b.capital && !priced(b)),
    /** the owner's own jobs still to do: on their to-do list, never posted (Checklist 23) */
    yours: bricks.filter((b) => !!b.yours && !b.yours.done && !b.postedJobId),
    held: human.filter((b) => waitsOnAi(b) && !waitsOnYours(b)),
    /** priced market rows that wait on the owner's own job not yet marked done: shown, posted once it is */
    afterYours: human.filter((b) => waitsOnYours(b)),
    /** past the plan's jobs a project: shown on the map, left out of every run until an upgrade */
    locked: bricks.filter((b) => b.locked && !b.postedJobId && !b.ai?.work),
  };
}

/** A held row whose Pantara AI pieces are neither being made nor starting now: it cannot post by itself (QA 2026-12-10 #6). */
export function stalledHeld<B extends Run>(bricks: B[], seq: number, starting: number[] = []): boolean {
  const by = new Map(bricks.map((b) => [b.seq, b]));
  const pieces: B[] = []; const seen = new Set<number>();
  const walk = (s: number) => { for (const a of by.get(s)?.after ?? []) { if (seen.has(a.seq)) continue; seen.add(a.seq); const x = by.get(a.seq); if (!x) continue; if (aiOpen(x)) pieces.push(x); else if (!x.postedJobId) walk(x.seq); } };
  walk(seq);
  return pieces.length > 0 && pieces.every((x) => x.ai?.work?.state !== "running" && !starting.includes(x.seq));
}

/** Each row's due date: the member's own, else its weeks after the latest due of every row it waits on, never before tomorrow (QA 2026-12-11 #4). */
export function chainDues(bricks: { seq: number; weeks?: number | null; after: { seq: number }[] }[], dues: Record<number, string>, now = Date.now()): Record<number, string> {
  const by = new Map(bricks.map((b) => [b.seq, b]));
  const out: Record<number, string> = {}, walking = new Set<number>();
  const dueOf = (seq: number): number => {
    if (out[seq]) return Date.parse(out[seq]);
    const b = by.get(seq)!;
    walking.add(seq);
    const start = Math.max(now, ...b.after.filter((a) => by.has(a.seq) && !walking.has(a.seq)).map((a) => dueOf(a.seq)));
    walking.delete(seq);
    out[seq] = dues[seq] ?? new Date(Math.max(now + 864e5, start + (b.weeks ?? 2) * 7 * 864e5)).toISOString().slice(0, 10);
    return Date.parse(out[seq]);
  };
  for (const b of bricks) dueOf(b.seq);
  return out;
}

export type RunMode = "all" | "ai" | "pick";
/** What one press runs (client call 2026-11-07): everything; Pantara AI's bricks only, the rest posted later; or only the bricks picked. */
export function runPick(run: ReturnType<typeof runPlan>, mode: RunMode, picked: number[]) {
  const take = (bs: { seq: number }[]) => bs.map((b) => b.seq).filter((s) => mode === "all" || mode === "ai" || picked.includes(s));
  return { start: take(run.start), post: mode === "ai" ? [] : take(run.post), hold: mode === "ai" ? [] : take(run.held) };
}

type Waits = { seq: number; title: string; after: { seq: number }[] };
export type Clash = { dep: number; job: number };
export type MoveCheck = { ok: true } | { ok: false; clashes: Clash[]; says: string };

/** Whether `seq` may go to index `to` of `order` without a job landing before one it waits on; the clash is named in the numbers the cards show (client call 2026-11-13, "highlight why a job can't be placed before another"). */
export function moveCheck(bricks: Waits[], order: number[], seq: number, to: number): MoveCheck {
  const by = new Map(bricks.map((b) => [b.seq, b]));
  const next = order.filter((s) => s !== seq); next.splice(to, 0, seq);
  const at = new Map(next.map((s, i) => [s, i]));
  const num = new Map(order.map((s, i) => [s, i + 1]));
  const clashes: Clash[] = [];
  for (const b of bricks) for (const a of b.after) {
    if (b.seq !== seq && a.seq !== seq) continue; // only a move of `seq` can break an edge it is on
    if (at.has(a.seq) && at.has(b.seq) && at.get(a.seq)! > at.get(b.seq)!) clashes.push({ dep: a.seq, job: b.seq });
  }
  if (!clashes.length) return { ok: true };
  const c = clashes[0]!;
  const dep = by.get(c.dep)!, say = c.job === seq
    ? `Job ${num.get(c.job)} waits on job ${num.get(c.dep)} (${dep.title}), so it can't go before it.`
    : `Job ${num.get(c.job)} (${by.get(c.job)!.title}) waits on job ${num.get(c.dep)}, so job ${num.get(c.dep)} can't go after it.`;
  return { ok: false, clashes, says: clashes.length > 1 ? `${say} (${clashes.length - 1} more)` : say };
}

export type DropLink = { seq: number; dependsOn: number[] };
/** What a brick dropped onto a card waits on (owner, 2026-11-14: a dropped brick must move on the map, and sit "aligned with" the card it lands on): the card's own waits, so it joins that card's column; never itself or a brick that waits on it. */
export function dropLinks(bricks: Waits[], seq: number, onto: number): DropLink[] {
  const by = new Map(bricks.map((b) => [b.seq, b]));
  const deps = (s: number) => by.get(s)?.after.map((a) => a.seq) ?? [];
  const reaches = (from: number, to: number, seen = new Set<number>()): boolean => deps(from).some((d) => d === to || (!seen.has(d) && (seen.add(d), reaches(d, to, seen))));
  if (onto === seq || !by.has(onto)) return [];
  const want = deps(onto).filter((d) => d !== seq && !reaches(d, seq)), had = deps(seq);
  return want.length === had.length && want.every((d) => had.includes(d)) ? [] : [{ seq, dependsOn: want }];
}

/** Where a plan's board sends the member: a posted plan with a project lives on the project's page, one page per project (client call 2026-11-24, 01:25:55). */
export const projectHomeOf = (plan: { state: string; project: { code: string } | null }): string | null => (plan.state === "posted" && plan.project ? `/projects/${plan.project.code}` : null);

/** The work id at the end of a result's href, `/studio/<plan>/ai/<work>`. */
export const workIdOf = (href: string | null): string | null => href?.split("/").pop() || null;

/** The Now-strip kind of a map node, for the Now strip's filter (design/35). */
export function nodeKind(n: { kind: string; price: string | null; ai: unknown; field?: { name: string }; state?: string; hold?: string }, ai: { state: string } | null): NowKind | "next" {
  if (n.hold) return "waiting";
  if (ai?.state === "running") return "making";
  if (ai?.state === "done") return "made";
  if (ai?.state === "failed") return "waiting";
  if (n.kind === "job" || n.state === "done") return n.state === "done" ? "made" : "market"; // a closed job is Made, as the Now strip counts it (QA 2026-12-10 #3)
  if (n.ai) return "next";
  return n.price || n.field?.name === "Capital" ? "next" : "waiting"; // a raise has no price and is not Run's unpriced (runPlan skips capital)
}
