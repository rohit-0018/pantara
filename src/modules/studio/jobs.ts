// studio.aiWork: Claude makes the row the member set to Pantara AI; a failure is stored in words and its credits come back once (P12).
import { correctionsFor } from "./corrections-queries";
import { workFiles } from "@/core/agent/work-files";
import { sql } from "kysely";
import { registerJob, type StepResult } from "@/core/jobs";
import { afterEvent, emitEvent } from "@/core/events";
import { db, tx, type Tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { log } from "@/core/log";
import { env } from "@/core/env";
import { notify, notifyCompany } from "@/core/notify";
import { engine, metered, creditPrice, type WorkResult, type Metered } from "@/core/ports/engine";
import { OWN_KEY_FAILED, OWN_KEY_CHECK } from "@/core/engine/keys";
import { Refused } from "@/core/errors";
import { sanitiseSvg } from "@/core/engine/svg";
import { sanitiseHtml } from "@/core/engine/html";
import { withKit, withPress, withGround, groundFor, POLISH_ASK } from "@/core/engine/site-craft";
import { layerFor } from "@/core/engine/design-refs";
import { fillPhotos, forModel, photoSlots, showsThings, drawsThings, PHOTO_ASK, DRAW_ASK } from "@/core/engine/site-photos";
import { WorkMeta } from "@/core/engine/work";
import { officeKindFor, renderOffice } from "@/core/engine/office";
import { makeImage, type Aspect } from "@/core/engine/images";
import { photoFits } from "@/core/engine/photo-fit";
import { selfCheck } from "@/core/engine/site-critique";
import { shots } from "@/core/ports/shot";
import { prepareFile, takeFile, readStored } from "@/core/files";
import { studioTools } from "@/core/agent/switches";
import { WEB_FETCH_SPEC, webFetch } from "@/modules/agent/general/fetch";
import { RUN_CODE_SPEC, runCode, closeBox, type CodeBox } from "@/modules/agent/general/code";
import { verified } from "./code-check";
import { setText, smallSizeCheck } from "./svg-edit";
import { kinPlans, ownBrandFirst, siteLogo, aiWorksOf } from "./ai-queries";
import { heldNow, HELD_LOOK_MS, HELD_WAIT_MS, type HeldRow } from "./held";
import { postPlan } from "./acts/plan";
import { postRuleWork } from "./acts/rules";
import { postable, repeatHeldWhy, type RepeatRow } from "./repeat-post";
import { potsFor } from "@/modules/projects/pot-queries";
import { guard } from "@/core/agent/guard";
import { logAiAction, undoOf } from "@/core/agent/ai-log";
import { buyWork } from "./buy-work";
import { actorForSeat } from "@/core/session";
import { logoSlot } from "@/core/engine/site-runtime";
import { proposeBrandName } from "@/modules/projects/jobs";
import { memoriesOf } from "@/modules/agent/queries";
import { ventureBriefForModel, projectInstructionsFor } from "@/modules/projects/venture-queries";
import { aiRowOf, type AiRow, isPicture, workHref, creditKindOf, AI_WORK_CALL, AI_WORK_TIMEOUT_MS, AI_WORK_STALE_MS, AI_WORK_BEAT_MS, AI_WORK_TRIES, AI_WORK_RETRY_MS } from "./ai-work";

const Back = (credits: number) => (credits > 0 ? "Your credits are back" : "Nothing was charged");
const back = (credits: number) => Back(credits).toLowerCase();
const NO_PAGE = (credits: number) => `The preview didn't come out; ${back(credits)}. Try again, or post this row to the market.`;
const NO_DRAWING = (credits: number) => `The drawing didn't come out; ${back(credits)}. Try again, or post this row to the market.`;
const KEY_GONE = "This piece was priced at no credits on your company's own model key, and that key was removed or can no longer be read, so nothing was made and nothing was charged. Ask Pantara AI again to see its price now.";
const FAILED = (credits: number, kept = false) => `Pantara AI tried this piece ${AI_WORK_TRIES} times and could not finish it, and nothing was made up in its place. ${Back(credits)}.${kept ? " What it wrote before it stopped is kept here." : ""} Try again, or post the row to the market.`;
/** A piece that broke off with a fault rather than a failed answer: said as before, without a count of tries. */
const STOPPED = (credits: number) => `Pantara AI could not finish this piece, and nothing was made up in its place. ${Back(credits)}; try again in a minute, or post the row to the market.`;
const LIVE_MS = 1500;
/** How long to wait before try number `attempt + 1`; none in tests, whose engines answer at once. */
const retryWait = (attempt: number) => (env().APP_ENV === "test" ? 0 : AI_WORK_RETRY_MS * attempt);
/** A site's passes after its first page (polish, photographs, the self-check) share this much of the piece's time from its start. */
const SITE_PASSES_MS = 12 * 60_000;
const KEY_OUT = `${OWN_KEY_FAILED} Nothing was made and nothing was charged. ${OWN_KEY_CHECK}`;
/** What a failed call says: the company's own key's failure when it was that, else `plain`. */
const why = (m: Metered<unknown>, r: WorkResult, plain: string) => (m.own && r.outcome === "error" && r.reason === "no-model" ? KEY_OUT : plain);
/** The town a venture brief says the business is in, for its photographs' local cues; null when it names none. */
export const placeOf = (brief: string | null | undefined): string | null =>
  /\b(?:based in|located in|in the heart of|in the city of|in the town of)\s+([A-Z][\p{L}'’-]+(?:,? [A-Z][\p{L}'’-]+){0,2})/u.exec(brief ?? "")?.[1]?.replace(/[.,]+$/, "") ?? null;

