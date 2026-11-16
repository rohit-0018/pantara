"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { editRows, postPlan } from "@/modules/studio/acts/plan";
import { quoteAiWork, runAiWorks } from "@/modules/studio/acts/ai-work";

// The project map's writes (client call 2026-11-13): each is the Studio's own act, called for the plan the page was drawn with.
const seqs = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 60).slice(0, 60) : []);
const NO_CHANGE: Outcome = { ok: false, refused: true, says: "Nothing was changed.", code: "empty" };

export async function moveBrickAction(a: { planId: string; at: string; order: number[]; links?: { seq: number; dependsOn: number[] }[] }): Promise<Outcome> {
  const set = (Array.isArray(a.links) ? a.links : []).filter((l) => l && typeof l === "object").slice(0, 2).map((l) => ({ seq: Number(l.seq), dependsOn: seqs(l.dependsOn) }));
  return editRows({ planId: String(a.planId), at: String(a.at), set, add: [], drop: [], order: seqs(a.order) });
}

export async function addBrickAction(a: { planId: string; at: string; title: string; fieldId: string; price?: string; dependsOn: number[] }): Promise<Outcome> {
  const price = String(a.price ?? "").trim();
  return editRows({ planId: String(a.planId), at: String(a.at), set: [], drop: [], add: [{ title: String(a.title).slice(0, 160), fieldId: String(a.fieldId).slice(0, 8), ...(price ? { price: price.slice(0, 24) } : {}), dependsOn: seqs(a.dependsOn) }] });
}

export type RunQuote = { seq: number; quoteId: string; credits: number; delivers: string };
/** Step one of a run: the free check of each Pantara AI brick picked, each kept as the quote the member confirms; a brick it says no to is named, not
 *  the end of the run. `redo` checks a made brick again for "Run again". Nothing is spent. */
export async function quoteRunAction(a: { planId: string; seqs: number[]; redo?: boolean }): Promise<{ ok: true; quotes: RunQuote[]; total: number; skipped: { seq: number; says: string }[] } | { ok: false; says: string }> {
  const quotes: RunQuote[] = [], skipped: { seq: number; says: string }[] = [];
  for (const seq of seqs(a.seqs)) {
    const o = await quoteAiWork({ planId: String(a.planId), seq, ...(a.redo ? { redo: true } : {}) });
    if (!o.ok) { if (o.code === "not-allowed" || o.code === "no-model" || o.code === "rate-limited") return { ok: false, says: o.says }; skipped.push({ seq, says: o.says }); continue; }
    const s = (o.shows ?? {}) as { quoteId?: string; credits?: number; delivers?: string; state?: string };
    if (s.quoteId) quotes.push({ seq, quoteId: s.quoteId, credits: Number(s.credits ?? 0), delivers: s.delivers ?? "" }); // a brick already under way or made has no quote
  }
  return { ok: true, quotes, total: quotes.reduce((t, q) => t + q.credits, 0), skipped };
}

/** Step two: the confirmed quotes started together, all or none (studio.runAiWorks), then the market bricks picked posted, in one press. */
export async function runProjectAction(a: { planId: string; quoteIds: string[]; post: number[] }): Promise<Outcome> {
  const ids = (Array.isArray(a.quoteIds) ? a.quoteIds : []).map(String).slice(0, 24);
  const ran = ids.length ? await runAiWorks({ planId: String(a.planId), quoteIds: ids }) : null;
  if (ran && !ran.ok) return ran;
  const post = seqs(a.post);
  if (!post.length) return ran ?? NO_CHANGE;
  const o = await postPlan({ planId: String(a.planId), seqs: post });
  // credits already spent on the AI pieces stay a success; the market half says why it did not post (ship-gate 2026-11-16)
  if (ran?.ok && !o.ok) return { ...ran, says: `${ran.says} The market jobs were not posted: ${o.says}` };
  return { ...o, says: `${ran ? `${ran.says} ` : ""}${o.says}` };
}

/** Human bricks held back for an AI brick are posted once it lands. */
export async function postReadyAction(a: { planId: string; seqs: number[] }): Promise<Outcome> {
  return postPlan({ planId: String(a.planId), seqs: seqs(a.seqs) });
}
