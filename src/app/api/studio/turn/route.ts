// POST /api/studio/turn — one turn of the Studio's conversation, streamed as Server-Sent Events (design/29 §The agent loop): `thread`
// once, `text` deltas as the words come, `part` for each tool read, card or draft, then `done`, or `refused`. The member's words are
// kept by agent.say first; the model runs metered and outside any transaction; core keeps the answer, and what was shown before a stop.
import "@/registry/jobs"; // listeners and job handlers must exist in the bundle that runs the acts a draft calls
import { recordTurn } from "@/core/activity";
import { viewer } from "@/core/session";
import { env } from "@/core/env";
import { sameOrigin } from "@/core/same-origin";
import { isRefused } from "@/core/errors";
import { metered, engine } from "@/core/ports/engine";
import { keepAnswer, type Part } from "@/core/agent/turns";
import { log } from "@/core/log";
import { say } from "@/modules/agent/acts/say";
import { runTurn, contextFor, type TurnResult } from "@/modules/agent/loop";
import { conversation, projectScope, jobScope } from "@/modules/agent/queries";
import { quote } from "@/modules/assistant/queries";
import { GOALS } from "@/modules/agent/schema";
import { readDocuments, attachedLine } from "@/core/documents";
import { keepThreadFiles } from "@/core/agent/thread-files";
import { startRun, endRun, recordEvent } from "@/core/agent/running";
import { pickModel, MODEL_COOKIE } from "@/core/engine/models";
import { EFFORT_COOKIE } from "@/core/engine/model-pick";
import { effortToSend } from "@/core/engine/efforts";

export const dynamic = "force-dynamic";
/** One turn, model and tools together: only a call that hangs reaches it, so research runs to its end (Checklist 34: "no 3-minute cut-off",
 *  where 240 s stopped long research). The turn already outlives the tab (core/agent/running); a stop past it is said and refunded. */
