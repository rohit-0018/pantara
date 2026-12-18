import { soldOverview } from "@/modules/projects/sold-queries";
import { planFigures, nowOf } from "@/modules/projects/plan-figures";
import { StartMoney } from "@/modules/studio/ui/StartMoney";
import { paybackDate } from "@/modules/studio/startup";
import { WhyNot } from "@/ui/WhyNot";
import { isRunning } from "@/core/agent/running";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { projectByCode, takenBy } from "@/modules/projects/queries";
import { conversation, projectThreads, businessMemoryOf } from "@/modules/agent/queries";
import { FACT_KINDS, FACT_LABEL } from "@/modules/agent/founder";
import { switchIdeasOf } from "@/modules/projects/switch-ideas";
import { SwitchIdeas, ideasLine } from "@/modules/projects/ui/SwitchIdeas";
import { BusinessMemory } from "@/modules/projects/ui/BusinessMemory";
import { TemplateChanges, fittedLine, type Fitted } from "@/modules/studio/ui/TemplateChanges";
import { templateChanges } from "@/modules/studio/template-queries";
import { contextFor } from "@/modules/agent/loop";
import { env } from "@/core/env";
import { projectView, ownerScore } from "@/modules/projects/project-queries";
import { postedBy } from "@/modules/jobs/queries";
import { briefOf, projectInsightsOf, workspaceOf, overviewOf } from "@/modules/projects/workspace-queries";
import { projectDocuments, documentReadPrice } from "@/modules/projects/document-queries";
import { membersOf, allFields } from "@/modules/companies/queries";
import { premiumOf } from "@/modules/premium/queries";
import { mapOf } from "@/modules/projects/map-of";
import { projectSpan, nextAsks } from "@/modules/projects/glance";
import { ProjectHead } from "@/modules/projects/ui/ProjectHead";
import { Invitation } from "@/modules/projects/ui/Companies";
import { Brief, Documents } from "@/modules/projects/ui/Brief";
import { VentureBrief, SharedBrief } from "@/modules/projects/ui/VentureBrief";
import { ventureBriefOf, briefForMember } from "@/modules/projects/venture-queries";
import { unreadPieces } from "@/modules/projects/brief-fill";
import { Order } from "@/modules/projects/ui/Order";
import { MapSection } from "@/modules/projects/ui/MapSection";
import { ProjectStudio, ProjectFacts } from "@/modules/projects/ui/ProjectPanel";
import { RunProject } from "@/modules/projects/ui/RunProject";
import { OPEN_WORK } from "@/modules/agent/ui/useWorkLive";
import { AskBar } from "@/modules/projects/ui/AskBar";
import { MadeHere } from "@/modules/projects/ui/MadeHere";
import { Fold } from "@/modules/projects/ui/Fold";
import { helpersForProject, privateLinks } from "@/modules/synergy/queries";
import { Helpers, helpersLine } from "@/modules/synergy/ui/Helpers";
import { potsOf } from "@/modules/projects/pot-queries";
import { Pots, potsLine } from "@/modules/projects/ui/Pots";
import { rulesOf, seesRuleWork } from "@/modules/projects/rule-queries";
import { Rules, rulesLine } from "@/modules/projects/ui/Rules";
import { AiResults } from "@/modules/projects/ui/AiResults";
import { BusinessChecks } from "@/modules/projects/ui/BusinessChecks";
import { businessChecksOf } from "@/modules/projects/checks-queries";
import { projectActivityOf } from "@/modules/projects/activity-queries";
import { cursorFrom } from "@/modules/projects/activity";
import { Activity } from "@/modules/projects/ui/Activity";
import { fmtDate } from "@/core/when";
import { runPlan } from "@/modules/projects/ui/map-model";
import { projectWatchOf, watchLine } from "@/modules/seo/project-watch";
import { ProjectWatch } from "@/modules/seo/ui/ProjectWatch";
import { mySocieties } from "@/modules/societies/queries";
import { sttConfigured } from "@/core/ports/stt";
import { cookies } from "next/headers";
import { pickModel, bestSwitch, MODEL_COOKIE } from "@/core/engine/models";
import { pickerChoices } from "@/core/engine/efforts";
import { ownKeyInUse } from "@/modules/companies/queries";
import { quote } from "@/modules/assistant/queries";
import { jobCards } from "./cards";
import { moneyProfitOf } from "@/modules/projects/money-profit-queries";
import { MoneyProfit, moneyLine } from "@/modules/projects/ui/MoneyProfit";
import { headline } from "@/core/text";
import { plansMetaOf } from "@/modules/projects/plans-queries";
import { planCard, basicsCard, orderCards, brickDone, arrowsOf } from "@/modules/projects/plans-map";
import { PlansMap } from "@/modules/projects/ui/PlansMap";
import { todoOf, todoLine } from "@/modules/projects/todo-queries";
import { TodoList } from "@/modules/projects/ui/TodoList";
import { Briefs } from "@/modules/projects/ui/Briefs";
import { briefsOf } from "@/modules/projects/brief-queries";
import { ideasOf } from "@/modules/projects/ideas-queries";
import { Ideas, ideasLine as aiIdeasLine } from "@/modules/projects/ui/Ideas";
import { whoOf } from "@/modules/projects/who-queries";
import { WhoOnIt, whoLine } from "@/modules/projects/ui/WhoOnIt";
import { aiLogOf, aiWatchOf, aiLogLine, watchLine as aiWatchLine } from "@/modules/agent/ai-log-queries";
import { AiLog, AiWatch } from "@/modules/agent/ui/AiLog";
import { CopyAllowed } from "@/modules/projects/ui/CopyAllowed";
import { peoplePanelOf, peopleLine, seesMemory } from "@/modules/projects/people-queries";
import { People } from "@/modules/projects/ui/People";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const actor = await viewer();
  const p = actor ? await projectByCode(code, actor) : null;
  return { title: p ? p.title : "Project" };
}

