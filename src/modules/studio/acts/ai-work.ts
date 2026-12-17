// studio.quoteAiWork / runAiWork / editAiWork / sizeAiChange / changeAiWork — a plan row set to Pantara AI is made by Claude, for credits (client call 2026-11-07, P12; design/09 §Pantara AI work)
import { readDocuments } from "@/core/documents";
import { locksOf } from "../locks";
import { keepWorkFiles } from "@/core/agent/work-files";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { may } from "@/core/authz";
import { Refused } from "@/core/errors";
import { uuidv7 } from "@/core/ids";
import { enqueue } from "@/core/jobs";
import { engine, creditBalance, priceFor, metered, ownKeyPays, type SizeResult, type ScopeResult } from "@/core/ports/engine";
import { pieceModel, timesOf } from "@/core/engine/models";
import { weighed, pieceFormOf, pieceModelLine } from "@/core/engine/model-pick";
import { sanitiseSvg } from "@/core/engine/svg";
import { WorkMeta, sizeByRules, scopeByRules } from "@/core/engine/work";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { QuoteAiWorkInput, RunAiWorkInput, SetAiVersionsInput, RunAiWorksInput, EditAiWorkInput, SizeAiChangeInput, ChangeAiWorkInput } from "../schema";
import { aiWorkAllowed, aiRowOf, workHref, formOf, CHANGE_KIND, EDIT_KIND, RUN_KIND, AI_WORK_BACKSTOP_MS } from "../ai-work";
import { recolour, setText, textOf, coloursOf } from "../svg-edit";
import { roleIn } from "@/modules/projects/role-queries";

/** The row's AI piece checked under the plan's lock: who may, that the row can be made, and the work already there. */
async function aiRowFor(tx: Tx, actor: Actor, planId: string, seq: number) {
  // the plan row is locked first: two presses for the same row queue here, and the second finds the first's work
  const p = await tx.selectFrom("studio_plans").select(["id", "company_id", "rows", "objective", "project_id"]).where("id", "=", planId).forUpdate().executeTakeFirst();
  if (!p || p.company_id !== actor.companyId) throw new Refused("No such plan.", "not-found");
  const can = aiWorkAllowed(actor); // the job.post rule, as may() checks it
  if (!can.ok) throw new Refused(can.why, "not-allowed");
  may(actor, "job.post", null);
  if (p.project_id) { // spending on a project's plan is for its owner and managers (Checklist 96: a member cannot post or spend)
    const r = await roleIn(p.project_id, actor, tx);
    may(actor, "project.run", { role: r?.role ?? null, closed: r?.closed });
  }
  const row = aiRowOf(p.rows, seq);
  if (!row) throw new Refused(`There is no row ${seq} in this plan.`, "not-found");
  if (!row.ai) throw new Refused(`Pantara AI cannot build row ${seq}; it goes to the market.`, "not-ai");
  const preview = row.ai.mode === "preview"; // a preview rides beside the market build: posted or not, the row stays the market's
  if (row.postedJobId && !preview) throw new Refused(`Row ${seq} is posted to the market already, so Pantara AI does not make it too.`, "posted-row");
  if (row.by !== "ai" && !preview) throw new Refused(`Row ${seq} is set to the market. Switch it to Pantara AI first.`, "by-market");
  const eng = await engine();
  if (!eng.work) throw new Refused("Pantara AI is not switched on here yet, so nothing was charged. Post this row to the market instead.", "no-model");
  // only work of the row's own form is its work: an older piece of another kind does not stand in for a preview (QA 2026-11-08)
  const last = await tx.selectFrom("studio_ai_works").select(["id", "state", "created_at"]).where("plan_id", "=", p.id).where("seq", "=", seq).where("state", "<>", "quoted")
    .where("kind", preview ? "=" : "<>", "site").orderBy("created_at", "desc").limit(1).executeTakeFirst();
  return { p, row, eng, last };
}

/** studio.quoteAiWork — free: the check before a first run says whether Pantara AI can make the row, exactly what it hands over and its
 *  price by size, kept as a quote the member confirms (user decision 2026-11-08). Nothing is spent here. */
