import type { CSSProperties } from "react";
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
import { postedBy, jobByCode, criterionTicksOf } from "@/modules/jobs/queries";
import { cardThumb } from "@/modules/jobs/ui/card-bg";
import { checksOf, type Check } from "@/modules/projects/ui/brick/extras";
import type { ProjectView } from "@/modules/projects/project-queries";
import type { Workspace } from "@/modules/projects/workspace-queries";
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

const LOOKED = 40; // the most jobs whose pictures and checks one page reads
const AT_ONCE = 6; // read a few at a time, so a long project never takes every connection
const TICKED = new Set(["accepted", "delivered", "disputed"]); // only work in hand has ticks to read: a closed job met every check

/** Each brick's card as the Market draws it, still (client call 2026-11-26, 30:51): a job's own picture through its page's read (its
 *  visibility applies), a brick not posted yet in its field's colours; and each job's checks, met once both sides ticked them. */
async function jobCards(p: ProjectView, actor: NonNullable<Awaited<ReturnType<typeof viewer>>>) {
  const looks: Record<string, CSSProperties> = {}, checks: Record<string, Check[]> = {};
  const jobs = p.jobs.slice(0, LOOKED);
  for (let i = 0; i < jobs.length; i += AT_ONCE) {
    await Promise.all(jobs.slice(i, i + AT_ONCE).map(async (j) => {
      const job = await jobByCode(j.code, actor);
      looks[j.id] = cardThumb(job?.card_bg ?? null, { solid: j.hue_solid, deep: j.hue_deep }, j.code, { foot: false });
      if (job) checks[j.id] = checksOf(job.criteria, TICKED.has(job.state) ? await criterionTicksOf(job.id, actor) : [], job);
    }));
  }
  return { looks, checks };
}
const brickLooks = (ws: Workspace[], looks: Record<string, CSSProperties>) => {
  for (const w of ws) for (const b of w.bricks ?? [...w.done, ...w.market]) if (!b.postedJobId) looks[`${b.planId}:${b.seq}`] = cardThumb(null, { solid: b.hue.solid, deep: b.hue.deep }, null, { foot: false });
  return looks;
};

