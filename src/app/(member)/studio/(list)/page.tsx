// The Studio (design/29): a conversation that builds. Conversations on the left, the thread in the middle, the conversation's plan on the
// canvas. ?c= opens a conversation, &plan= picks one of its plans for the canvas; the board at /studio/[id] is the plan whole.
import { splitReply } from "@/modules/agent/ui/reply";
import { pickModel, bestSwitch, MODEL_COOKIE } from "@/core/engine/models";
import { pickerChoices } from "@/core/engine/efforts";
import { env } from "@/core/env";
import { contextFor } from "@/modules/agent/loop";
import { ownKeyInUse } from "@/modules/companies/queries";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { randomInt } from "node:crypto";
import { STUDIO_CAN } from "@/ui/studioCan";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { studioDesk, fieldHues } from "@/modules/studio/studio-queries";
import { toPrice } from "@/modules/studio/board";
import { planById, startingTrades, memberWork } from "@/modules/studio/queries";
import { hadBusinessCheck } from "@/modules/seo/check-queries";
import { templateCards, aiCuts } from "@/modules/studio/template-queries";
import { starterCards } from "@/modules/agent/starters";
import { quote } from "@/modules/assistant/queries";
import { studioThreads, conversation, projectScope, projectMissingLine, jobScope, pinsOf, spokenThread, projectPlanIds, projectThreads, pieceGroups, businessMemoryOf } from "@/modules/agent/queries";
import { openings, examplesFor, reelTemplates } from "@/modules/agent/next";
import { workFigures, workList, jobTypes } from "@/modules/jobs/queries";
import { studioProjects } from "@/modules/projects/queries";
import { fmt } from "@/core/money";
import { fmtDate } from "@/core/when";
import { sttConfigured } from "@/core/ports/stt";
import { StudioChat } from "@/modules/agent/ui/StudioChat";
import { StudioConnectors } from "@/modules/connectors/ui/StudioConnectors";
import { driveHere } from "@/modules/connectors/queries";
import { GOALS } from "@/modules/agent/schema";
import { parseSections, parseLast, ageOf, SECTION_COOKIE, LAST_COOKIE } from "@/modules/agent/ui/sideList";
import { PlanCanvas, PiecesCanvas } from "@/modules/agent/ui/PlanCanvas";
import { isRunning } from "@/core/agent/running";

export const metadata = { title: "The Studio" };