type QuoteShows = { workId?: string; quoteId?: string; state: string; credits: number; delivers?: string; size?: string; why?: string; /** the model line (pieceModelLine) */ model?: string };
export const quoteAiWork = defineAct({
  name: "studio.quoteAiWork",
  input: QuoteAiWorkInput,
  requires: "company",
  rate: { gate: "studio.quote", subject: (_, a) => a.companyId ?? a.personId }, // a preview never eats the Studio's cut budget
  async run({ input, actor, tx, emit }) {
    const { p, row, eng, last } = await aiRowFor(tx, actor, input.planId, input.seq);
    if (last?.state === "running") return did<QuoteShows>(`Pantara AI is already making row ${input.seq}.`, { href: workHref(p.id, last.id), shows: { workId: last.id, state: "running", credits: 0 } });
    if (last?.state === "done" && !input.redo) return did<QuoteShows>(`Row ${input.seq} is made already; open it, or make it again.`, { href: workHref(p.id, last.id), shows: { workId: last.id, state: "done", credits: 0 } });
    const locks = await locksOf(tx, actor.companyId!, p); // a job past the plan's limit is not made until an upgrade (client checklist 2026-12-14)
    if (locks.locked.has(input.seq)) throw new Refused(`Row ${input.seq} is locked. ${locks.says ?? ""}`.trim(), "locked", { href: "/premium" });
    const form = formOf(row);
    const pf = pieceFormOf(form, row.ai?.kind);
    const pm = pieceModel({ form: pf, picked: input.__model, best: input.__best ?? true, own: await ownKeyPays(tx, actor.companyId!) });
    const modelOf = (base: number) => (pm && pf ? pieceModelLine({ form: pf, made: pm.made.label, ...(pm.rec && { rec: pm.rec.label, why: pm.why!, gap: weighed(base, pm.rec.times) - weighed(base, pm.picked.times), picked: pm.picked.label }) }) : undefined);
    // reused for 30 min so the price never wanders between looks (UX review 2026-12-09)
    const kept = await tx.selectFrom("studio_ai_works").select(["id", "credits", "size", "note", "credit_kind", "created_at"]).where("plan_id", "=", p.id).where("seq", "=", input.seq).where("company_id", "=", actor.companyId!).where("state", "=", "quoted")
      .where((eb) => (pm?.made.id ? eb("model", "=", pm.made.id) : eb("model", "is", null))).where("created_at", ">", new Date(Date.now() - 30 * 60_000)).$if(!!last, (q) => q.where("created_at", ">", last!.created_at)).orderBy("created_at", "desc").executeTakeFirst();
    const changed = kept ? (await tx.selectFrom("studio_plans").select("updated_at").where("id", "=", p.id).executeTakeFirst())?.updated_at : null;
    if (kept && kept.size && changed && new Date(kept.created_at) >= new Date(changed)) {
      const model = modelOf(Math.round(kept.credits / (pm?.made.times ?? 1)));
      return did<QuoteShows>(`Pantara AI can make: ${kept.note ?? row.title} · ${kept.credits} credit${kept.credits === 1 ? "" : "s"}.`, { shows: { quoteId: kept.id, state: "quoted", delivers: kept.note ?? row.title, size: kept.size, credits: kept.credits, ...(model && { model }) } });
    }
    // a picture is one image-model call at a known cost, so no model is asked first (Studio as Claude, 2026-11-26; design/09 §Pictures)
    const scoped: ScopeResult = form === "photo" ? { can: true, delivers: `A picture made for ${row.title}, 1K, PNG, to download`.slice(0, 200), size: "standard", why: "One picture, made to your brief." } : await (async () => {
      const req = { objective: p.objective, title: row.workTitle, what: row.ai!.what, scope: row.scope, criteria: row.criteria, form, website: row.ai?.kind === "website", code: row.ai?.kind === "code" };
      // a check that fails is scoped by the rules: the member still sees what they get and its price before anything is spent
      return eng.scopeWork
        ? await metered({ companyId: actor.companyId!, personId: actor.personId }, "ai_work.scope", req, async (signal) => ({ outcome: "answered" as const, ...(await eng.scopeWork!({ ...req, signal })) }), 20_000)
          .then((m) => (m.result.outcome === "answered" ? (m.result as ScopeResult) : scopeByRules(req))).catch(() => scopeByRules(req))
        : scopeByRules(req);
    })();
    if (!scoped.can) throw new Refused(`${scoped.why || `Pantara AI cannot make row ${input.seq} well.`} Nothing was charged.`, "ai-cannot");
    const kind = RUN_KIND[scoped.size];
    const base = await priceFor(tx, actor.companyId!, kind);
    // made with the picked model, or the recommended one under Best quality, and weighed by it (client 2026-12-02)
    const credits = weighed(base, pm?.made.times ?? 1);
    const model = modelOf(base);
    const id = uuidv7();
    await tx.insertInto("studio_ai_works").values({ id, company_id: actor.companyId!, person_id: actor.personId, plan_id: p.id, seq: input.seq, kind: form, title: row.title, state: "quoted", credits, credit_kind: kind, model: pm?.made.id ?? null, size: scoped.size, note: scoped.delivers.slice(0, 200), versions: form === "visual" ? input.versions ?? null : null }).execute();
    await emit({ name: "studio.ai_work_quoted", subjectType: "studio_plan", subjectId: p.id, data: { quoteId: id, seq: input.seq, size: scoped.size, credits } });
    return did<QuoteShows>(`Pantara AI can make: ${scoped.delivers} · ${credits} credit${credits === 1 ? "" : "s"}.`, { shows: { quoteId: id, state: "quoted", delivers: scoped.delivers, size: scoped.size, credits, why: scoped.why, ...(model && { model }) } });
  },
});

