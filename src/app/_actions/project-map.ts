"use server";
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the act
import type { Outcome } from "@/core/act";
import { editRows, postPlan, postAfterAi, addBrick, markYours } from "@/modules/studio/acts/plan";
import { quoteAiWork, runAiWorks } from "@/modules/studio/acts/ai-work";
import { pieceChoice } from "./piece-choice";
import { lookBrick } from "@/modules/projects/acts/look";
import { look } from "@/modules/jobs/acts/look";
import type { Route } from "@/modules/projects/ui/PostSheet";
import { companyIdFromHandleOrId } from "@/modules/companies/queries";

// The project map's writes (client call 2026-11-13): each is the Studio's own act, called for the plan the page was drawn with.
const seqs = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 60).slice(0, 60) : []);
/** When the money is held, as the sheet asked (status report 2026-12-11, B03); anything else is the act's own default, held when taken. */
const heldAs = (v: unknown) => (v === "on_post" || v === "on_accept" || v === "none" ? { hold: v as "on_post" | "on_accept" | "none" } : {});
/** The routes the sheet sent, a company's handle made into its id. A row with none goes to the Market. */
async function routed(v: unknown): Promise<{ ok: true; to: { __to?: { seq: number; companyId?: string; societyId?: string }[] } } | { ok: false; refused: true; says: string; code: string }> {
  const to: { seq: number; companyId?: string; societyId?: string }[] = [];
  for (const r of (Array.isArray(v) ? v : []).slice(0, 60) as Partial<Route>[]) {
    const seq = seqs([r?.seq])[0], typed = String(r?.to ?? "").trim().slice(0, 80);
    if (!seq) continue;
    if (r.kind === "society") { to.push({ seq, societyId: typed }); continue; }
    const companyId = await companyIdFromHandleOrId(typed);
    if (!companyId) return { ok: false, refused: true, says: typed ? `No company answers to ${typed}. The handle is on their record page, after the @.` : "Write the company's handle, or send the job to the Market.", code: "no-company" };
    to.push({ seq, companyId });
  }
  return { ok: true, to: to.length ? { __to: to } : {} };
}
const NO_CHANGE: Outcome = { ok: false, refused: true, says: "Nothing was changed.", code: "empty" };

export async function moveBrickAction(a: { planId: string; at: string; order: number[]; links?: { seq: number; dependsOn: number[] }[] }): Promise<Outcome> {
  const set = (Array.isArray(a.links) ? a.links : []).filter((l) => l && typeof l === "object").slice(0, 2).map((l) => ({ seq: Number(l.seq), dependsOn: seqs(l.dependsOn) }));
  return editRows({ planId: String(a.planId), at: String(a.at), set, add: [], drop: [], order: seqs(a.order) });
}

export async function addBrickAction(a: { planId: string; at: string; title: string; fieldId: string; price?: string; dependsOn: number[] }): Promise<Outcome> {
  const price = String(a.price ?? "").trim();
  return editRows({ planId: String(a.planId), at: String(a.at), set: [], drop: [], add: [{ title: String(a.title).slice(0, 160), fieldId: String(a.fieldId).slice(0, 8), ...(price ? { price: price.slice(0, 24) } : {}), dependsOn: seqs(a.dependsOn) }] });
}

/** A new job on a project's map from its "Add a brick" panel (user 2026-11-27), not only one of the company's posted jobs. */
export async function addProjectBrickAction(a: { projectId: string; title: string; fieldId: string; price?: string }): Promise<Outcome> {
  const price = String(a.price ?? "").trim();
  return addBrick({ projectId: String(a.projectId), title: String(a.title).slice(0, 160), fieldId: String(a.fieldId).slice(0, 8), ...(price ? { price: price.slice(0, 24) } : {}) });
}

export type RunQuote = { seq: number; quoteId: string; credits: number; delivers: string; model?: string };
const AT_ONCE = 24; // studio.runAiWorks starts at most this many in one write (RunAiWorksInput, review 2026-11-17)
const STOPS = new Set(["not-allowed", "no-model", "rate-limited"]);
/** Step one of a run: the free check of each Pantara AI brick picked, each kept as the quote the member confirms; a brick it says no to is named, not
 *  the end of the run. `redo` checks a made brick again for "Run again". Nothing is spent. Three at a time, the first AT_ONCE only (`later` counts
 *  the rest); a refusal that stops the run keeps the quotes made before it. */