export default async function Project({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ view?: string | string[]; open?: string | string[]; log?: string | string[] }> }) {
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
  const canEdit = p.isOwner && canAct.ok;
  const fields = canEdit ? (await allFields()).filter((f) => f.open && !f.retired_to).map((f) => ({ id: f.id, name: f.name })) : [];
  const site = brief.references.find((l) => /^https?:\/\//.test(l)) ?? null; // the project's first reference link is the site a scan reads
  const watch = mine ? await projectWatchOf(mine, site) : null; // the weekly checks of this project's website and brand, the company's own only
  const nextOf = (d: Date | null | undefined) => (d ? fmtDate(d, tz) : null), watchWhen = { site: nextOf(watch?.site?.next), brand: nextOf(watch?.brand?.next) };
  // what "Make it a project" carried over (Checklist 31): the switches the plan suggested, and the business memory
  const [ideas, mem] = p.isOwner ? await Promise.all([switchIdeasOf(p.id, actor), businessMemoryOf(actor)]) : [[], null];
  // what the founder's answers changed in each plan cut from a template (Checklist 32)
  const fitted = p.isOwner && actor.companyId ? (await Promise.all(ws.map((w) => templateChanges(w.planId, actor.companyId!)))).filter((f): f is Fitted => !!f) : [];
  const ideaOn = { site_watch: !!watch?.site?.next, ai_answers: !!watch?.brand?.next, site_rule: !!rules?.rules.some((r) => r.watch === "site_problems" && r.active) };
  const memory = mem ? FACT_KINDS.flatMap((k) => (mem.facts[k] ? [{ label: FACT_LABEL[k], value: mem.facts[k]!.value, said: mem.facts[k]!.said, threadId: mem.threads[k] ?? null }] : [])) : null;
  const rooms = canEdit && actor.companyId ? (await mySocieties(actor.companyId)).map((r) => ({ id: r.id, name: r.name })) : []; // a job may be sent to one of them from the confirm sheet
  // the plan's own bricks are the owner's; the run is real now, so no sample bricks stand in for it
  const nodes = mapOf(p, ws, tz, { samples: false });
  const planNowAll = planFigures(ws, p.jobs, p.isOwner ? p.jobs.filter((j) => j.state === "delivered") : []); // the whole work for the head's ring and the Summary (design/35)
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
        {p.isOwner && <MadeHere ws={ws} canEdit={canEdit} />}
        {p.isOwner && planNowAll.start && planNowAll.startPlan && <StartMoney s={planNowAll.start} planId={planNowAll.startPlan} paysBack={paybackDate(planNowAll.start, planNowAll.weeks, new Date(now))} canEdit={canEdit} />}
        {runs.map(({ w, bricks }) => <RunProject key={w.planId} planId={w.planId} at={w.at} dues={w.dues} locks={w.locks} bricks={bricks} canEdit={canEdit} openable rooms={rooms} />)}
        <div className="grid gap-5 min-w-0">
          <div id="bricks" className="scroll-mt-4 grid gap-3 min-w-0">
            <MapSection p={p} nodes={nodes} ws={ws} gate={canAct} listGate={gate} canEdit={canEdit} candidates={candidates} fields={fields} tz={tz} now={now} view={sp.view === "list" ? "list" : "map"} looks={brickLooks(ws, cards.looks)} checks={cards.checks} counts={counts} covered={bizChecks ? ["website", "brand", "legal", "security"] : []} />
          </div>
          <section aria-label="More about this project" className="border-t border-line min-w-0">
            {pieces > 0 && <Fold title="Pantara AI results" line={`${pieces} ${pieces === 1 ? "piece" : "pieces"} · open, download or run again`} short={String(pieces)} openOn={OPEN_WORK} open={typeof sp.open === "string"}><AiResults ws={ws} canEdit={canEdit} initial={typeof sp.open === "string" ? sp.open : undefined} /></Fold>}
            {bizChecks && <BusinessChecks projectId={p.id} checks={bizChecks} canAct={canEdit} />}
            {watch && <div id="monitoring" className="scroll-mt-4"><Fold title="Monitoring" line={watchLine(watch, watchWhen)} short={watchWhen.site || watchWhen.brand ? "On" : "Off"}><ProjectWatch w={watch} when={watchWhen} gate={canAct.ok ? allowed(actor, "company.edit", null) : canAct} /></Fold></div>}
            {venture && <Fold title="Venture brief" hash="venture-brief" line={venture.proposals.length ? `${venture.proposals.length} ${venture.proposals.length === 1 ? "suggestion waits" : "suggestions wait"} for your yes` : venture.brief.what ? "Written. Pantara AI reads it in every piece." : "Nothing written yet. Pantara AI reads it in every piece."} action={canEdit ? { label: venture.brief.what ? "Edit the brief" : "Write the brief" } : undefined}><VentureBrief projectId={p.id} brief={venture.brief} proposals={venture.proposals} objective={p.objective} canEdit={canEdit} gate={gate} fill={{ price: readPrice, unread }} /></Fold>}
            {ideas.length > 0 && <div id="switches" className="scroll-mt-4"><Fold title="Suggested switches" hash="switches" line={ideasLine(ideas, ideaOn)} short={String(ideas.filter((i) => !ideaOn[i.kind]).length)}><SwitchIdeas projectId={p.id} ideas={ideas} on={ideaOn} canSet={canEdit} gate={gate} /></Fold></div>}
            {fitted.length > 0 && <div id="template" className="scroll-mt-4"><Fold title="From a template" hash="template" line={fittedLine(fitted)} short={String(fitted.length)}><TemplateChanges items={fitted} /></Fold></div>}
            {memory && <div id="memory" className="scroll-mt-4"><Fold title="Business memory" hash="memory" line={memory.length ? memory.map((m) => `${m.label}: ${m.value}`).join(" · ") : "Nothing yet"} short={String(memory.length)}><BusinessMemory lines={memory} /></Fold></div>}
            {pots && <div id="pots" className="scroll-mt-4"><Fold title="Budget pots" hash="pots" line={potsLine(pots)} short={String(pots.pots.length)}><Pots projectId={p.id} read={pots} canSet={canEdit} isOwner={actor.role === "owner"} gate={gate} tz={tz} /></Fold></div>}
            {rules && <div id="rules" className="scroll-mt-4"><Fold title="Rules" hash="rules" line={rulesLine(rules)} short={String(rules.rules.filter((r) => r.active).length)}><Rules projectId={p.id} read={rules} canSet={canEdit} isOwner={actor.role === "owner"} gate={gate} tz={tz} fields={fields} restPot={pots?.pots.find((x) => x.planId === null) ?? null}
              checks={{ host: watch?.site?.host ?? null, ai: watch?.brand ? { on: !!watch.brand.next, credits: watch.brand.credits } : null, site: watch?.site ? { on: !!watch.site.next } : null }} /></Fold></div>}
            {activity && <div id="activity" className="scroll-mt-4"><Fold title="Activity" line={activity.rows[0] ? `${activity.rows[0].says}${activity.rows[0].about ? ` · ${activity.rows[0].about}` : ""} · ${fmtDate(activity.rows[0].at, tz)}` : "Nothing yet"} open={!!logAfter}><Activity code={p.code} rows={activity.rows} older={activity.older} paged={!!logAfter} tz={tz} /></Fold></div>}
            <ProjectFacts p={p} tz={tz} gate={gate} insights={insights} taken={taken} plan={planNowAll} now={counts} offers={market.offers} sold={sold} />
          </section>
        </div>
      </div>
      {canEdit && <AskBar />}
      {canEdit && <ProjectStudio p={p} asks={nextAsks(p.jobs, now, planNow)} thread={chat ?? { id: null, turns: [], proposals: {} }} running={!!chat?.id && isRunning(chat.id)} chat={chatProps} />}
    </div>
  );
}