/** studio.runAiWork — the confirmed quote: its price spent under the credit lock in the same write that starts the work. */
export const runAiWork = defineAct({
  name: "studio.runAiWork",
  input: RunAiWorkInput,
  requires: "company",
  rate: { gate: "studio.decompose", subject: (_, a) => a.companyId ?? a.personId },
  run: ({ input, actor, tx, emit }) => startQuote(tx, actor, emit, input.quoteId),
});

type Emit = Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["emit"];
type RunShows = { workId: string; state: string; credits: number; started?: true };
async function startQuote(tx: Tx, actor: Actor, emit: Emit, quoteId: string) {
  const q = await tx.selectFrom("studio_ai_works").selectAll().where("id", "=", quoteId).executeTakeFirst();
  if (!q || q.company_id !== actor.companyId || q.from_id || !q.credit_kind) throw new Refused("No such price to confirm.", "not-found");
  const { p, row, last } = await aiRowFor(tx, actor, q.plan_id, q.seq);
  const locked = await tx.selectFrom("studio_ai_works").select("state").where("id", "=", q.id).forUpdate().executeTakeFirstOrThrow();
  if (locked.state !== "quoted") return did<RunShows>("That piece is already under way.", { href: workHref(p.id, q.id), shows: { workId: q.id, state: locked.state, credits: 0 } });
  if (last?.state === "running") return did<RunShows>(`Pantara AI is already making row ${q.seq}.`, { href: workHref(p.id, last.id), shows: { workId: last.id, state: "running", credits: 0 } });
  // a quote given before the row's newest piece started is spent: confirming it later would charge for the row again without "make it again" (PR 28 review)
  if (last?.state === "done" && new Date(last.created_at).getTime() > new Date(q.created_at).getTime()) return did<RunShows>(`Row ${q.seq} is made already; open it, or make it again.`, { href: workHref(p.id, last.id), shows: { workId: last.id, state: "done", credits: 0 } });
  if (Date.now() - new Date(q.created_at).getTime() > QUOTE_MS) throw new Refused("That price was given over an hour ago; ask Pantara AI again to see it now.", "stale");
  if (weighed(await priceFor(tx, q.company_id, q.credit_kind), timesOf(q.model)) !== q.credits) throw new Refused("The price has changed since it was shown; ask Pantara AI again to see it now.", "stale");
  // now() is the write's start, so every piece runAiWorks starts together carries one stamp: tellProjectRun's run (review 2026-11-23)
  const { price } = await spend(tx, actor.companyId!, q.credit_kind, async () => {
    await tx.updateTable("studio_ai_works").set({ state: "running", version: 1, title: row.title, created_at: sql`now()` }).where("id", "=", q.id).execute();
  }, timesOf(q.model));
  // started at once after commit (jobs.ts); the queue picks it up only if that run never finishes
  await enqueue("studio.aiWork", { workId: q.id }, { tx, runAt: new Date(Date.now() + AI_WORK_BACKSTOP_MS), maxAttempts: 4 });
  await emit({ name: "studio.ai_work_started", subjectType: "studio_plan", subjectId: p.id, data: { workId: q.id, seq: q.seq, credits: price } });
  return did<RunShows>(`Pantara AI is making ${row.title}; it lands here in a minute or two.`, { href: workHref(p.id, q.id), shows: { workId: q.id, state: "running", credits: price, started: true } });
}