/** Claims the work, calls the engine, stores what came back. Safe to call twice: only one claim of a running row wins. */
export async function doAiWork(workId: string): Promise<StepResult> {
  if (await logoComing(workId)) return { done: false, cursor: LOGO_CURSOR, delayMs: LOGO_POLL_MS };
  const w = await db().updateTable("studio_ai_works").set({ claimed_at: new Date() }).where("id", "=", workId).where("state", "=", "running")
    .where((eb) => eb.or([eb("claimed_at", "is", null), eb("claimed_at", "<", new Date(Date.now() - AI_WORK_STALE_MS))])).returningAll().executeTakeFirst();
  if (!w) {
    const now = await db().selectFrom("studio_ai_works").select("state").where("id", "=", workId).executeTakeFirst();
    return now?.state === "running" ? { done: false, cursor: null, delayMs: AI_WORK_STALE_MS } : { done: true }; // another run holds it: look again once it would be stale
  }
  // the heartbeat: while this run lives its claim stays fresh; a server replaced mid-piece stops it, and the queue takes over (2026-11-28)
  const beat = setInterval(() => { void db().updateTable("studio_ai_works").set({ claimed_at: new Date() }).where("id", "=", w.id).where("state", "=", "running").execute().catch(() => undefined); }, AI_WORK_BEAT_MS);
  beat.unref?.();
  const startedAt = Date.now();
  let stage = "read"; // where a piece that did not finish stopped, for the log (Kirill, Telegram 2026-12-07)
  try {
    const p = await db().selectFrom("studio_plans as p").innerJoin("companies as c", "c.id", "p.company_id").leftJoin("projects as pr", "pr.id", "p.project_id")
      .select(["p.objective", "p.rows", "c.name as company", "pr.title as project", "p.project_id"]).where("p.id", "=", w.plan_id).executeTakeFirst();
    const row = p ? aiRowOf(p.rows, w.seq) : null;
    const from = w.from_id ? await db().selectFrom("studio_ai_works").select(["body", "svg", "meta", "html", "picture_id"]).where("id", "=", w.from_id).executeTakeFirst() : null;
    const keyFrom = w.credits > 0 ? "pantara" : !!w.credit_kind && (await creditPrice(db(), w.credit_kind)) > 0 ? "own" : undefined; // paid with credits, or quoted free on its own key
    if (w.kind === "photo" && p && row && (!w.ask || from?.picture_id)) return await makePicture(w, p, row, from?.picture_id ?? null, keyFrom);
    const eng = await engine();
    if (!p || !row || !eng.work || (w.ask && !from) || w.kind === "photo") return await fail(w, null, `This row or the version it started from is no longer there, so nothing was made. ${Back(w.credits)}.`);
    // the names to brand with are the company's and the project's own, never one the model invents when a real one exists (client feedback 2026-11-08)
    const code = w.kind === "text" && row.ai?.kind === "code"; // code is a text piece written as files (client 2026-11-30)
    const fileKind = w.kind === "text" && !code ? officeKindFor(row.title, row.ai?.kind ?? "") : null;
    // a made page goes back to the model with its photographs as short tokens and gets them back after (owner 2026-12-02)
    const seen = from?.html ? forModel(from.html) : null;
    const change = w.ask && from ? { ask: w.ask, size: (w.size ?? "small") as "small" | "big" | "remake", body: from.body ?? "", svg: from.svg, meta: from.meta, html: seen?.html ?? from.html } : undefined;
    const learned = await correctionsFor(w, row.ai?.kind ?? null); // what the business corrected before, applied from the start (call 2026-12-07)
    const req = { objective: p.objective, title: row.workTitle, what: row.ai?.what ?? null, scope: row.scope, criteria: row.criteria, visual: w.kind === "visual", picture: w.kind === "visual" && isPicture(row.workTitle), site: w.kind === "site" ? (row.ai?.kind === "website" ? "website" as const : true) : false,
      ...(w.model ? { model: w.model } : w.kind === "site" && env().ENGINE_MODEL_SITE ? { model: env().ENGINE_MODEL_SITE } : {}), company: p.company, project: p.project ?? null, venture: await ventureBriefForModel(p.project_id, w.company_id), instructions: await projectInstructionsFor(p.project_id, w.company_id), ...(w.kind === "site" ? { look: (await memoriesOf({ personId: w.person_id, companyId: w.company_id }).catch(() => ({ rows: [] }))).rows.map((r) => r.body) } : {}), change, ...(w.versions ? { versions: w.versions } : {}),
      ...(w.kind === "visual" && !isPicture(row.workTitle) ? {} : await madeFor(w)), ...(fileKind ? { office: fileKind } : {}), ...(code ? { code: true } : {}), ...(w.kind === "text" && row.ai?.kind === "social content" ? { posts: true } : {}), ...(learned.length ? { corrections: learned } : {}) };
    // the words so far sit in body while it runs, for the panel to show the piece being written (Studio as Claude, 2026-11-26)
    let wrote = 0; let saving: Promise<unknown> = Promise.resolve();
    const onText = (sofar: string) => { if (Date.now() - wrote < LIVE_MS) return; wrote = Date.now();
      saving = saving.then(() => db().updateTable("studio_ai_works").set({ body: sofar.slice(0, 200_000) }).where("id", "=", w.id).where("state", "=", "running").execute()).catch(() => undefined); };
    // a text piece reads pages in full while it researches, when an operator has links on (design/31 G6); never in the logged request
    // and checks its figures in code when an operator has code on (G7): nothing the code draws is kept, the figures go in the piece
    const pages = { n: 0 }; const box: CodeBox = { runs: 0 };
    const on = w.kind === "text" ? await studioTools().catch(() => ({ fetch: false, code: false })) : { fetch: false, code: false };
    const specs = [...(on.fetch ? [WEB_FETCH_SPEC] : []), ...(on.code ? [{ ...RUN_CODE_SPEC, description: "Run Python 3 to work out or check this piece's figures (sums, a forecast, a model, statistics). There is no internet and nothing it draws or writes is kept: put the results in the piece. Never do arithmetic that matters in your head." }] : [])];
    const tools = specs.length ? { specs, call: async (name: string, input: Record<string, unknown>) => name === RUN_CODE_SPEC.name ? (await runCode(input, { actor: { personId: w.person_id, companyId: w.company_id }, documents: async () => [], code: box, keep: false })).text : (await webFetch(input, pages)).text } : undefined;
    // the change's own files reach the model with it, never the logged request (call 2026-11-26, 19:06)
    const files = change ? await workFiles(w.id) : [];
    stage = "draft";
    // a try that fails is tried again on its own before the member sees an error (client checklist 2026-12-14, item 34.3); a refusal is an
    // answer, and a missing own key will not come back by waiting, so neither is tried again
    let m: Metered<unknown>, r: WorkResult;
    for (let attempt = 1; ; attempt++) {
      m = await metered({ companyId: w.company_id, personId: w.person_id }, AI_WORK_CALL, req, (signal) => eng.work!({ ...req, ...(files.length && change ? { change: { ...change, files } } : {}), signal, onText, ...(tools && { tools }) }), AI_WORK_TIMEOUT_MS, 1, keyFrom).finally(() => closeBox(box));
      await saving;
      r = m.result as WorkResult;
      if (r.outcome === "answered" || r.outcome === "refused" || attempt >= AI_WORK_TRIES || (m.own && r.reason === "no-model")) break;
      log.warn({ work: w.id, kind: w.kind, attempt, reason: String(r.reason).slice(0, 200) }, "ai work try failed; trying again");
      await new Promise((ok) => setTimeout(ok, retryWait(attempt)));
    }
    // a piece that comes back without a result says why in the logs: four website failures on 2026-11-28 left no line to read
    if (r.outcome !== "answered") log.warn({ work: w.id, kind: w.kind, outcome: r.outcome, reason: String(r.reason).slice(0, 200), ms: Date.now() - startedAt, model: req.model ?? null }, "ai work came back without a piece");
    if (r.outcome !== "answered") return await fail(w, m.callId, r.outcome === "refused" ? `${r.reason} ${Back(w.credits)}.` : why(m, r, FAILED(w.credits, w.kind === "text")));
    const kept = keepNames(change, r.meta, r.svg);
    let svg = sanitiseSvg(kept.svg); let callId = m.callId;
    if (w.kind === "visual" && !svg) {
      stage = "drawing";
      // a visual piece is not done without its drawing: asked once more for the drawing alone, from the parts it has (user report 2026-11-08)
      const again = await metered({ companyId: w.company_id, personId: w.person_id }, AI_WORK_CALL, { ...req, redraw: true }, (signal) => eng.work!({ ...req, redraw: { meta: kept.meta, body: r.body }, signal }), AI_WORK_TIMEOUT_MS, 1, keyFrom);
      const a = again.result as WorkResult; callId = again.callId;
      svg = a.outcome === "answered" ? sanitiseSvg(keepNames(change, kept.meta, a.svg).svg) : null;
      if (!svg) return await fail(w, callId, why(again, a, NO_DRAWING(w.credits)));
    }
    // a new logo whose mark will not read at 32 px is drawn once more; the first drawing stays if that fails (owner 2026-12-03)
    const small = w.kind === "visual" && !change && !req.picture && svg ? smallSizeCheck(svg) : null;
    if (small && !small.ok) {
      stage = "logo check";
      const again = await metered({ companyId: w.company_id, personId: w.person_id }, AI_WORK_CALL, { ...req, redraw: true }, (signal) => eng.work!({ ...req, redraw: { meta: kept.meta, body: `${r.body}\n\nThe last drawing failed the 32 px check: ${small.reasons.join("; ")}. Redraw it by the rules.` }, signal }), AI_WORK_TIMEOUT_MS, 1, keyFrom).catch(() => null);
      const a = again?.result as WorkResult | undefined;
      const next = a?.outcome === "answered" ? sanitiseSvg(keepNames(change, kept.meta, a.svg).svg) : null;
      log.info({ work: w.id, reasons: small.reasons, redrawn: !!next, passes: next ? smallSizeCheck(next).ok : null }, "logo small-size check");
      if (next && again) { svg = next; callId = again.callId; }
    }
    let html: string | null = null;
    if (w.kind === "site") {
      // a preview is not done without its page: asked once more for the page alone, from its brief (user decision 2026-11-08)
      const brand = WorkMeta.safeParse(req.brand);
      // owner 2026-12-03: a page for a business with physical things and under two photo slots is asked once more for them
      const withPhotos = async (page: string): Promise<string> => {
        const had = photoSlots(page), drawn = drawsThings(page);
        if ((had >= 2 && !drawn) || !showsThings(`${p.objective} ${row.title} ${row.ai?.what ?? ""}`)) return page;
        const add = await metered({ companyId: w.company_id, personId: w.person_id }, AI_WORK_CALL, { ...req, photos: true }, (signal) => eng.work!({ ...req, change: { ask: drawn ? DRAW_ASK : PHOTO_ASK, size: "big", body: r.body, svg: null, meta: r.meta ?? null, html: page }, signal }), left(), 1, keyFrom).catch((e) => { log.warn({ work: w.id, err: String(e) }, "site photo slots not added"); return null; });
        const a = add?.result as WorkResult | undefined;
        const next = a?.outcome === "answered" ? a.html ?? null : null;
        log.info({ work: w.id, had, drawn, now: next ? photoSlots(next) : 0, callId: add?.callId ?? null }, "site photo slots asked for");
        return next && (photoSlots(next) > had || (drawn && !drawsThings(next))) ? next : page;
      };
      // vision: the finished page is checked on screen after its photographs, in place of the blind pass (ADR-027)
      const eye = env().SITE_POLISH === "vision" && !change ? shots() : null;
      const logo = await siteLogo(w.plan_id, w.company_id).catch(() => null);
      const place = placeOf(req.venture);
      // one budget for the passes after the first page; each is skipped once it is spent, the page before it kept (Kirill, Telegram 2026-12-07)
      const left = () => Math.min(AI_WORK_TIMEOUT_MS, startedAt + SITE_PASSES_MS - Date.now());
      const pass = async (name: string, page: string, run: (page: string) => Promise<string>): Promise<string> => {
        stage = name;
        if (left() < 30_000) { log.warn({ work: w.id, stage: name, ms: Date.now() - startedAt }, "site pass skipped: the piece's time is spent"); return page; }
        try { return await run(page); } catch (e) { if ((e as Error).name === "AbortError") throw e; log.warn({ work: w.id, stage: name, err: String(e).slice(0, 300) }, "site pass failed; the page before it is kept"); return page; }
      };
      const looked = async (page: string): Promise<string> => {
        const m = await metered({ companyId: w.company_id, personId: w.person_id }, AI_WORK_CALL, { ...req, polish: "vision" }, (signal) => selfCheck(page, { port: eye!, logo, business: brand.success ? brand.data.name : p.company, signal }), left(), 1, keyFrom).catch((e) => { log.warn({ work: w.id, err: String(e) }, "site self-check failed"); return null; });
        const c = m?.result;
        log.info({ work: w.id, outcome: c?.outcome ?? "error", fixes: c?.outcome === "answered" ? c.fixes : [], applied: c?.outcome === "answered" ? c.applied : 0, ms: c?.outcome === "answered" ? c.ms : null, callId: m?.callId ?? null }, "site self-check");
        return c?.outcome === "answered" ? c.html : page;
      };
      const polished = async (page: string): Promise<string> => {
        if (env().SITE_POLISH === "off" || change || eye) return page; // a member's change is theirs: no second pass over it
        const add = await metered({ companyId: w.company_id, personId: w.person_id }, AI_WORK_CALL, { ...req, polish: true }, (signal) => eng.work!({ ...req, change: { ask: POLISH_ASK, size: "big", body: r.body, svg: null, meta: r.meta ?? null, html: page }, signal }), left(), 1, keyFrom).catch((e) => { log.warn({ work: w.id, err: String(e) }, "site polish pass failed"); return null; });
        const a = add?.result as WorkResult | undefined;
        const next = a?.outcome === "answered" ? a.html ?? null : null;
        const kept = !!next && next.length > page.length * 0.6 && !!sanitiseHtml(next);
        log.info({ work: w.id, kept, before: page.length, after: next?.length ?? 0, callId: add?.callId ?? null }, "site polish pass");
        return kept ? next! : page;
      };
      const finish = async (page: string | null) => {
        if (page) {
          page = await pass("photo slots", await pass("polish", page, polished), withPhotos);
          const filled = await pass("photos", page, async (x) => {
            const ph = await fillPhotos(x, { business: brand.success ? brand.data.name : p.company, subject: `${p.objective}. ${row.ai?.what ?? row.title}`, colours: brand.success ? brand.data.palette.map((c) => c.hex) : [], ...(logo ? { logo: logo.logo } : {}), ...(place ? { place } : {}) }, makeImage, undefined, undefined, photoFits);
            log.info({ work: w.id, made: ph.made, openverse: ph.stock.map((c) => c.sourceUrl), costUsd: ph.costUsd }, "site photographs");
            return ph.html;
          });
          page = seen ? seen.restore(filled) : filled;
        }
        stage = "store";
        const stored = withKit(sanitiseHtml(logoSlot(page && withGround(withPress(page, brand.success ? brand.data.name : p.company), layerFor(`${req.objective} ${req.venture ?? ""}`, req.company ?? req.objective)?.ground ?? groundFor(brand.success ? brand.data.name : p.company)))));
        return stored && eye ? await pass("self-check", stored, looked) : stored;
      };
      html = await finish(r.html ?? null);
      if (!html) {
        stage = "page redraw";
        const again = await metered({ companyId: w.company_id, personId: w.person_id }, AI_WORK_CALL, { ...req, redraw: true }, (signal) => eng.work!({ ...req, redraw: { meta: null, body: r.body }, signal }), AI_WORK_TIMEOUT_MS, 1, keyFrom);
        const a = again.result as WorkResult; callId = again.callId;
        html = a.outcome === "answered" ? await finish(a.html ?? null) : null;
        if (!html) return await fail(w, callId, why(again, a, NO_PAGE(w.credits)));
      }
    }
    // code is built and its tests run in a sandbox, and fixed until they pass, before anyone sees it (client 2026-11-30)
    let body = r.body, checked = "";
    if (code && (await studioTools().catch(() => ({ code: false }))).code) {
      stage = "code check";
      await db().updateTable("studio_ai_works").set({ body: "_Building the code and running its tests in a sandbox…_" }).where("id", "=", w.id).where("state", "=", "running").execute().catch(() => undefined);
      const v = await verified(body, async (failure, now) => {
        for (let attempt = 0; attempt < 2; attempt++) { // a refused call is tried once more before the fix counts as lost
          const again = await metered({ companyId: w.company_id, personId: w.person_id }, AI_WORK_CALL, { ...req, fix: true }, (signal) => eng.work!({ ...req, change: { ask: `It was built and its tests run in a clean sandbox, and they failed with this output:\n${failure}\nFix the code so it builds and every test passes there, changing only what the failure needs. Give the whole piece again in the same form, every file whole; the overview stays about the code, with no note of what was fixed.`, size: "big", body: now, svg: null, meta: null }, signal }), AI_WORK_TIMEOUT_MS, 1, keyFrom);
          const a = again.result as WorkResult;
          if (a.outcome === "answered" && a.body.trim()) return a.body;
        }
        return null;
      });
      body = v.body; checked = v.note;
    }
    stage = "save";
    const office = fileKind && r.office !== undefined && (await renderOffice(fileKind, r.office)).ok ? JSON.stringify({ kind: fileKind, spec: r.office }) : null; // a spec that does not render leaves the text only
    const sources = r.sources.length ? `\n\n**Sources**\n${r.sources.map((s) => `- ${s.label}: ${s.href}`).join("\n")}` : "";
    await tx(async (t) => {
      const done = await t.updateTable("studio_ai_works").set({ state: "done", title: r.title, body: `${body}${checked}${sources}`, svg, html, office, learned: learned.length ? learned : null, meta: kept.meta ? JSON.stringify(kept.meta) : null, engine_call_id: callId, finished_at: new Date(), error: null })
        .where("id", "=", w.id).where("state", "=", "running").returning("id").executeTakeFirst();
      if (done && w.kind === "visual" && kept.meta) await proposeBrandName(t, { planId: w.plan_id, companyId: w.company_id, workId: w.id, personId: w.person_id, name: kept.meta.name });
      if (done) { await tellDone(t, w, r.title); await noticeSafely(t, w.id, () => sayDone(t, w, r.title)); } // the turn never undoes the piece (review 2026-11-27)
    });
    return { done: true };
  } catch (e) {
    if (e instanceof Refused && e.code === "own-key-gone") return await fail(w, null, KEY_GONE);
    log.error({ work: workId, stage, ms: Date.now() - startedAt, err: String(e).slice(0, 300) }, "ai work failed");
    return await fail(w, null, STOPPED(w.credits));
  } finally { clearInterval(beat); }
}