export async function quoteRunAction(a: { planId: string; seqs: number[]; redo?: boolean }): Promise<{ ok: true; quotes: RunQuote[]; total: number; skipped: { seq: number; says: string }[]; later: number } | { ok: false; says: string }> {
  const all = seqs(a.seqs), now = all.slice(0, AT_ONCE);
  const quotes: RunQuote[] = [], skipped: { seq: number; says: string }[] = [];
  let next = 0, stop: string | null = null;
  const choice = await pieceChoice();
  const worker = async () => {
    while (!stop && next < now.length) {
      const seq = now[next++]!;
      const o = await quoteAiWork({ planId: String(a.planId), seq, ...(a.redo ? { redo: true } : {}), ...choice });
      if (!o.ok) { if (STOPS.has(o.code ?? "")) stop ??= o.says; skipped.push({ seq, says: o.says }); continue; }
      const s = (o.shows ?? {}) as { quoteId?: string; credits?: number; delivers?: string; state?: string; model?: string };
      if (s.quoteId) quotes.push({ seq, quoteId: s.quoteId, credits: Number(s.credits ?? 0), delivers: s.delivers ?? "", ...(s.model && { model: s.model }) }); // a brick already under way or made has no quote
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  if (stop && !quotes.length) return { ok: false, says: stop };
  if (stop) for (const seq of now.slice(next)) skipped.push({ seq, says: stop });
  const at = (seq: number) => now.indexOf(seq);
  quotes.sort((x, y) => at(x.seq) - at(y.seq)); skipped.sort((x, y) => at(x.seq) - at(y.seq));
  return { ok: true, quotes, total: quotes.reduce((t, q) => t + q.credits, 0), skipped, later: all.length - now.length };
}

/** Step two: the confirmed quotes started together, all or none (studio.runAiWorks), then the market bricks picked posted in a write of their own:
 *  a post refused leaves the AI work started. */
export async function runProjectAction(a: { planId: string; quoteIds: string[]; post: number[]; heldWhen?: string; /** who gets a job instead of the Market */ routes?: Route[]; /** the owner ticked the terms in the sheet (Checklist 54) */ confirmed?: boolean }): Promise<Outcome> {
  const to = await routed(a.routes); // a handle nobody has stops the run before a credit is spent
  if (!to.ok) return to;
  const ids = (Array.isArray(a.quoteIds) ? a.quoteIds : []).map(String).slice(0, AT_ONCE);
  const ran = ids.length ? await runAiWorks({ planId: String(a.planId), quoteIds: ids }) : null;
  if (ran && !ran.ok) return ran;
  const post = seqs(a.post);
  if (!post.length) return ran ?? NO_CHANGE;
  const o = await postPlan({ planId: String(a.planId), seqs: post, ...heldAs(a.heldWhen), ...to.to, ...(a.confirmed === true && { confirmed: true }) });
  // credits already spent on the AI pieces stay a success; the market half says why it did not post (ship-gate 2026-11-16)
  if (ran?.ok && !o.ok) return { ...ran, says: `${ran.says} The market jobs were not posted: ${o.says}` };
  return { ...o, says: `${ran ? `${ran.says} ` : ""}${o.says}` };
}

/** The confirm-before-post sheet's one press (design/35): the lines the member changed are saved as the plan's own edit, then the run goes out as confirmed. */
export async function runWithEditsAction(a: { planId: string; at: string; edits: { seq: number; title?: string; scope?: string | null; price?: string; due?: string | null; criteria?: string[]; measures?: string[]; estimate?: boolean }[]; quoteIds: string[]; post: number[]; /** market rows held for a Pantara AI piece: posted later, edited now */ hold?: number[]; /** when the buyer's money is held */ heldWhen?: string; /** who gets a job instead of the Market */ routes?: Route[]; /** the owner ticked the terms in the sheet (Checklist 54) */ confirmed?: boolean }): Promise<Outcome> {
  const named = await routed(a.routes); // checked before the edits too, held rows included, so a wrong handle changes nothing
  if (!named.ok) return named;
  const set = (Array.isArray(a.edits) ? a.edits : []).slice(0, 60).map((e) => ({
    seq: Number(e.seq), ...(typeof e.title === "string" && { title: e.title.slice(0, 160) }), ...(e.scope !== undefined && { scope: e.scope ? String(e.scope).slice(0, 600) : null }), ...(typeof e.price === "string" && { price: e.price.slice(0, 24) }), ...(e.due !== undefined && { due: e.due ? String(e.due).slice(0, 10) : null }),
    ...(Array.isArray(e.criteria) && e.criteria.length > 0 && { criteria: e.criteria.slice(0, 20).map((c) => String(c).slice(0, 300)) }),
    ...(Array.isArray(e.measures) && { measures: e.measures.slice(0, 8).map((m) => String(m).slice(0, 200)) }),
  }));
  const posting = new Set([...seqs(a.post), ...seqs(a.hold ?? [])]); const own = set.filter((e) => posting.has(e.seq)); // only the market lines the sheet shows are edited, held ones too: they post later at what was confirmed (review 2026-12-09, #59 review 2026-12-10)
  let saved: string | undefined; // the plan's version after the save, so a refused run can be pressed again from the same sheet (QA 2026-12-12 F1)
  if (own.length) { const o = await editRows({ planId: String(a.planId), at: String(a.at), set: own, add: [], drop: [] }); if (!o.ok) return o; saved = (o.shows as { at?: string } | undefined)?.at; }
  const estimated = new Set((Array.isArray(a.edits) ? a.edits : []).filter((e) => e?.estimate === true).map((e) => Number(e.seq)));
  const changed = own.filter((e) => Object.keys(e).some((k) => k !== "seq" && !(k === "due" && estimated.has(e.seq)))).length > 0; // a shown estimate is no change of theirs (QA 2026-12-12 #39)
  // rows held for a Pantara AI piece are handed to the server, which posts them once it is done: the page need not stay open (QA 2026-12-10 #6)
  const hold = seqs(a.hold ?? []);
  const later = () => postAfterAi({ planId: String(a.planId), seqs: hold, ...heldAs(a.heldWhen), ...(a.confirmed === true && { confirmed: true }), ...(named.to.__to && { __to: named.to.__to.filter((t) => hold.includes(t.seq)) }) });
  if (!seqs(a.post).length && !(Array.isArray(a.quoteIds) && a.quoteIds.length) && hold.length) {
    const h = await later();
    if (!h.ok) return { ...h, ...(saved && { at: saved }), ...(changed && { says: `Your changes were saved; nothing went out: ${h.says}` }) };
    return { ...h, says: `${changed ? "Your changes were saved. " : ""}Nothing went to the Market yet. ${h.says}` };
  }
  const o = await runProjectAction({ planId: a.planId, quoteIds: a.quoteIds, post: a.post, heldWhen: a.heldWhen, routes: a.routes, confirmed: a.confirmed });
  if (!o.ok) return { ...o, ...(saved && { at: saved }), ...(changed && { says: `Your changes were saved; nothing went out: ${o.says}` }) };
  if (!hold.length) return o;
  const h = await later(); // what already went out stays a success; the held half says why it will not post by itself
  return { ...o, says: `${o.says} ${h.ok ? h.says : `The jobs after Pantara AI will not post by themselves: ${h.says}`}` };
}

/** A brick opened on a project's map (0117): a posted one counts as a look at its job, a plan brick by its key; the owner's own opens count
 *  nothing, and nothing is said back (client call 2026-11-07, 16:18). */
/** The owner's own job: done, or back on the to-do list (Checklist 23). */
export async function markYoursAction(a: { planId: string; seq: number; done: boolean }): Promise<Outcome> {
  return markYours({ planId: a.planId, seq: a.seq, done: a.done });
}

export async function lookBrickAction(a: { code: string; brick: string; jobId?: string | null }): Promise<void> {
  if (a.jobId && /^[0-9a-f-]{36}$/i.test(String(a.jobId))) { await look({ jobId: String(a.jobId) }); return; }
  await lookBrick({ code: String(a.code ?? "").slice(0, 20), brick: String(a.brick ?? "").slice(0, 120) });
}