/** studio.runAiWorks — several confirmed quotes of one plan started in one write, all or none: the batch's total is checked under the plan and
 *  credit locks, then each starts as runAiWork does; they run side by side after commit (client call 2026-11-07, "run them in parallel"). */
export const runAiWorks = defineAct({
  name: "studio.runAiWorks",
  input: RunAiWorksInput,
  requires: "company",
  rate: { gate: "studio.decompose", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    // the plan before the credits, the order every single run takes them in, so a batch and a single press never wait on each other
    const p = await tx.selectFrom("studio_plans").select(["id", "company_id", "project_id"]).where("id", "=", input.planId).forUpdate().executeTakeFirst();
    if (!p || p.company_id !== actor.companyId) throw new Refused("No such plan.", "not-found");
    const can = aiWorkAllowed(actor);
    if (!can.ok) throw new Refused(can.why, "not-allowed");
    may(actor, "job.post", null);
    if (p.project_id) { const r = await roleIn(p.project_id, actor, tx); may(actor, "project.run", { role: r?.role ?? null, closed: r?.closed }); }
    const ids = [...new Set(input.quoteIds)];
    // the quote rows before the credit lock, as a single run takes them, so a piece finishing meanwhile never deadlocks the batch (ship-gate 2026-11-16)
    const qs = await tx.selectFrom("studio_ai_works").select(["id", "plan_id", "seq", "state", "credits"]).where("id", "in", ids).where("company_id", "=", actor.companyId!).orderBy("id").forUpdate().execute();
    if (qs.length !== ids.length || qs.some((q) => q.plan_id !== p.id)) throw new Refused("No such price to confirm.", "not-found");
    await sql`select pg_advisory_xact_lock(hashtext(${actor.companyId!}))`.execute(tx);
    const total = [...new Map(qs.filter((q) => q.state === "quoted").map((q) => [q.seq, q.credits])).values()].reduce((t, c) => t + c, 0); // one row is made once
    const balance = await creditBalance(tx, actor.companyId!);
    if (balance < total) throw new Refused(`You have ${balance} credit${balance === 1 ? "" : "s"}; these cost ${total} together, so none was started. Run fewer at once, or top up: credits renew monthly with your plan.`, "no-credits", { href: "/premium#credits" });
    const started: RunShows[] = [];
    for (const id of ids) started.push((await startQuote(tx, actor, emit, id)).shows!);
    // a free start (own model key) is still a start (review 2026-11-17)
    const spent = started.reduce((t, s) => t + s.credits, 0), making = started.filter((s) => s.started).length;
    // one plain sentence (Kirill, Telegram 2026-12-07: "AI jargon")
    return did<{ works: RunShows[]; credits: number }>(making ? `Pantara AI is making ${making} piece${making === 1 ? "" : "s"}${spent ? `: ${spent.toLocaleString("en-GB")} credit${spent === 1 ? "" : "s"} used, ${(balance - spent).toLocaleString("en-GB")} left.` : "."}` : "Those pieces are already under way.", { shows: { works: started, credits: spent } });
  },
});

/** Checked and spent under the company's credit lock, in the same write as the work row: no read of the balance outside it (metered()'s lock). */
async function spend(tx: Tx, companyId: string, kind: string, write: (credits: number) => Promise<void>, times = 1): Promise<{ price: number; balance: number }> {
  await sql`select pg_advisory_xact_lock(hashtext(${companyId}))`.execute(tx);
  const price = weighed(await priceFor(tx, companyId, kind), times);
  const balance = await creditBalance(tx, companyId);
  if (balance < price) throw new Refused(`You have ${balance} credit${balance === 1 ? "" : "s"}; this costs ${price}. Credits renew monthly with your plan, and a bigger plan has more.`, "no-credits", { href: "/premium#credits" });
  await write(price);
  if (price > 0) await tx.insertInto("credit_ledger").values({ id: uuidv7(), company_id: companyId, delta: -price, balance_after: balance - price, reason: `spend:${kind}`, engine_call_id: null }).execute();
  return { price, balance };
}