const tellDone = (t: Tx, w: Landed, title: string) => noticeSafely(t, w.id, async () => {
  if (!(await tellProjectRun(t, w))) await notify(t, { personId: w.person_id, companyId: w.company_id, category: "system", kind: "studio.ai_work_done", title: `Pantara AI made "${title.slice(0, 80)}"`, body: "Open it to see it, download it, or change it.", href: workHref(w.plan_id, w.id) });
});

/** The conversation a piece is said in: the one holding its plan, else its project's last talked in (Kirill, Telegram 2026-12-07). */
async function saidIn(t: Tx, w: Landed): Promise<{ id: string } | undefined> {
  const th = await t.selectFrom("assistant_threads").select("id").where("company_id", "=", w.company_id).where("person_id", "=", w.person_id)
    .where(sql<boolean>`${w.plan_id}::uuid = any(plan_ids)`).orderBy("created_at", "desc").limit(1).executeTakeFirst();
  if (th) return th;
  return t.selectFrom("assistant_threads as a").innerJoin("studio_plans as p", (j) => j.onRef("p.project_id", "=", "a.project_id").on("p.id", "=", w.plan_id).onRef("p.company_id", "=", "a.company_id"))
    .select("a.id").where("a.company_id", "=", w.company_id).where("a.person_id", "=", w.person_id)
    .orderBy(sql`(select max(u.created_at) from assistant_turns u where u.thread_id = a.id) desc nulls last`).orderBy("a.created_at", "desc").limit(1).executeTakeFirst();
}

