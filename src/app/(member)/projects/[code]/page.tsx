import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { projectByCode, takenBy } from "@/modules/projects/queries";
import { conversation, projectThreads } from "@/modules/agent/queries";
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
import { Order } from "@/modules/projects/ui/Order";
import { MapSection } from "@/modules/projects/ui/MapSection";
import { ProjectStudio, ProjectFacts } from "@/modules/projects/ui/ProjectPanel";
import { RunProject } from "@/modules/projects/ui/RunProject";
import { AiResults } from "@/modules/projects/ui/AiResults";
import { runPlan } from "@/modules/projects/ui/map-model";
import { sttConfigured } from "@/core/ports/stt";
import { cookies } from "next/headers";
import { modelChoices, pickModel, MODEL_COOKIE } from "@/core/engine/models";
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
  return c && { id: c.id, turns: c.turns.map((u) => ({ id: u.id, role: u.role, body: u.body, parts: u.parts })), proposals: Object.fromEntries(Object.entries(c.proposals).map(([k, v]) => [k, { state: v.state, says: v.says, href: v.href }])) };
}

export default async function Project({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ view?: string | string[] }> }) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/projects/${code}`);
  const p = await projectView(code, actor);
  if (!p) notFound();
  const tz = actor.settings;
  const candidates = p.isOwner && actor.companyId ? (await postedBy(actor.companyId)).filter((j) => !p.jobs.some((x) => x.id === j.id) && ["open", "accepted", "delivered"].includes(j.state)) : [];
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const mine = p.isOwner && actor.companyId ? actor.companyId : null;
  const [brief, insights, ws, members, score, plan, docs, readPrice, overview, taken, chat] = await Promise.all([
    briefOf(p, p.isOwner), p.isOwner ? projectInsightsOf(p.id) : null, p.isOwner ? workspaceOf(p.id, actor) : [],
    mine ? membersOf(mine) : [], ownerScore(p.company_id, actor), mine ? premiumOf(mine) : null,
    projectDocuments(p.isOwner ? p.id : null), mine ? documentReadPrice(mine) : 0, overviewOf(p.id, p.company_id, p.jobs.map((j) => j.id), actor, p.isOwner),
    takenBy(p.jobs.map((j) => j.id), p.company_id, actor), p.isOwner ? projectChat(p.id, actor) : null,
  ]);
  const gate = sayOnce(canAct);
  // the project's Studio is the Studio's own chat: its model choice, prices and gate (user 2026-11-26)
  const [jar, q, ownPays] = canAct.ok && p.isOwner && actor.companyId ? await Promise.all([cookies(), quote(actor.companyId), ownKeyInUse(actor.companyId)]) : [null, null, false];
  const chatProps = { models: { choices: ownPays ? [] : modelChoices(), picked: pickModel(jar?.get(MODEL_COOKIE)?.value)?.id ?? "" }, cost: { turn: q?.credits ?? 0, doc: q?.doc ?? 0, cut: q?.cut ?? 0 }, gate: canAct.ok ? { ok: true as const } : { ok: false as const, why: canAct.why } };
  // eslint-disable-next-line react-hooks/purity -- the days left on each step are a snapshot of the moment the page was rendered
  const now = Date.now();
  const canEdit = p.isOwner && canAct.ok;
  const fields = canEdit ? (await allFields()).filter((f) => f.open).map((f) => ({ id: f.id, name: f.name })) : [];
  // the plan's own bricks are the owner's; the run is real now, so no sample bricks stand in for it
  const nodes = mapOf(p, ws, tz, { samples: false });
  // a plan with nothing left to make, post or price has no run to show
  const runs = ws.map((w) => ({ w, bricks: w.bricks ?? [...w.done, ...w.market] })).filter(({ bricks }) => { const r = runPlan(bricks); return r.start.length + r.running.length + r.post.length + r.held.length + r.unpriced.length > 0; });
  // the plan's state for the Studio's suggestions: what is unposted, Pantara AI's to make, ready to post, unpriced
  const planNow = ws.reduce((a, w) => { const bricks = w.bricks ?? [...w.done, ...w.market]; const r = runPlan(bricks); return { bricks: a.bricks + bricks.filter((b) => !b.postedJobId).length, ai: a.ai + r.start.length, post: a.post + r.post.length, unpriced: a.unpriced + r.unpriced.length }; }, { bricks: 0, ai: 0, post: 0, unpriced: 0 });
  const site = brief.references.find((l) => /^https?:\/\//.test(l)) ?? null; // the project's first reference link is the site a scan reads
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
    <div className={`grid gap-5 pt-2 w-full items-start ${canEdit ? "lg:grid-cols-[minmax(0,1fr)_var(--studio-w,clamp(320px,28vw,400px))] lg:transition-[grid-template-columns] lg:duration-300 lg:ease-out motion-reduce:transition-none" : ""}`}>{/* the Studio starts at the top beside the head, after the run on a phone (user 2026-11-26) */}
      <div className="contents lg:grid gap-5 min-w-0 lg:col-start-1 lg:row-start-1">
        <ProjectHead p={p} score={score} span={projectSpan(p.jobs, now)} tz={tz} edit={edit} canAsk={canEdit} aiWorking={nodes.some((n) => n.ai?.state === "running")} market={market} />
        <Invitation p={p} gate={gate} />
        {runs.map(({ w, bricks }) => <RunProject key={w.planId} planId={w.planId} bricks={bricks} canEdit={canEdit} />)}
        <div className="grid gap-5 min-w-0 max-lg:order-2">
          <MapSection p={p} nodes={nodes} ws={ws} gate={canAct} listGate={gate} canEdit={canEdit} candidates={candidates} fields={fields} tz={tz} now={now} view={sp.view === "list" ? "list" : "map"} />
          <AiResults ws={ws} canEdit={canEdit} />
          <ProjectFacts p={p} tz={tz} gate={gate} insights={insights} taken={taken} />
        </div>
      </div>
      {canEdit && <ProjectStudio p={p} asks={nextAsks(p.jobs, now, planNow)} thread={chat ?? { id: null, turns: [], proposals: {} }} chat={chatProps} />}
    </div>
  );
}