/** The newest made version of the piece `workId` belongs to, locked with its first version's row, so two new versions cannot take the same
 *  number. Edits and changes build on the newest, whichever version the page shows: a change from an older one lost a free rename (QA 2026-11-08). */
export async function madePiece(tx: Tx, actor: Actor, workId: string) {
  const seen = await tx.selectFrom("studio_ai_works").select(["id", "root_id", "company_id", "state"]).where("id", "=", workId).executeTakeFirst();
  if (!seen || seen.company_id !== actor.companyId) throw new Refused("No such piece of work.", "not-found");
  const can = aiWorkAllowed(actor);
  if (!can.ok) throw new Refused(can.why, "not-allowed");
  may(actor, "job.post", null);
  const root = seen.root_id ?? seen.id;
  await tx.selectFrom("studio_ai_works").select("id").where("id", "=", root).forUpdate().executeTakeFirst();
  const top = await tx.selectFrom("studio_ai_works").select((eb) => eb.fn.max("version").as("v")).where((eb) => eb.or([eb("id", "=", root), eb("root_id", "=", root)])).where("state", "<>", "quoted").executeTakeFirst();
  const w = await tx.selectFrom("studio_ai_works").selectAll().where((eb) => eb.or([eb("id", "=", root), eb("root_id", "=", root)])).where("state", "=", "done")
    .orderBy("version", "desc").orderBy("created_at", "desc").limit(1).executeTakeFirst();
  if (!w) throw new Refused(seen.state === "running" ? "This piece is still being made; change it once it lands." : "This piece did not finish, so there is nothing to change yet.", "not-done");
  return { w, root, next: Number(top?.v ?? 1) + 1 };
}