/** The finished piece said in the conversation that asked for it, so its history and the model know (audit 2026-11-26). */
async function sayDone(t: Tx, w: Landed, title: string) {
  const th = await saidIn(t, w);
  if (th) await t.insertInto("assistant_turns").values({ id: uuidv7(), thread_id: th.id, role: "assistant", body: `Pantara AI made "${title.slice(0, 120)}". It is ready above to open, download or change.`, parts: JSON.stringify([]), sources: JSON.stringify([]), engine_call_id: null, credits: 0 }).execute();
}

/** A piece that did not finish, said in the conversation that asked for it: what happened, and that the credits are back (design/38 #3). */
async function sayFailed(t: Tx, w: Landed, why: string) {
  const th = await saidIn(t, w);
  if (th) await t.insertInto("assistant_turns").values({ id: uuidv7(), thread_id: th.id, role: "assistant", body: `${why.slice(0, 400)} Open the piece to try again.`, parts: JSON.stringify([]), sources: JSON.stringify([]) }).execute();
}

const PICTURE_TYPES = ["image/png", "image/jpeg", "image/webp"];
/** 16:9 for a hero, banner or cover, 4:5 for a social post, else square. */
export const aspectOf = (title: string): Aspect => (/\b(hero|banner|cover|header)\b/i.test(title) ? "16:9" : /\b(social|instagram|insta|facebook|linkedin|posts?)\b/i.test(title) ? "4:5" : "1:1");
/** The image model's brief: the row, the company, and its brand's colours and name, so the picture never brands itself as someone else. */
export function pictureBrief(p: { objective: string; company: string; project: string | null }, row: AiRow, brand: WorkMeta | null): string {
  const asked = [row.title, row.ai?.what, row.scope, ...row.criteria].filter(Boolean).join(" ");
  return [`One picture for ${brand?.name ?? p.company}${p.project ? `, project "${p.project}"` : ""}: ${row.title}${row.ai?.what ? ` (${row.ai.what})` : ""}.`, `What the business wants: ${p.objective.slice(0, 800)}`,
    row.scope ? `Scope: ${row.scope.slice(0, 600)}` : "", row.criteria.length ? `It must: ${row.criteria.join("; ").slice(0, 600)}` : "",
    brand ? `Use the brand's colours (${brand.palette.map((c) => c.hex).join(", ") || "its own"}); the brand is "${brand.name}"${brand.tagline ? `, tagline "${brand.tagline}"` : ""}. Never show any other brand name.` : `Never invent a brand name; the business is ${p.company}.`,
    /\b(text|words?|headline|caption|tagline|slogan|says?|reading|title)\b/i.test(asked) ? "Set any words exactly as asked, spelled correctly." : "No text, letters or logos in the picture.",
    "Photographic, well lit, ready to publish."].filter(Boolean).join("\n");
}