export default async function Studio({ searchParams }: { searchParams: Promise<{ c?: string; plan?: string; new?: string; project?: string; ask?: string }> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/studio");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="The Studio" />;
  const sp = await searchParams;
  const jar = await cookies();
  // /studio with no conversation named comes back to the one last open; "+ New conversation" (?new=1) starts afresh
  const last = parseLast(jar.get(LAST_COOKIE)?.value);
  if (!sp.c && !sp.project && sp.new === undefined && last) {
    if (last.kind === "c" && (await spokenThread(last.id, actor))) redirect(`/studio?c=${last.id}`);
    if (last.kind === "p" && (await projectScope(last.id, actor))) redirect(`/studio?project=${last.id}`);
  }
  const [threads, convo, q, trades, member, checked, desk, work, ongoing, held, pins, ownPays] = await Promise.all([
    studioThreads(actor), sp.c ? conversation(sp.c, actor) : Promise.resolve(null), quote(actor.companyId), startingTrades(actor.companyId), memberWork(actor.companyId), hadBusinessCheck(actor.companyId), studioDesk(actor.companyId), workFigures(actor.companyId, 0, 0),
    studioProjects(actor.companyId), workList(actor.companyId, {}, { limit: 100 }), pinsOf(actor), ownKeyInUse(actor.companyId),
  ]);
  // a project's conversation shows the project's board too, whatever the chat itself has touched
  const home = !convo && sp.project ? await projectScope(sp.project, actor) : null; // a project's home: its conversations and its board
  const missing = convo ? null : projectMissingLine(sp.project, home); // (QA 2026-12-14 #56, #60)
  const planIds = [...new Set([...(await projectPlanIds(convo?.project_id ?? home?.id ?? null, actor)), ...((convo?.plan_ids ?? []) as string[])])];
  const planId = sp.plan && planIds.includes(sp.plan) ? sp.plan : planIds[planIds.length - 1];
  const [plan, hues, types] = planId ? await Promise.all([planById(planId, actor.companyId, actor), fieldHues(), jobTypes()]) : [null, null, []];
  const groups = await pieceGroups(planIds, actor);
  const groupOf = (id: string) => groups.find((g) => g.planIds.includes(id));
  const tabs = planIds.length ? await Promise.all(planIds.filter((id) => (groupOf(id)?.planIds[0] ?? id) === id).map(async (id) => { const g = groupOf(id); return g ? { id, label: g.title, plans: g.planIds } : { id, label: (await planById(id, actor.companyId!))?.objective.slice(0, 40) ?? "a plan" }; })) : [];
  const together = plan && hues ? groupOf(plan.id) ?? null : null;
  const pieces = together ? (await Promise.all(together.planIds.map((id) => planById(id, actor.companyId!, actor)))).filter((x) => !!x) : [];
  const gate = allowed(actor, "company.act", null);
  // the first suggestions come from where the company stands: its newest plan not posted, what waits on it, then its own trades first
  const draft = desk.cuts.find((c) => c.state === "draft") ?? null;
  const draftThread = draft ? (await studioThreads(actor, draft.id))[0]?.id ?? null : null;
  // the examples fit what the member does, a café, a shop, a service and an app first, crypto only for a member in it (Checklist 24)
  const examples = examplesFor(trades.filter((t) => !t.own), member);
  const starters = openings({ check: !checked, draft: draft ? { id: draft.id, objective: draft.objective, threadId: draftThread } : null, waiting: work.toMove, trades: [...trades.filter((t) => t.own), ...examples.trades].map((t) => ({ label: t.label, title: t.title, own: t.own, jobs: t.jobs })), first: examples.first, crypto: examples.crypto, asks: STUDIO_CAN.filter((q) => !q.includes("this page")), seed: randomInt(2 ** 31), max: 60 }); // a new set per request (client call 2026-11-07); a larger pool turns longer before it repeats (Kirill 2026-11-22)
  // the start screen's templates, only where it is drawn: a new conversation, not a project's home; the starter ones (client call 2026-11-13)
  // are platform templates too, so the shelf carries them, and they stay out of the suggestions above it
  const [all, ai, starters2] = !convo && !home ? await Promise.all([templateCards(actor.settings.currency, actor.companyId), aiCuts(), starterCards(actor.companyId)]) : [[], false, []];
  const templates = reelTemplates(all, member); // crypto only for a member in it, on the shelf and the starter cards alike (QA 15 Dec W-5, 16 Dec M-1)
  const starters3 = examplesFor(starters2, member).trades;
  const flowCards = examplesFor(all, member).trades; // a ring tile opens its template's questions, the starters' too (QA 16 Dec 6)
  const stateOf = new Map(desk.cuts.map((c) => [c.id, c.state]));
  const inConvo = new Set(planIds);
  const unpriced = plan && plan.state !== "posted" ? toPrice(plan.rows).length : 0;
  const projects = ongoing.map((r) => ({ id: r.id, title: r.title, open: r.open, working: r.working, due: r.due ? fmtDate(r.due, actor.settings) : null, dueAt: r.due ? +r.due : null, worth: r.worth.map(([c, v]) => fmt(v, c)).join(" + "), value: Number(r.worth.reduce((n, [, v]) => n + v, 0n)), done: r.done, jobs: r.jobs, bricks: r.bricks }));
  const scoped = await projectScope(convo?.project_id ?? null, actor);
  const scope = scoped ? projects.find((x) => x.id === scoped.id) ?? { id: scoped.id, title: scoped.title, open: 0, working: 0, due: null, dueAt: null, worth: "", value: 0, done: 0, jobs: [] } : null;
  const homeRow = home ? { ...(projects.find((x) => x.id === home.id) ?? { id: home.id, title: home.title, open: 0, working: 0, due: null, dueAt: null, worth: "", value: 0, done: 0, jobs: [] }), code: home.code } : null;
  const homeThreads = home ? (await projectThreads(home.id, actor)).map((t) => ({ id: t.id, title: t.title, when: fmtDate(t.last_at ?? t.created_at, actor.settings), said: t.last_said ? splitReply(t.last_said).rest.slice(0, 120) : null })) : [];
  const heldJob = await jobScope(convo?.job_id ?? null, actor);
  const days = heldJob?.days ?? null;
  const jobView = heldJob ? { id: heldJob.id, title: heldJob.title, state: ({ accepted: "In progress", delivered: "Delivered", disputed: "Disputed" } as Record<string, string>)[heldJob.state] ?? heldJob.state, due: heldJob.deadline ? fmtDate(heldJob.deadline, actor.settings) : null, left: days === null ? null : days < 0 ? `${-days} day${days === -1 ? "" : "s"} late` : days === 0 ? "due today" : `${days} day${days === 1 ? "" : "s"} left`, worth: fmt(heldJob.price, heldJob.currency) } : null;
  // a link that fills the box (the starter kit, a Fix it) is a new box, so the words arrive even from /studio itself
  const ask = typeof sp.ask === "string" ? sp.ask.slice(0, 1500) : undefined; // an open conversation too: Change it on the plan page (Checklist 27)
  return (
    <StudioChat key={`${convo?.id ?? (home ? `p-${home.id}` : "new")}${ask ? `-${ask.length}-${ask.slice(0, 40)}` : ""}`} ask={ask}
      threads={threads.map((t) => { const last = ((t.plan_ids ?? []) as string[]).at(-1); const at = t.last_at ?? t.created_at; return { id: t.id, title: t.title, when: fmtDate(at, actor.settings), age: ageOf(new Date(at), new Date(), actor.settings.timezone), running: isRunning(t.id), state: ["draft", "posted"].find((x) => last && stateOf.get(last) === x) ?? null }; })} threadId={convo?.id ?? null}
      turns={(convo?.turns ?? []).map((u) => ({ id: u.id, role: u.role, body: u.body, parts: u.parts, sources: u.sources, ...(u.versions && { versions: u.versions }) }))}
      running={!!convo && isRunning(convo.id)}
      proposals={Object.fromEntries(Object.entries(convo?.proposals ?? {}).map(([k, v]) => [k, { state: v.state, says: v.says, href: v.href }]))}
      starters={starters} serverDictation={sttConfigured()} cost={{ turn: q.credits, cut: q.cut, doc: q.doc, balance: q.balance }} gate={gate.ok ? { ok: true } : { ok: false, why: gate.why }}
      canvas={together && hues ? <PiecesCanvas project={together} plans={pieces} hues={hues} types={Object.fromEntries(types.map((t) => [t.code, t.name]))} threadId={convo?.id ?? null} /> : plan && hues ? <PlanCanvas key={plan.id} plan={plan} hues={hues} types={Object.fromEntries(types.map((t) => [t.code, t.name]))} threadId={convo?.id ?? null} gate={gate.ok ? { ok: true } : { ok: false, why: gate.why }} /> : null}
      canvasPlanId={plan?.id} canvasProjectId={together?.id} bookmarks={convo?.bookmarks ?? []} tabs={tabs} drive={await driveHere(actor.personId, planIds)}
      planSays={together ? `${pieces.length} pieces` : plan ? `${plan.rows.length} jobs${unpriced ? ` · ${unpriced} unpriced` : ""}` : undefined}
      sections={parseSections(jar.get(SECTION_COOKIE)?.value)} pins={pins} projects={projects}
      work={held.rows.filter((r) => r.mine && ["accepted", "delivered", "disputed"].includes(r.state)).map((r) => ({ id: r.id, code: r.code, title: r.title, due: r.deadline ? fmtDate(r.deadline, actor.settings) : null, dueAt: r.deadline ? +r.deadline : null, state: r.state, worth: fmt(r.price, r.currency), value: Number(r.price) }))}
      goal={GOALS.find((g) => g === convo?.goal) ?? null} templates={templates} flowCards={flowCards} aiCuts={ai} starterCards={starters3} memory={(await businessMemoryOf(actor)).facts}
      models={ownPays ? undefined /* no picker while the company's own key is in use (review 2026-11-18) */ : { choices: await pickerChoices(), picked: pickModel(jar.get(MODEL_COOKIE)?.value)?.id ?? "", fallback: env().ENGINE_MODEL_CHAT /* named in the picker when no list is set */, best: bestSwitch(actor.settings.bestQuality) }}
      planProject={plan?.project_id ?? null}
      meter={convo ? await contextFor(convo.id, actor, pickModel(jar.get(MODEL_COOKIE)?.value)?.id ?? env().ENGINE_MODEL_CHAT).catch(() => null) : null}
      connector={<StudioConnectors actor={actor} to={convo ? `/studio?c=${convo.id}` : "/studio"} />}
      missing={missing} scope={scope} jobScope={jobView} projectHome={homeRow ? { project: homeRow, threads: homeThreads } : null}
      plans={desk.cuts.filter((c) => !inConvo.has(c.id)).slice(0, 12).map((c) => ({ id: c.id, label: c.objective.slice(0, 60), state: c.state }))}
    />
  );
}