// One project page (Kirill, 2026-11-22): the head, the map as the main view with the run over it, and the project's context beside it.
// The run is Pantara AI's real one (client calls 2026-11-07 and 2026-11-13), one per plan, with its results under the map.
/** The project's own conversation, the one last talked in, for the chat beside the map. */
async function projectChat(projectId: string, actor: NonNullable<Awaited<ReturnType<typeof viewer>>>) {
  const last = (await projectThreads(projectId, actor))[0];
  const c = last ? await conversation(last.id, actor) : null;
  return c && { id: c.id, turns: c.turns.map((u) => ({ id: u.id, role: u.role, body: u.body, parts: u.parts, ...(u.versions && { versions: u.versions }) })), proposals: Object.fromEntries(Object.entries(c.proposals).map(([k, v]) => [k, { state: v.state, says: v.says, href: v.href }])) };
}

export default async function Project({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ view?: string | string[]; open?: string | string[]; log?: string | string[]; idea?: string | string[] }> }) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/projects/${code}`);
  const p = await projectView(code, actor);
  if (!p) notFound();
  const tz = actor.settings;
  const candidates = p.isOwner && actor.companyId ? (await postedBy(actor.companyId)).filter((j) => !p.jobs.some((x) => x.id === j.id) && ["open", "accepted", "delivered"].includes(j.state)) : [];
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const mine = p.isOwner && actor.companyId ? actor.companyId : null;
  const [brief, insights, ws, members, score, plan, docs, readPrice, overview, taken, chat, cards, venture] = await Promise.all([
    briefOf(p, p.isOwner), p.isOwner ? projectInsightsOf(p.id) : null, p.isOwner ? workspaceOf(p.id, actor) : [],
    mine ? membersOf(mine) : [], ownerScore(p.company_id, actor), mine ? premiumOf(mine) : null,
    projectDocuments(p.isOwner ? p.id : null), mine ? documentReadPrice(mine) : 0, overviewOf(p.id, p.company_id, p.jobs.map((j) => j.id), actor, p.isOwner),
    takenBy(p.jobs.map((j) => j.id), p.company_id, actor), p.isOwner ? projectChat(p.id, actor) : null, jobCards(p, actor), p.isOwner ? ventureBriefOf(p.id, actor) : null,
  ]);
  const gate = sayOnce(canAct);
  const lead = p.isOwner ? gate() : ({ ok: true } as const); // the owning company's viewer reads why once, under the head, not in a form they never see (QA 15 Dec R-13)
  const logAfter = cursorFrom(sp.log);
  const [bizChecks, activity, sharedBrief, unread, pots, rules] = await Promise.all([businessChecksOf(p.id, actor), projectActivityOf(p.id, actor, logAfter), p.isOwner ? null : briefForMember(p.id, actor), mine ? unreadPieces(p.id, mine) : 0, p.isOwner ? potsOf(p.id, actor) : null, p.isOwner ? rulesOf(p.id, actor) : null]); // the project's own company only (design/35 business checks, Activity)
  // the project's Studio is the Studio's own chat: its model choice, prices and gate (user 2026-11-26)
  const [jar, q, ownPays] = canAct.ok && p.isOwner && actor.companyId ? await Promise.all([cookies(), quote(actor.companyId), ownKeyInUse(actor.companyId)]) : [null, null, false];
  const meter = chat?.id ? await contextFor(chat.id, actor, pickModel(jar?.get(MODEL_COOKIE)?.value)?.id ?? env().ENGINE_MODEL_CHAT).catch(() => null) : null; // the meter as the server assembles the next turn
  const chatProps = { meter, models: { choices: ownPays ? [] : await pickerChoices(), picked: pickModel(jar?.get(MODEL_COOKIE)?.value)?.id ?? "", ...(!ownPays && { best: bestSwitch(actor.settings.bestQuality) }) }, cost: { turn: q?.credits ?? 0, doc: q?.doc ?? 0, cut: q?.cut ?? 0, ...(q && { balance: q.balance }) }, gate: canAct.ok ? { ok: true as const } : { ok: false as const, why: canAct.why } };
  // eslint-disable-next-line react-hooks/purity -- the days left on each step are a snapshot of the moment the page was rendered
  const now = Date.now();
  const canEdit = p.isOwner && canAct.ok && !p.closed && p.role !== "viewer"; // a closed project reads only; a viewer changes nothing (Checklist 96)
  const fields = canEdit ? (await allFields()).filter((f) => f.open && !f.retired_to).map((f) => ({ id: f.id, name: f.name })) : [];
  const site = brief.references.find((l) => /^https?:\/\//.test(l)) ?? null; // the project's first reference link is the site a scan reads
  const watch = mine ? await projectWatchOf(mine, site) : null; // the weekly checks of this project's website and brand, the company's own only
  const nextOf = (d: Date | null | undefined) => (d ? fmtDate(d, tz) : null), watchWhen = { site: nextOf(watch?.site?.next), brand: nextOf(watch?.brand?.next) };
  // what "Make it a project" carried over (Checklist 31): the switches the plan suggested, and the business memory
  const [ideas, mem] = p.isOwner ? await Promise.all([switchIdeasOf(p.id, actor), businessMemoryOf(actor)]) : [[], null];
  // what the founder's answers changed in each plan cut from a template (Checklist 32)
  const fitted = p.isOwner && actor.companyId ? (await Promise.all(ws.map((w) => templateChanges(w.planId, actor.companyId!)))).filter((f): f is Fitted => !!f) : [];
  const ideaOn = { site_watch: !!watch?.site?.next, ai_answers: !!watch?.brand?.next, site_rule: !!rules?.rules.some((r) => r.watch === "site_problems" && r.active) };
  const memory = mem ? FACT_KINDS.flatMap((k) => (mem.facts[k] ? [{ kind: k, label: FACT_LABEL[k], value: mem.facts[k]!.value, said: mem.facts[k]!.said, threadId: mem.threads[k] ?? null }] : [])) : null;
  const rooms = canEdit && actor.companyId ? (await mySocieties(actor.companyId)).map((r) => ({ id: r.id, name: r.name })) : []; // a job may be sent to one of them from the confirm sheet
  // the plans map (Checklist 40-41): one card per plan, with the business checks as "Set up the basics" (37.2)
  const [metas, todos, ideaRows, who] = p.isOwner ? await Promise.all([plansMetaOf(p.id, actor), todoOf(p, actor, ws), ideasOf(p.id, actor), whoOf(p, actor)]) : [[], [], [], await whoOf(p, actor)];
  // Pantara AI's log and its daily watch (Checklist Part 5 items 54-56, 62): the project's own company only
  const [aiLog, aiWatch] = p.isOwner ? await Promise.all([aiLogOf(p.id, actor), aiWatchOf(p.id, actor)]) : [null, null];
  // people the owner knows who could do or supply each piece (Checklist 93.3), and the private links its plans found
  const [helpers, hiddenLinks] = p.isOwner ? await Promise.all([helpersForProject(actor, p.id), privateLinks(actor)]) : [[], []];
  // People and roles (Checklist 96-97): your part, everyone's, and for a member or a viewer it is shared with, the business memory
  const people = await peoplePanelOf(p.id, actor);
  const peopleMemory = people && !p.isOwner && seesMemory(people) && people.me.ownerId ? await businessMemoryOf({ personId: people.me.ownerId, companyId: people.me.companyId }).then((m) => FACT_KINDS.flatMap((k) => (m.facts[k] ? [{ label: FACT_LABEL[k], value: m.facts[k]!.value }] : []))) : null;
  const takers = new Map(p.jobs.flatMap((j) => (j.holder_name ? [[j.id, j.holder_name] as [string, string]] : [])));
  const plansDone = new Set(ws.filter((w) => { const b = w.bricks ?? [...w.done, ...w.market]; return b.length > 0 && b.every(brickDone); }).map((w) => w.planId));
  const planCards = orderCards([
    ...(bizChecks ? [basicsCard(bizChecks.map((c) => ({ key: c.key, label: c.name, state: c.state === "met" ? "done" as const : c.state === "open" ? "open" as const : "progress" as const })))] : []),
    ...metas.flatMap((m) => { const w = ws.find((x) => x.planId === m.id); if (!w) return []; const pot = pots?.pots.find((x) => x.planId === m.id); return [planCard(m, w.bricks ?? [...w.done, ...w.market], { dues: w.dues ?? {}, takers, pot: pot && { name: pot.name, currency: pot.currency, figures: pot.figures }, titleOf: (o) => headline(o, 120), plansDone, now: new Date(now) })]; }),
  ]);
  void arrowsOf;
  void moneyLine;
  // the plan's own bricks are the owner's; the run is real now, so no sample bricks stand in for it
  const nodes = mapOf(p, ws, tz, { samples: false });
  const planNowAll = planFigures(ws, p.jobs, p.isOwner ? p.jobs.filter((j) => j.state === "delivered") : []); // the whole work for the head's ring and the Summary (design/35)
  // Money & profit (Checklist 42): one model for every figure, the cost to start from the page's own plan total
  const money = p.isOwner ? await moneyProfitOf(actor, p.id, { work: planNowAll.money, weeks: planNowAll.weeks }) : null;
  const counts = nowOf(p, planNowAll, overview.askers, seesRuleWork(actor) ? rules?.rules.filter((r) => r.waiting && r.active).length ?? 0 : 0); // one source for the ring, the Now strip, Run, the Bricks line and the Summary (design/35)
  // your own project overviews the bricks your company sells: their money and your customers (client call 2026-11-26, 40:14)
  const sold = p.isOwner && actor.companyId ? { ...(await soldOverview(p.id, actor.companyId)), projectId: p.id } : undefined;
  // a plan with nothing left to make, post or price has no run to show
  const runs = ws.map((w) => ({ w, bricks: w.bricks ?? [...w.done, ...w.market] })).filter(({ bricks }) => bricks.some((b) => b.postedJobId || b.ai?.work) || (() => { const r = runPlan(bricks); return r.start.length + r.running.length + r.post.length + r.held.length + r.unpriced.length + r.yours.length + r.afterYours.length > 0; })()); // after posting it stays, one state word per brick
  // the plan's state for the Studio's suggestions: what is unposted, Pantara AI's to make, ready to post, unpriced
  const planNow = { ...ws.reduce((a, w) => { const bricks = w.bricks ?? [...w.done, ...w.market]; const r = runPlan(bricks); return { bricks: a.bricks + bricks.filter((b) => !b.postedJobId).length, ai: a.ai + r.start.length, made: a.made ?? bricks.find((b) => b.ai?.work?.state === "done")?.title ?? null }; }, { bricks: 0, ai: 0, made: null as string | null }), post: counts.readyToPost, unpriced: counts.unpriced }; // the page's own counts (QA 2026-12-10 #2)
  const pieces = ws.reduce((t, w) => t + (w.bricks ?? [...w.done, ...w.market]).filter((b) => b.ai?.work).length, 0);
  const market = {
    views: insights?.views ?? 0, viewers: insights?.viewers ?? 0, week: insights?.viewsWeek ?? 0, offers: insights?.offers ?? 0, askers: overview.askers, askedJobs: overview.askedJobs,
    scan: plan?.plan.features.seo_scan ? `/seo/site${site ? `?site=${encodeURIComponent(site)}` : ""}` : null,
  };
  const edit = (
    <>
      <Brief projectId={p.id} objective={p.objective} brief={brief} canEdit={canEdit} serverDictation={sttConfigured()} members={members.filter((m) => m.person_id !== actor.personId).map((m) => ({ personId: m.person_id, name: m.name ?? m.email }))} />
      {p.isOwner && <Documents projectId={p.id} docs={docs} canEdit={canAct.ok} gate={gate} price={readPrice} tz={tz} />}
      {canEdit && <Order p={p} />}
    </>
  );
  return (
    <div className={`grid gap-5 pt-2 w-full items-start ${canEdit ? "max-lg:pb-44" : ""} ${canEdit ? "lg:grid-cols-[minmax(0,1fr)_var(--studio-w,clamp(320px,28vw,400px))] lg:grid-rows-[auto_4.75rem] lg:-mb-24 lg:transition-[grid-template-columns] lg:duration-300 lg:ease-out motion-reduce:transition-none" : ""}`}>{/* the Studio starts at the top beside the head; on a phone it is last and the Ask bar leads to it (design/35, 2026-12-09) */}
      <div className="contents lg:grid gap-5 min-w-0 lg:col-start-1 lg:row-start-1">
        <ProjectHead p={p} plan={planNowAll} now={counts} score={score} span={projectSpan(p.jobs, now)} tz={tz} edit={edit} canAsk={canEdit} aiWorking={nodes.some((n) => n.ai?.state === "running")} market={market} />
        {!lead.ok && <WhyNot why={lead.why} />}
        <Invitation p={p} gate={gate} />
        {sharedBrief && <section aria-labelledby="sb-h" className="grid gap-3 rounded-[20px] border border-line bg-surface p-4 md:p-5"><h2 id="sb-h" className="text-[15px] font-semibold text-ink">About {sharedBrief.project}</h2><SharedBrief brief={sharedBrief} /></section>}
        {p.isOwner && <Briefs read={await briefsOf(actor, p.id)} tz={tz} />}
        {p.isOwner && <section id="todo" aria-labelledby="todo-h" className="scroll-mt-4 grid gap-3 min-w-0"><div className="flex items-baseline justify-between gap-3 flex-wrap"><h2 id="todo-h" className="text-[17px] font-semibold tracking-[-0.015em] text-ink">To do</h2><span className="text-[12.5px] text-ink-3">{todoLine(todos)}</span></div><TodoList items={todos} tz={tz} /></section>}
        {p.isOwner && <PlansMap cards={planCards} code={p.code} projectId={p.id} canEdit={canEdit} gate={gate()} dueSays={(d) => fmtDate(new Date(`${d}T12:00:00Z`), tz)} />}
        {money && <MoneyProfit read={money} gate={canEdit ? allowed(actor, "job.poster", { companyId: p.company_id }) : canAct} />}
        <div className="grid gap-5 min-w-0">
          <section aria-label="More about this project" className="border-t border-line min-w-0">
            {p.isOwner && <div id="ideas" className="scroll-mt-4"><Fold title="Ideas from Pantara AI" hash="ideas" line={aiIdeasLine(ideaRows)} short={String(ideaRows.length)} open={typeof sp.idea === "string"}><Ideas ideas={ideaRows} plans={planCards.filter((c) => !c.basics).map((c) => ({ id: c.planId, goal: c.goal }))} canEdit={canEdit} isOwner={actor.role === "owner"} gate={gate()} open={typeof sp.idea === "string" ? sp.idea : undefined} /></Fold></div>}
            {p.isOwner && <div id="known" className="scroll-mt-4"><Fold title="People you know who could do it" hash="known" line={helpersLine(helpers, hiddenLinks.length)} short={String(helpers.length + hiddenLinks.length)}><Helpers rows={helpers} hidden={hiddenLinks} gate={gate()} /></Fold></div>}
            <div id="who" className="scroll-mt-4"><Fold title="Who's on it" hash="who" line={whoLine(who)} short={String(who.length)}><WhoOnIt rows={who} /></Fold></div>
            {p.isOwner && <div id="copy" className="scroll-mt-4"><Fold title="Let others start from it" hash="copy" line={p.copy_allowed ? "On: listed under Real plans" : "Off: yours alone"} short={p.copy_allowed ? "On" : "Off"}><CopyAllowed projectId={p.id} code={p.code} allowed={p.copy_allowed} gate={allowed(actor, "company.share", null)} /></Fold></div>}
            {people && <div id="people" className="scroll-mt-4"><Fold title="People and roles" hash="people" line={peopleLine(people)} short={String(people.people.length + people.companies.length)}><People projectId={p.id} read={people} tz={tz} memory={peopleMemory} /></Fold></div>}
            {ideas.length > 0 && <div id="switches" className="scroll-mt-4"><Fold title="Switches" hash="switches" line={ideasLine(ideas, ideaOn)} short={String(ideas.filter((i) => !ideaOn[i.kind]).length)}><SwitchIdeas projectId={p.id} ideas={ideas} on={ideaOn} canSet={canEdit} gate={gate} /></Fold></div>}
            {watch && <div id="monitoring" className="scroll-mt-4"><Fold title="Monitoring" line={watchLine(watch, watchWhen)} short={watchWhen.site || watchWhen.brand ? "On" : "Off"}><ProjectWatch w={watch} when={watchWhen} gate={canAct.ok ? allowed(actor, "company.edit", null) : canAct} /></Fold></div>}
            {rules && <div id="rules" className="scroll-mt-4"><Fold title="Rules" hash="rules" line={rulesLine(rules)} short={String(rules.rules.filter((r) => r.active).length)}><Rules projectId={p.id} read={rules} canSet={canEdit} isOwner={actor.role === "owner"} gate={gate} tz={tz} fields={fields} restPot={pots?.pots.find((x) => x.planId === null) ?? null}
              checks={{ host: watch?.site?.host ?? null, ai: watch?.brand ? { on: !!watch.brand.next, credits: watch.brand.credits } : null, site: watch?.site ? { on: !!watch.site.next } : null }} /></Fold></div>}
            {pots && <div id="pots" className="scroll-mt-4"><Fold title="Budget pots" hash="pots" line={potsLine(pots)} short={String(pots.pots.length)}><Pots projectId={p.id} read={pots} canSet={canEdit} isOwner={actor.role === "owner"} gate={gate} tz={tz} /></Fold></div>}
            {memory && <div id="memory" className="scroll-mt-4"><Fold title="Business memory" hash="memory" line={memory.length + (mem?.notes.length ?? 0) ? [...memory.map((m) => `${m.label}: ${m.value}`), ...(mem?.notes ?? []).map((n) => n.body)].slice(0, 3).join(" · ") : "Nothing yet"} short={String(memory.length + (mem?.notes.length ?? 0))}><BusinessMemory lines={memory} notes={mem?.notes ?? []} canEdit={canEdit} gate={gate()}>{venture ? <VentureBrief projectId={p.id} brief={venture.brief} proposals={venture.proposals} objective={p.objective} canEdit={canEdit} gate={gate} fill={{ price: readPrice, unread }} /> : null}</BusinessMemory></Fold></div>}
            {bizChecks && <div id="basics" className="scroll-mt-4"><BusinessChecks projectId={p.id} checks={bizChecks} canAct={canEdit} /></div>}
            {pieces > 0 && <Fold title="Pantara AI results" line={`${pieces} ${pieces === 1 ? "piece" : "pieces"} · open, download or run again`} short={String(pieces)} openOn={OPEN_WORK} open={typeof sp.open === "string"}><AiResults ws={ws} canEdit={canEdit} initial={typeof sp.open === "string" ? sp.open : undefined} /></Fold>}
            {fitted.length > 0 && <div id="template" className="scroll-mt-4"><Fold title="From a template" hash="template" line={fittedLine(fitted)} short={String(fitted.length)}><TemplateChanges items={fitted} /></Fold></div>}
            {activity && <div id="activity" className="scroll-mt-4"><Fold title="Activity" line={activity.rows[0] ? `${activity.rows[0].says}${activity.rows[0].about ? ` · ${activity.rows[0].about}` : ""} · ${fmtDate(activity.rows[0].at, tz)}` : "Nothing yet"} open={!!logAfter}><Activity code={p.code} rows={activity.rows} older={activity.older} paged={!!logAfter} tz={tz} /></Fold></div>}
            {aiLog && <div id="ai-log" className="scroll-mt-4"><Fold title="What Pantara AI did" hash="ai-log" line={aiLogLine(aiLog)} short={String(aiLog.length)}><AiLog rows={aiLog} canUndo={canEdit} gate={gate()} tz={tz} /></Fold></div>}
            {p.isOwner && <div id="ai-watch" className="scroll-mt-4"><Fold title="What Pantara AI watched" hash="ai-watch" line={aiWatchLine(aiWatch)} short={aiWatch ? String(aiWatch.thoughts.length) : "0"}><AiWatch w={aiWatch} tz={tz} /></Fold></div>}
            <ProjectFacts p={p} tz={tz} gate={gate} insights={insights} taken={taken} plan={planNowAll} now={counts} offers={market.offers} />
          </section>
        </div>
      </div>
      {canEdit && <AskBar />}
      {canEdit && <ProjectStudio p={p} asks={nextAsks(p.jobs, now, planNow)} thread={chat ?? { id: null, turns: [], proposals: {} }} running={!!chat?.id && isRunning(chat.id)} chat={chatProps} />}
    </div>
  );
}