/** A picture row: one image-model call outside any transaction, the bytes kept as the company's file, a change made from the version before. */
async function makePicture(w: Landed & { seq: number; root_id: string | null; credits: number; size: string | null; credit_kind: string | null; company_id: string }, p: { objective: string; company: string; project: string | null }, row: AiRow, fromPicture: string | null, keyFrom: "own" | "pantara" | undefined): Promise<StepResult> {
  const prev = fromPicture ? await db().selectFrom("files").select(["storage_key", "sealed", "mime"]).where("id", "=", fromPicture).where("owner_company_id", "=", w.company_id).executeTakeFirst() : null;
  if (w.ask && !prev) return fail(w, null, `The picture this change starts from is no longer there, so nothing was made. ${Back(w.credits)}.`);
  const brand = WorkMeta.safeParse((await madeFor(w)).brand);
  const prompt = prev ? `Edit this picture: ${w.ask}\nKeep everything else as it is.` : pictureBrief(p, row, brand.success ? brand.data : null);
  const refs = prev ? [{ mediaType: prev.mime, data: (await readStored(prev)).toString("base64") }] : undefined;
  type Out = { outcome: "answered"; bytes: Buffer; costUsd: number | null; usage: { inputTokens: number; outputTokens: number; model: string } } | { outcome: "refused" | "error"; reason: string };
  const m = await metered<Out>({ companyId: w.company_id, personId: w.person_id }, AI_WORK_CALL, { picture: prompt, refs: refs?.length ?? 0 }, async (signal) => {
    try {
      const r = await makeImage({ prompt, aspect: aspectOf(row.title), refs, signal });
      return r.outcome === "made" ? { outcome: "answered", bytes: r.images[0]!.bytes, costUsd: r.costUsd, usage: { inputTokens: 0, outputTokens: 0, model: r.model } } : { outcome: r.reason === "refused" ? "refused" : "error", reason: r.reason };
    } catch (e) { if (e instanceof Refused) return { outcome: "refused", reason: e.why }; throw e; }
  }, AI_WORK_TIMEOUT_MS, 1, keyFrom);
  const r = m.result;
  if (r.outcome !== "answered") return fail(w, m.callId, r.outcome === "refused" ? `Pantara AI cannot make this picture: ${r.reason === "refused" ? "the image model turned the brief down" : r.reason.replace(/\.$/, "")}; ${back(w.credits)}.` : m.own && r.reason === "no-model" ? KEY_OUT : FAILED(w.credits));
  log.info({ work: w.id, costUsd: r.costUsd, model: r.usage.model }, "ai picture made");
  const bytes = await prepareFile(r.bytes, PICTURE_TYPES).catch((e: unknown) => (e instanceof Refused ? e : Promise.reject(e)));
  if (bytes instanceof Refused) return fail(w, m.callId, `Pantara AI cannot keep this picture: ${bytes.why} ${Back(w.credits)}.`);
  await tx(async (t) => {
    const lock = await t.selectFrom("studio_ai_works").select("id").where("id", "=", w.id).where("state", "=", "running").forUpdate().executeTakeFirst();
    if (!lock) return;
    const f = await takeFile(t, bytes, { kind: "ai_picture", ownerCompanyId: w.company_id, ownerPersonId: w.person_id, allow: PICTURE_TYPES });
    await t.updateTable("studio_ai_works").set({ state: "done", title: row.title, picture_id: f.id, body: `A picture made for ${row.title}${w.ask ? `, changed: ${w.ask.slice(0, 160)}` : ""}.`, engine_call_id: m.callId, finished_at: new Date(), error: null }).where("id", "=", w.id).execute();
    await tellDone(t, w, row.title);
  });
  return { done: true };
}

export const LOGO_WAIT_MS = 3 * 60_000;
const LOGO_POLL_MS = 10_000;
const LOGO_CURSOR = "logo";
/** A new website waits, up to LOGO_WAIT_MS from its start, while a logo for the same brand is still being drawn, so it carries it (owner 2026-12-03). */
async function logoComing(workId: string): Promise<boolean> {
  const w = await db().selectFrom("studio_ai_works").select(["kind", "state", "ask", "plan_id", "company_id", "created_at"]).where("id", "=", workId).executeTakeFirst();
  if (!w || w.kind !== "site" || w.state !== "running" || w.ask || Date.now() - new Date(w.created_at).getTime() > LOGO_WAIT_MS) return false;
  const drawing = await db().selectFrom("studio_ai_works").select("title").where("company_id", "=", w.company_id).where("plan_id", "in", await kinPlans(w.plan_id, w.company_id))
    .where("kind", "=", "visual").where("state", "=", "running").where("id", "<>", workId).execute();
  return drawing.some((d) => !isPicture(d.title ?? ""));
}