const metaOf = (v: unknown): WorkMeta | null => { const m = WorkMeta.safeParse(v); return m.success ? m.data : null; };
const escRe = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The old name as a whole word only: "Bean" renamed to "Kiln" leaves "Beanery" and "beans" as they were (PR 28 review). */
const wordRe = (v: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escRe(v)}(?![\\p{L}\\p{N}])`, "gu");

/** studio.editAiWork — priced by EDIT_KIND (no credits until a price is set): a new version with the name, tagline or colours changed, redrawn on the server from the kept drawing (client feedback 2026-11-08). */
export const editAiWork = defineAct({
  name: "studio.editAiWork",
  input: EditAiWorkInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const { w, root, next } = await madePiece(tx, actor, input.workId);
    if (!w.svg) throw new Refused("This piece has no drawing to edit; ask for a change instead.", "no-drawing");
    const meta = metaOf(w.meta);
    const oldName = meta?.name ?? textOf(w.svg, "name");
    const map = Object.fromEntries(input.recolour.filter((r) => r.from.toLowerCase() !== r.to.toLowerCase()).map((r) => [r.from.toLowerCase(), r.to.toLowerCase()]));
    const renamed = input.name !== undefined && input.name !== oldName;
    const retagged = input.tagline !== undefined && input.tagline !== (meta?.tagline ?? textOf(w.svg, "tagline") ?? "");
    const alt = input.concept === undefined ? null : meta?.concepts?.[input.concept] ?? null;
    if (input.concept !== undefined && !alt) throw new Refused("That direction is not part of this piece.", "not-found");
    if (!alt && !renamed && !retagged && !Object.keys(map).length) throw new Refused("Nothing changed: type a new name or tagline, or pick a new colour.", "empty");
    let svg = recolour(alt ?? w.svg, map);
    if (renamed) svg = setText(svg, "name", input.name!);
    if (retagged) svg = setText(svg, "tagline", input.tagline!);
    const safe = sanitiseSvg(svg);
    if (!safe) throw new Refused("That change could not be drawn safely, so nothing was saved.", "unsafe");
    let body = w.body ?? "";
    if (renamed && oldName) body = body.replace(wordRe(oldName), () => input.name!);
    for (const [a, b] of Object.entries(map)) body = body.replace(new RegExp(escRe(a), "gi"), () => b);
    const nextMeta = meta ? { ...meta, ...(renamed ? { name: input.name!, working: false } : {}), ...(retagged ? { tagline: input.tagline! } : {}), palette: alt ? coloursOf(safe).slice(0, 8).map((hex, i) => ({ name: meta.palette.find((c) => c.hex === hex)?.name ?? `Colour ${i + 1}`, hex })) : meta.palette.map((c) => ({ ...c, hex: map[c.hex] ?? c.hex })), ...(alt && !retagged && { tagline: textOf(safe, "tagline") ?? undefined }), ...(alt && { concepts: meta.concepts!.map((c, i) => (i === input.concept ? w.svg! : c)) }) } : null;
    const title = renamed && oldName ? w.title.replace(wordRe(oldName), () => input.name!) : w.title;
    const note = [alt ? "another direction" : "", renamed ? `name to ${input.name}` : "", retagged ? "tagline" : "", Object.keys(map).length ? `${Object.keys(map).length} colour${Object.keys(map).length === 1 ? "" : "s"}` : ""].filter(Boolean).join(", ");
    const id = uuidv7();
    const { price: credits, balance } = await spend(tx, w.company_id, EDIT_KIND, async (credits) => {
      await tx.insertInto("studio_ai_works").values({ id, company_id: w.company_id, person_id: actor.personId, plan_id: w.plan_id, seq: w.seq, kind: w.kind, title, body, svg: safe, meta: nextMeta ? JSON.stringify(nextMeta) : null, state: "done", credits, root_id: root, from_id: w.id, version: next, model: w.model, note: `Edited: ${note}`, finished_at: new Date() }).execute();
    });
    await emit({ name: "studio.ai_work_edited", subjectType: "studio_plan", subjectId: w.plan_id, data: { workId: id, from: w.id, version: next } });
    return did(`Saved as version ${next}: ${note}${credits ? `; ${credits} credit${credits === 1 ? "" : "s"} used, ${balance - credits} left` : ""}.`, { href: workHref(w.plan_id, id), shows: { workId: id, version: next, credits } });
  },
});

/** studio.sizeAiChange — free: how big the asked change is and what it costs, kept as a quote the member confirms (client feedback 2026-11-08). */
export const sizeAiChange = defineAct({
  name: "studio.sizeAiChange",
  input: SizeAiChangeInput,
  requires: "company",
  rate: { gate: "studio.decompose", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    const { w, root } = await madePiece(tx, actor, input.workId);
    // files that go with the change (call 2026-11-26, 19:06): the Studio's own limits, refused before anything is priced or kept
    const files = input.files === undefined ? { ok: true as const, docs: [] } : readDocuments(input.files);
    if (!files.ok) throw new Refused(files.says, "files");
    const eng = await engine();
    if (!eng.work) throw new Refused("Pantara AI is not switched on here yet, so it cannot change this piece.", "no-model");
    const named = files.docs.length ? ` (with ${files.docs.length === 1 ? "a file" : `${files.docs.length} files`} to use: ${files.docs.map((d) => d.name).join(", ")})` : "";
    const req = { ask: `${input.ask}${named}`, title: w.title, visual: w.kind === "visual" };
    // a sizing that fails is sized by the rules: the member still sees a price before anything is spent
    const sized: SizeResult = eng.sizeChange
      ? await metered({ companyId: w.company_id, personId: actor.personId }, "ai_change.size", req, async (signal) => ({ outcome: "answered" as const, ...(await eng.sizeChange!({ ...req, signal })) }), 20_000)
        .then((m) => (m.result.outcome === "answered" ? (m.result as SizeResult) : sizeByRules(input.ask))).catch(() => sizeByRules(input.ask))
      : sizeByRules(input.ask);
    const credits = weighed(await priceFor(tx, w.company_id, CHANGE_KIND[sized.size]), timesOf(w.model)); // a change is made with the piece's own model
    const id = uuidv7();
    await tx.insertInto("studio_ai_works").values({ id, company_id: w.company_id, person_id: actor.personId, plan_id: w.plan_id, seq: w.seq, kind: w.kind, title: w.title, state: "quoted", credits, credit_kind: CHANGE_KIND[sized.size], model: w.model, root_id: root, from_id: w.id, version: 0, ask: input.ask, size: sized.size, note: sized.why.slice(0, 200) }).execute();
    if (files.docs.length) await keepWorkFiles(tx, id, { personId: actor.personId, companyId: w.company_id }, files.docs);
    await emit({ name: "studio.ai_change_sized", subjectType: "studio_plan", subjectId: w.plan_id, data: { quoteId: id, from: w.id, size: sized.size, credits } });
    return did(`${SIZE_SAYS[sized.size]} · ${credits} credit${credits === 1 ? "" : "s"}. ${sized.why}`, { shows: { quoteId: id, size: sized.size, credits, why: sized.why } });
  },
});
const SIZE_SAYS = { small: "A small tweak", big: "A bigger change", remake: "A full remake" } as const;
const QUOTE_MS = 60 * 60_000;

/** studio.changeAiWork — the confirmed quote: spent at its quoted price and made as the next version, like runAiWork. */
export const changeAiWork = defineAct({
  name: "studio.changeAiWork",
  input: ChangeAiWorkInput,
  requires: "company",
  rate: { gate: "studio.decompose", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    const q = await tx.selectFrom("studio_ai_works").selectAll().where("id", "=", input.quoteId).forUpdate().executeTakeFirst();
    if (!q || q.company_id !== actor.companyId || !q.from_id) throw new Refused("No such change to confirm.", "not-found");
    if (q.state !== "quoted") return did("That change is already under way.", { href: workHref(q.plan_id, q.id), shows: { workId: q.id, state: q.state, credits: 0 } });
    if (Date.now() - new Date(q.created_at).getTime() > QUOTE_MS) throw new Refused("That price was given over an hour ago; ask for the change again to see it now.", "stale");
    const { w, root, next } = await madePiece(tx, actor, q.from_id); // the newest version now, not only the one the price was given on
    const kind = CHANGE_KIND[(q.size ?? "small") as keyof typeof CHANGE_KIND];
    if (weighed(await priceFor(tx, q.company_id, kind), timesOf(q.model)) !== q.credits) throw new Refused("The price of this change has changed since it was shown; ask for it again to see it now.", "stale");
    const { price, balance } = await spend(tx, actor.companyId!, kind, async () => {
      await tx.updateTable("studio_ai_works").set({ state: "running", version: next, root_id: root, from_id: w.id, created_at: new Date(), note: `Changed: ${(q.ask ?? "").slice(0, 160)}` }).where("id", "=", q.id).execute();
    }, timesOf(q.model));
    await enqueue("studio.aiWork", { workId: q.id }, { tx, runAt: new Date(Date.now() + AI_WORK_BACKSTOP_MS), maxAttempts: 4 });
    await emit({ name: "studio.ai_work_started", subjectType: "studio_plan", subjectId: q.plan_id, data: { workId: q.id, seq: q.seq, credits: price, change: q.size } });
    return did(`Pantara AI is making version ${next}.${price ? ` ${price} credit${price === 1 ? "" : "s"} used; ${balance - price} left. They come back if it fails.` : ""}`, { href: workHref(q.plan_id, q.id), shows: { workId: q.id, state: "running", credits: price } });
  },
});

/** studio.setAiVersions — free: how many directions a new logo waiting on its card is drawn as (call 2026-11-26, 17:39). */
export const setAiVersions = defineAct({
  name: "studio.setAiVersions",
  input: SetAiVersionsInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const q = await tx.selectFrom("studio_ai_works").select(["id", "plan_id", "company_id", "state", "kind"]).where("id", "=", input.quoteId).forUpdate().executeTakeFirst();
    if (!q || q.company_id !== actor.companyId) throw new Refused("No such piece waiting to be made.", "not-found");
    if (q.state !== "quoted") throw new Refused("That piece is already under way; the number of directions is set.", "started");
    if (q.kind !== "visual") throw new Refused("Only a new logo or mark is drawn as several directions.", "not-visual");
    await tx.updateTable("studio_ai_works").set({ versions: input.versions }).where("id", "=", q.id).execute();
    await emit({ name: "studio.ai_versions_set", subjectType: "studio_plan", subjectId: q.plan_id, data: { quoteId: q.id, versions: input.versions } });
    return did(`${input.versions} direction${input.versions === 1 ? "" : "s"}, at the same price.`, { shows: { quoteId: q.id, versions: input.versions } });
  },
});