export const TURN_LIMIT_MS = 20 * 60_000;
/** What a turn stopped by the clock says: what was kept, never lost (Checklist 34.5). */
const timedOut = (charged: boolean, shown: boolean) => `This answer ran past ${TURN_LIMIT_MS / 60_000} minutes, so I stopped.${shown ? " What is above was kept." : ""}${charged ? " No credit was taken." : ""} Ask again to carry on from here.`;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, says: "This request did not come from Pantara." }, 403);
  const actor = await viewer();
  if (!actor) return json({ ok: false, says: "Sign in to use the Studio." }, 401);
  const b = (await req.json().catch(() => null)) as { threadId?: string | null; message?: string; as?: string; op?: string; template?: string; goal?: string; files?: unknown; redo?: boolean | string; /** the page the Dock asks from, and its name (design/34 cycle 3) */ screen?: string; screenName?: string } | null;
  if (!b) return json({ ok: false, says: "That request is not right." }, 400);
  // the page was drawn for one company: a turn sent after switching to another is not this conversation's (27 P-1)
  if (b.as && b.as !== actor.companyId) return json({ ok: false, says: "You switched company since this page was drawn. Reload it to talk as the company you act for now.", code: "company-changed" }, 409);
  const had = b.threadId ? await conversation(b.threadId, actor) : null;
  if ((had?.project_id && !(await projectScope(had.project_id, actor))) || (had?.job_id && !(await jobScope(had.job_id, actor)))) return json({ ok: false, says: "This conversation is about a project or job you can no longer reach, so it cannot continue. Start a new conversation." }, 403);
  // files ride on this one message to the model and are never kept (core/documents); refused here, before anything is written or charged
  const files = readDocuments(b.files);
  if (!files.ok) return json({ ok: false, says: files.says }, 200);
  const docs = files.docs;
  if (docs.length && b.template) return json({ ok: false, says: "A trade picked from the list is cut as written; send the files with a message of your own." }, 200);
  const said = await say({ threadId: b.threadId ?? null, message: docs.length ? `${String(b.message ?? "").trim().slice(0, 15800)}${attachedLine(docs)}` : b.message, goal: GOALS.find((g) => g === b.goal) ?? null, ...(typeof b.screen === "string" && /^\/[\w\-/[\].?=&%]{0,199}$/.test(b.screen) ? { screen: b.screen } : {}), redo: typeof b.redo === "string" && /^[0-9a-f-]{36}$/i.test(b.redo) ? b.redo : b.redo === true }, { actor, opId: b.op ?? null });
  if (!said.ok) return json(said, 200);
  const { threadId, history, earlier } = said.shows as { threadId: string; history: { role: "member" | "assistant"; body: string }[]; earlier: { text: string; turns: number } };
  await keepThreadFiles(threadId, { personId: actor.personId, companyId: actor.companyId! }, docs); // they stay with the conversation (design/31 G4)
  const convo = await conversation(threadId, actor);
  const planIds = (convo?.plan_ids ?? []) as string[];
  const project = await projectScope(convo?.project_id ?? null, actor);
  const job = await jobScope(convo?.job_id ?? null, actor);
  const message = String(b.message ?? "").trim();
  // asked from a page through the Dock: the page it is on now, else the one it started on; never inside a project's or a job's conversation
  const path = typeof b.screen === "string" && /^\/[\w\-/]{0,199}$/.test(b.screen) ? b.screen : convo?.screen && convo.screen !== "/studio" ? convo.screen : null;
  const page = path && !project && !job && !path.startsWith("/studio") ? { path, name: (typeof b.screenName === "string" ? b.screenName : "").replace(/[\r\n]/g, " ").trim().slice(0, 80) || "this page" } : null;
  const raw = new RegExp(`(?:^|;\\s*)${MODEL_COOKIE}=([^;]*)`).exec(req.headers.get("cookie") ?? "")?.[1] ?? "";
  const pick = pickModel((() => { try { return decodeURIComponent(raw); } catch { return ""; } })()); // a malformed cookie is no pick, not a 500 (review 2026-11-17)
  const best = actor.settings.bestQuality !== false;
  const effort = await effortToSend(new RegExp(`(?:^|;\\s*)${EFFORT_COOKIE}=([^;]*)`).exec(req.headers.get("cookie") ?? "")?.[1], pick?.id);
  const enc = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(c) {
      let open = true;
      let stopped: AbortSignal | null = null;
      const send = (event: string, data: unknown) => {
        if (stopped) recordEvent(threadId, stopped, { event, data }); // a tab that comes back follows from here (turn/resume, design/31 G8)
        if (!open) return; try { c.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)); } catch { open = false; }
      };
      // what reached the screen, kept even when the turn is stopped before it finishes: a card drawn is a card the member saw
      const shown: Part[] = []; let words = "";
      // the turn runs to its end whether or not the tab stays (design/31 G8): only Stop (turn/stop) ends it early
      stopped = startRun(threadId, actor.personId);
      const startedAt = Date.now();
      send("thread", { threadId });
      let keepText = "", credits = 0, callId: string | null = null, result: TurnResult | null = null, refusal: string | null = null, refusalHref: string | undefined, balance: number | null = null;
      try {
        const eng = await engine();
        const m = await metered({ companyId: actor.companyId!, personId: actor.personId }, docs.length ? "answer_doc" : "answer", { q: message, screen: "/studio", adapter: eng.name, ...(docs.length && { files: docs.map((d) => ({ name: d.name, bytes: d.bytes })) }) }, (signal) =>
          runTurn({ page, model: pick?.id, effort, best, actor, threadId, message, history, earlier: earlier.text, documents: docs, planIds, project, job, goal: GOALS.find((g) => g === convo?.goal) ?? null, template: typeof b.template === "string" ? b.template.slice(0, 80) : undefined, signal: AbortSignal.any([signal, stopped!]), emit: (e) => {
            if (e.type === "text") { words += e.delta; send("text", { delta: e.delta }); }
            else if (e.type === "status") send("status", { line: e.line }); // said while it lasts, never kept
            else { if (words.trim()) { shown.push({ type: "text", text: words.trim() }); words = ""; } shown.push(e.part); send("part", e.part); }
          } }).then(async (r) => (r.by === "guide" ? { ...r, owed: 0 } /* the page's own guide: free, as the help was (design/34 cycle 3) */ : r.by === "floor" ? { ...r, owed: (await quote(actor.companyId!)).credits } : r)), TURN_LIMIT_MS, pick?.times); // the rules answered: a plain turn, unweighed, files unread (user 2026-11-17)
        credits = m.credits; callId = m.callId; balance = m.balance;
        if (m.result.outcome === "error" && shown.some((x) => !["text", "tool", "chips"].includes(x.type))) refusal = null; // a card or board already drawn is the answer, not "no answer" (QA r6 2026-11-07); a read line is not (QA 16 Dec G)
        else if (m.result.outcome === "error") {
          refusal = (m.result as { reason?: string }).reason === "timeout" ? timedOut(!!m.price, shown.length > 0 || !!words.trim()) : `No answer was reached, and nothing was made up.${m.price ? " No credit was taken." : ""}`;
        } else result = m.result;
      } catch (e) {
        if (isRefused(e)) { refusal = e.why; refusalHref = e.href; }
        else { log.error({ err: String(e), threadId }, "studio turn failed"); refusal = "Something failed on Pantara's side, and nothing was charged. Try again."; }
      }
      try {
        if (result) {
          keepText = result.outcome === "answered" ? result.text : (result.reason ?? result.text);
          await keepAnswer(threadId, { body: keepText || "(no words)", parts: result.parts, sources: result.sources, engineCallId: callId, credits });
        } else if (!refusal) {
          if (words.trim()) shown.push({ type: "text", text: words.trim() });
          await keepAnswer(threadId, { body: shown.map((x) => x.type === "text" ? x.text : "").filter(Boolean).join("\n\n") || "(no words)", parts: shown, sources: [], engineCallId: callId, credits: 0 });
        } else {
          if (words.trim()) shown.push({ type: "text", text: words.trim() });
          const parts: Part[] = [...shown, refusalHref ? { type: "did", act: "refused", says: refusal!, ok: false, href: refusalHref } : { type: "text", text: refusal! }]; // a refusal with a way out keeps its link (QA STU-10)
          await keepAnswer(threadId, { body: refusal!, parts, sources: [], engineCallId: callId, credits: 0 });
        }
      } catch (e) { log.error({ err: String(e), threadId }, "studio turn not kept"); }
      // what this turn did, for exploring the product (design/41): tools, failures, time, cost; never what was typed
      const kept = result?.parts ?? shown;
      void recordTurn({ personId: actor.personId, companyId: actor.companyId ?? null, threadId, surface: project ? "project" : job ? "job" : page ? "dock" : "studio",
        data: { model: pick?.id ?? null, by: result?.by ?? (refusal ? "refused" : "model"), outcome: refusal ? "refused" : result?.outcome ?? "answered", ms: Date.now() - startedAt, credits,
          tools: result?.trace?.tools ?? [], failed: result?.trace?.failed ?? [], refused: result?.trace?.refused ?? [],
          parts: kept.reduce<Record<string, number>>((n, x) => ({ ...n, [x.type]: (n[x.type] ?? 0) + 1 }), {}),
          words: message.split(/\s+/).filter(Boolean).length, files: docs.length, stopped: !!stopped?.aborted,
          workspace: kept.filter((x) => x.type === "terminal").length, preview: kept.some((x) => x.type === "preview") } });
      if (refusal) send("refused", { says: refusal, threadId, href: refusalHref });
      // how full the model's context is, for a meter beside the credits (client call 2026-11-24): the next turn as the server assembles it
      else {
        // never holds the turn's end more than a moment; a failure is logged, the ring keeps its estimate (review 2026-12-08)
        const meter = await Promise.race([contextFor(threadId, actor, pick?.id ?? env().ENGINE_MODEL_CHAT).catch((e) => { log.warn({ err: String(e), threadId }, "context meter not read"); return null; }), new Promise<null>((r) => setTimeout(() => r(null), 1500))]);
        const reported = result?.usage?.context;
        if (meter && reported) log.info({ threadId, estimated: meter.used, reported }, "context meter against the provider's count");
        send("done", { threadId, credits, balance, outcome: result?.outcome ?? "answered", parts: result?.parts, context: meter && reported ? { ...meter, reported } : meter });
      }
      endRun(threadId, stopped!);
      if (open) { open = false; try { c.close(); } catch { /* the member left */ } }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store, no-transform", "x-accel-buffering": "no" } });
}