/** What the company already had Pantara AI make, for a new piece to match: its newest brand and up to four other finished pieces (Studio as Claude, 2026-11-26). */
export async function madeFor(w: { id: string; company_id: string; plan_id: string; root_id: string | null }): Promise<{ brand?: unknown; made?: { title: string; excerpt: string }[] }> {
  const kin = await kinPlans(w.plan_id, w.company_id);
  const rows = await db().selectFrom("studio_ai_works").select(["id", "root_id", "title", "body", "meta", "svg", "plan_id"]).where("company_id", "=", w.company_id).where("state", "=", "done")
    .where("plan_id", "in", kin).where("created_at", ">", sql<Date>`now() - interval '90 days'`).orderBy(sql`plan_id = ${w.plan_id}`, "desc").orderBy("created_at", "desc").limit(40).execute();
  const own = new Set([w.id, w.root_id].filter(Boolean));
  const others = rows.filter((r) => !own.has(r.id) && !own.has(r.root_id ?? ""));
  const brand = (await ownBrandFirst(w.plan_id, w.company_id, others.filter((r) => r.svg && WorkMeta.safeParse(r.meta).success)))[0]?.meta;
  const seen = new Set<string>();
  const made = others.filter((r) => { const k = r.root_id ?? r.id; if (r.svg || !r.body || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 4).map((r) => ({ title: r.title, excerpt: r.body!.replace(/```[\s\S]*?```/g, "").trim().slice(0, 600) }));
  return { ...(brand ? { brand } : {}), ...(made.length ? { made } : {}) };
}
/** A change keeps the name and tagline the version it starts from carries (a free rename among them) unless its words ask for new ones:
 *  the model wrote the first version's name back over a rename (QA 2026-11-08). */
export function keepNames(change: { ask: string; size: string; meta: unknown } | undefined, meta: unknown, svg: string | null): { meta: WorkMeta | null; svg: string | null } {
  const parsed = WorkMeta.safeParse(meta); let m = parsed.success ? parsed.data : null;
  const was = change && change.size !== "remake" ? WorkMeta.safeParse(change.meta) : null;
  if (!was?.success || !m) return { meta: m, svg };
  const asks = (v: string | null | undefined) => !!v && change!.ask.toLowerCase().includes(v.toLowerCase());
  let out = svg;
  if (m.name !== was.data.name && !asks(m.name) && !/\b(re)?name\b/i.test(change!.ask)) { m = { ...m, name: was.data.name, working: was.data.working }; if (out) out = setText(out, "name", was.data.name); }
  if ((m.tagline ?? "") !== (was.data.tagline ?? "") && !asks(m.tagline) && !/\btag ?line\b/i.test(change!.ask)) { m = { ...m, tagline: was.data.tagline ?? null }; if (out && was.data.tagline) out = setText(out, "tagline", was.data.tagline); }
  return { meta: m, svg: out };
}

type Landed = { id: string; plan_id: string; person_id: string; company_id: string; ask: string | null };

/** In the piece's tx (the run lock needs it) but a savepoint: a failed notice never undoes the piece (review 2026-11-23). */
async function noticeSafely(t: Tx, workId: string, tell: () => Promise<unknown>) {
  await sql`savepoint run_notice`.execute(t);
  try {
    await tell();
    await sql`release savepoint run_notice`.execute(t);
  } catch (e) {
    await sql`rollback to savepoint run_notice`.execute(t);
    log.error({ work: workId, err: String(e).slice(0, 300) }, "ai work notice failed");
  }
}

/** One notice per project run, when its last piece lands; a run shares startQuote's now() (client call 2026-11-21, 38:02). */
export async function tellProjectRun(t: Tx, w: Landed): Promise<boolean> {
  if (w.ask) return false; // a change to one piece keeps its own notice
  const p = await t.selectFrom("studio_plans as p").innerJoin("projects as pr", "pr.id", "p.project_id").select(["pr.code", "pr.title"]).where("p.id", "=", w.plan_id).executeTakeFirst();
  if (!p) return false;
  await sql`select pg_advisory_xact_lock(hashtext(${w.plan_id}))`.execute(t); // two pieces landing together: the later one sees the first and tells
  const run = await t.selectFrom("studio_ai_works").select("state").where("plan_id", "=", w.plan_id).where("ask", "is", null).where("state", "<>", "quoted")
    .where("created_at", "=", (eb) => eb.selectFrom("studio_ai_works").select("created_at").where("id", "=", w.id)).execute();
  if (run.some((r) => r.state !== "done" && r.state !== "failed")) return true;
  const n = run.filter((r) => r.state === "done").length, lost = run.length - n;
  const name = p.title.replace(/\s+/g, " ").trim(), title = name.length > 80 ? `${name.slice(0, 79).trimEnd()}…` : name, bricks = (k: number) => (k === 1 ? "A brick" : `${k} bricks`);
  await notify(t, { personId: w.person_id, companyId: w.company_id, category: "projects", kind: "studio.ai_run_done", names: [p.title],
    ...(n ? { title: `${bricks(n)} of project ${title} ${n === 1 ? "was" : "were"} completed by Pantara AI`, body: "View what it made on the project's map." }
      : { title: `${bricks(lost)} of project ${title} could not be made by Pantara AI`, body: "Nothing was made up in their place; any credits are back. Try again, or post them to the market." }),
    href: `/projects/${p.code}?tab=map` });
  return true;
}

/** Failed once: the row says why, and its credits go back in the same write, under the credit lock; a second failure finds it failed already. */
async function fail(w: Landed & { kind?: string; credits: number; size: string | null; credit_kind: string | null }, callId: string | null, why: string): Promise<StepResult> {
  await tx(async (t) => {
    const flipped = await t.updateTable("studio_ai_works").set({ state: "failed", ...(w.kind === "text" ? {} : { body: null }), error: why.slice(0, 500), finished_at: new Date(), engine_call_id: callId }) /* a text piece keeps what it wrote before it stopped (item 34.5) */.where("id", "=", w.id).where("state", "=", "running").returning("id").executeTakeFirst();
    // the run's last piece may be this one; outside a run (or a change) the person is told on their own, and the conversation says it,
    // so the card's "Started" is never the last word (design/38 #3)
    if (flipped) await noticeSafely(t, w.id, async () => {
      if (await tellProjectRun(t, w)) return;
      await notify(t, { personId: w.person_id, companyId: w.company_id, category: "system", kind: "studio.ai_work_failed", title: "Pantara AI could not finish a piece", body: why.slice(0, 240), href: workHref(w.plan_id, w.id) });
    });
    if (flipped) await noticeSafely(t, w.id, () => sayFailed(t, w, why));
    if (!flipped || w.credits <= 0) return;
    await sql`select pg_advisory_xact_lock(hashtext(${w.company_id}))`.execute(t);
    const sum = await sql<{ bal: number }>`select coalesce(sum(delta), 0)::int as bal from credit_ledger where company_id = ${w.company_id}`.execute(t);
    await t.insertInto("credit_ledger").values({ id: uuidv7(), company_id: w.company_id, delta: w.credits, balance_after: (sum.rows[0]?.bal ?? 0) + w.credits, reason: `refund:${w.credit_kind ?? creditKindOf(w.size)}`, engine_call_id: callId }).execute();
  });
  return { done: true };
}

registerJob("studio.aiWork", async (payload) => doAiWork(String(payload.workId)));

// started as soon as the act commits, without holding the request: the queued copy above is only the backstop (client call 2026-11-07)
afterEvent("studio.ai_work_started", "studio.aiWorkNow", async (e) => {
  const id = String((e.data as { workId?: unknown } | null)?.workId ?? "");
  if (id) startNow(id);
});
/** A site waiting on its logo looks again in this process, so it starts soon after the logo lands; the queued copy stays the backstop. */
function startNow(id: string): void {
  void doAiWork(id).then((r) => { if (!r.done && r.cursor === LOGO_CURSOR) setTimeout(() => startNow(id), r.delayMs).unref?.(); })
    .catch((err) => log.error({ work: id, err: String(err) }, "ai work run failed to start"));
}

type HeldTo = { seq: number; companyId?: string; societyId?: string };
/** studio.postHeld — market rows held for a Pantara AI piece (studio.postAfterAi), posted as their member once nothing before them is still
 *  being made; it looks again every HELD_LOOK_MS. A row whose pieces stopped (failed, or never started), or that waited HELD_WAIT_MS, is let go
 *  with a notice, so a held row never waits silently. The cursor keeps the rows still waiting, so nobody is told twice. */
export async function postHeld(payload: Record<string, unknown>, cursor: unknown, now = new Date()): Promise<StepResult> {
  const planId = String(payload.planId ?? ""), companyId = String(payload.companyId ?? ""), personId = String(payload.personId ?? "");
  const seqs = (Array.isArray(cursor) ? cursor : Array.isArray(payload.seqs) ? payload.seqs : []).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 60);
  const plan = await db().selectFrom("studio_plans as s").leftJoin("projects as pr", "pr.id", "s.project_id").select(["s.rows", "s.state", "pr.code"]).where("s.id", "=", planId).where("s.company_id", "=", companyId).executeTakeFirst();
  if (!plan || plan.state === "posted" || !seqs.length) return { done: true };
  const works = await aiWorksOf(planId, companyId);
  const rows = plan.rows as HeldRow[];
  const h = heldNow(rows, (s) => works.get(s)?.state, seqs);
  const named = (ss: number[]) => ss.map((s) => `"${rows.find((r) => r.seq === s)?.title ?? `Job ${s}`}"`).join(", ");
  const href = plan.code ? `/projects/${plan.code}?tab=map` : `/studio/${planId}`;
  const tell = (title: string, body: string) => tx((t) => notify(t, { personId, companyId, category: "projects", kind: "studio.held_not_posted", title, body: body.slice(0, 240), href }));
  if (h.ready.length) {
    const actor = await actorForSeat(personId, companyId);
    if (!actor) return { done: true }; // they left the company or were suspended: nothing is posted in their name
    const hold = payload.hold === "on_post" || payload.hold === "on_accept" || payload.hold === "none" ? payload.hold : undefined;
    const to = (Array.isArray(payload.to) ? payload.to as HeldTo[] : []).filter((t) => h.ready.includes(Number(t.seq)));
    const o = await postPlan({ planId, seqs: h.ready, ...(hold && { hold }), ...(to.length && { __to: to }), confirmed: payload.confirmed === true }, { actor }); // ticked when they were held (studio.postAfterAi)
    if (!o.ok && o.code !== "none") await tell(`${h.ready.length === 1 ? "A job" : `${h.ready.length} jobs`} waiting on Pantara AI ${h.ready.length === 1 ? "was" : "were"} not posted`, `${named(h.ready)}: ${o.says} Post ${h.ready.length === 1 ? "it" : "them"} from the project.`);
  }
  const over = now.getTime() - Date.parse(String(payload.since ?? now.toISOString())) > HELD_WAIT_MS;
  const stopped = over ? [...h.stalled, ...h.waiting] : h.stalled;
  if (stopped.length) await tell(`${stopped.length === 1 ? "A job" : `${stopped.length} jobs`} waiting on Pantara AI ${stopped.length === 1 ? "was" : "were"} not posted`, `${named(stopped)} ${stopped.length === 1 ? "waits" : "wait"} on a Pantara AI piece that ${over ? "is not done yet" : "stopped or was never started"}. Start it again, or post ${stopped.length === 1 ? "the job" : "them"} from the project.`);
  const left = over ? [] : h.waiting;
  return left.length ? { done: false, cursor: left, delayMs: HELD_LOOK_MS } : { done: true };
}
registerJob("studio.postHeld", (payload, { cursor }) => postHeld(payload, cursor));

/** studio.ruleStart — a Rule set to start the work saw its line crossed (projects/events.ts checkRules): the work is posted in the name of
 *  the member who set the Rule, only within every limit (studio.postRuleWork with __auto). Held back by any limit, it waits for the owner on
 *  the to-do list with the reason, and they are told once. Someone who has left the company posts nothing. */
export async function ruleStart(payload: Record<string, unknown>, jobId?: string): Promise<StepResult> {
  const ruleId = String(payload.ruleId ?? "");
  // the crossing is told once, after the limits decide, with what the check found then; keyed on the crossing (QA 15 Dec Q15-11)
  const found = typeof payload.found === "string" ? payload.found : null, week = found ? ` · this week: ${found}` : "";
  const ruleOf = (q: Pick<Tx, "selectFrom">) => q.selectFrom("project_rules as r").innerJoin("projects as p", "p.id", "r.project_id").select(["r.id", "r.company_id", "r.project_id", "r.created_by", "r.work_title", "r.state", "r.active", "r.action", "r.crossed_at", "p.code", "p.title"]).where("r.id", "=", ruleId).executeTakeFirst();
  type R = NonNullable<Awaited<ReturnType<typeof ruleOf>>>;
  const crossingOf = (r: R) => (typeof payload.crossedAt === "number" ? payload.crossedAt : r.crossed_at ? new Date(r.crossed_at).getTime() : 0);
  const crossed = (r: R) => `Rule crossed: ${typeof payload.rule === "string" ? payload.rule : r.work_title ?? "your Rule"}`.slice(0, 140);
  const ofCrossing = (name: string, ms: number) => db().selectFrom("events").select([sql<string>`data->>'code'`.as("code"), sql<string>`data->>'auto'`.as("auto")]).where("name", "=", name).where(sql<string>`data->>'ruleId'`, "=", ruleId).where(sql<string>`data->>'crossedAt'`, "=", String(ms)).executeTakeFirst();
  // one notice per crossing and outcome: a rule.told event beside it, written in the same transaction, is what a retry checks
  const tell = (r: R, n: { kind: string; title: string; body: string; href: string }, waiting?: string) => tx(async (t) => {
    const ms = crossingOf(r);
    if (waiting) await t.updateTable("project_rules").set({ waiting: true, held_why: waiting.slice(0, 300), updated_at: new Date() }).where("id", "=", ruleId).execute();
    if (await t.selectFrom("events").select("id").where("name", "=", "rule.told").where(sql<string>`data->>'ruleId'`, "=", ruleId).where(sql<string>`data->>'crossedAt'`, "=", String(ms)).where(sql<string>`data->>'kind'`, "=", n.kind).executeTakeFirst()) return;
    await emitEvent(t, null, { name: "rule.told", subjectType: "project", subjectId: r.project_id, data: { ruleId, crossedAt: ms, kind: n.kind } });
    await notifyCompany(t, r.company_id, { category: "projects", kind: n.kind, title: n.title, body: n.body.slice(0, 240), href: n.href }, { roles: ["owner"] });
  });
  const started = (r: R, code: string) => tell(r, { kind: "rule.crossed", title: crossed(r), body: `${r.title}${week}. Pantara started "${r.work_title ?? "the work"}" within your limits, as ${code}.`, href: `/jobs/${code}` });
  const nothing = (r: R, why: string) => tell(r, { kind: "rule.crossed", title: crossed(r), body: `${r.title}${week}. Nothing was started: ${why}`, href: `/projects/${r.code}#rules` });
  const held = (r: R, why: string, body: string) => tell(r, { kind: "rule.held", title: `Pantara asks first: ${r.work_title ?? "the work"}`.slice(0, 140), body, href: `/projects/${r.code}#rules` }, why);
  /** after a post that committed: tell it, unless it was posted by hand for this crossing (the member knows) */
  const worked = async (r: R) => { const w = await ofCrossing("rule.worked", crossingOf(r)); if (w?.auto === "true") await started(r, w.code); return !!w; };
  try {
    const r = await ruleOf(db());
    if (!r) return { done: true };
    const actor = await actorForSeat(r.created_by, r.company_id);
    const o = actor ? await postRuleWork({ ruleId, __auto: true }, { actor }) : { ok: false as const, says: "The member who set this Rule has left the company, so nothing is posted in their name.", code: "left" };
    if (o.ok) await started(r, (o.shows as { code: string }).code); // told apart from the post, so a notice that fails never undoes it
    else if (o.code === "worked") await worked(r);
    else if (o.code === "kept" || o.code === "not-start") await nothing(r, o.says);
    else await held(r, o.says, `${r.title}${week} · ${o.says} It is on your to-do list.`);
    return { done: true };
  } catch (e) {
    // the last try failing still tells the owner once, in the words that fit what really happened
    const q = jobId ? await db().selectFrom("jobs_queue").select(["attempts", "max_attempts"]).where("id", "=", jobId).executeTakeFirst()
      .catch((err: unknown) => { log.error({ job: jobId, ruleId, err: String(err) }, "studio.ruleStart could not read its attempts"); return null; }) : null;
    if (q && q.attempts + 1 >= q.max_attempts) {
      try {
        const r = await ruleOf(db());
        if (r && !(await worked(r))) {
          if (r.state !== "crossed" || !r.active || r.action !== "start") await nothing(r, "The Rule changed or its line is kept again.");
          else await held(r, "Pantara could not start it. Post it yourself, or put it off.", `${r.title}${week}. Pantara could not start "${r.work_title ?? "the work"}"; it is on your to-do list.`);
        }
      } catch (h) { log.error({ job: jobId, ruleId, err: String(e) }, "studio.ruleStart failed, and the owner could not be told"); throw h; }
    }
    throw e;
  }
}
registerJob("studio.ruleStart", (payload, { jobId }) => ruleStart(payload, jobId));

/** studio.repeatPost — a repeating plan's new period, posted on its own because the owner switched that on (Checklist Part 5 item 58.2):
 *  as that owner, only within the limits (each job under the pot's per-item limit, all of them inside what is left), through the one guard
 *  every AI action passes, and logged with the switch that allowed it and its undo. Held back, the jobs wait on the to-do list with the
 *  reason and the owners are told once. An owner who left, or a switch turned off since, posts nothing. Retried by the queue. */
export async function repeatPost(payload: Record<string, unknown>): Promise<StepResult> {
  const planId = String(payload.planId ?? "");
  const seqs = (Array.isArray(payload.seqs) ? payload.seqs : []).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 60);
  const plan = await db().selectFrom("studio_plans as s").innerJoin("projects as pr", "pr.id", "s.project_id")
    .select(["s.id", "s.company_id", "s.project_id", "s.rows", "s.auto_post", "s.auto_post_by", "s.title", "s.objective", "pr.code", "pr.title as project_title"]).where("s.id", "=", planId).executeTakeFirst();
  if (!plan || !plan.auto_post || !plan.auto_post_by || !plan.project_id || !seqs.length) return { done: true };
  const rows = postable(plan.rows as RepeatRow[], seqs);
  if (!rows.length) return { done: true };
  const name = plan.title ?? plan.objective.slice(0, 80);
  const href = `/projects/${plan.code}/plans/${plan.id}#run`;
  const hold = (why: string) => tx(async (t) => {
    await t.updateTable("studio_plans").set({ auto_held_why: why.slice(0, 300) }).where("id", "=", plan.id).execute();
    await notifyCompany(t, plan.company_id, { category: "projects", kind: "repeat.held", title: `Pantara asks first: ${rows.length === 1 ? "a job" : `${rows.length} jobs`} of ${name}`.slice(0, 140), body: `${plan.project_title} · ${why} ${rows.length === 1 ? "It is" : "They are"} on your to-do list.`.slice(0, 240), href }, { roles: ["owner"] });
  });
  const actor = await actorForSeat(plan.auto_post_by, plan.company_id);
  if (!actor || actor.role !== "owner") { await hold("The owner who switched it on is no longer an owner here, so nothing is posted in their name."); return { done: true }; }
  const { pots } = await potsFor(db(), plan.project_id, plan.company_id);
  const pot = pots.find((p) => p.planId === plan.id && !p.suggested) ?? pots.find((p) => p.planId === null && !p.suggested) ?? null;
  const why = repeatHeldWhy(rows, pot && { name: pot.name, currency: pot.currency, askAbove: pot.askAbove, left: pot.figures.left });
  const v = guard("studio.postPlan", { by: "ai", listed: true, within: why === null, sure: "high" });
  if (why || !v.ok) { await hold(why ?? (v.ok ? "" : v.says)); return { done: true }; }
  const o = await postPlan({ planId: plan.id, seqs: rows.map((r) => r.seq), confirmed: true /* the owner ticked when switching it on (Checklist 54) */ }, { actor });
  if (!o.ok) { if (o.code !== "none") await hold(o.says); return { done: true }; }
  const jobs = ((o.shows as { jobs?: { code: string }[] } | undefined)?.jobs ?? []).map((j) => j.code);
  await tx(async (t) => {
    await t.updateTable("studio_plans").set({ auto_held_why: null }).where("id", "=", plan.id).execute();
    await logAiAction(t, { companyId: plan.company_id, projectId: plan.project_id, act: "studio.postPlan", says: `Posted this period's ${jobs.length === 1 ? "job" : `${jobs.length} jobs`} of ${name}${jobs.length ? ` (${jobs.join(", ")})` : ""}, within your limits.`, href,
      allowed: { by: "rule", rule: `${name} repeats and posts its new jobs on its own, within your limits` }, undo: undoOf("studio.postPlan", {}, o.shows) });
    await notifyCompany(t, plan.company_id, { category: "projects", kind: "repeat.posted", title: `Pantara posted ${jobs.length === 1 ? "a job" : `${jobs.length} jobs`} of ${name}`.slice(0, 140), body: `${plan.project_title} · this period's repeat, within your limits. Undo it from Pantara AI's log on the project.`.slice(0, 240), href: `/projects/${plan.code}#ai-log` }, { roles: ["owner"] });
  });
  return { done: true };
}
registerJob("studio.repeatPost", (payload) => repeatPost(payload));
/** studio.buyWork — Pantara AI approves a shortlisted asker and releases checked work, each within the owner's limits (Checklist 59.3, 59.5). */
registerJob("studio.buyWork", async () => { const r = await buyWork(); if (r.approved.length || r.asked.length || r.released.length) log.info(r, "pantara ai bought work"); });
