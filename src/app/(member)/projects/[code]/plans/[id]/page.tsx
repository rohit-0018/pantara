import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { headline } from "@/core/text";
import { WhyNot } from "@/ui/WhyNot";
import { projectView } from "@/modules/projects/project-queries";
import { workspaceOf } from "@/modules/projects/workspace-queries";
import { potsOf } from "@/modules/projects/pot-queries";
import { plansMetaOf, holdsOfJobs } from "@/modules/projects/plans-queries";
import { planCard, brickDone } from "@/modules/projects/plans-map";
import { mapOf } from "@/modules/projects/map-of";
import { planFigures, nowOf } from "@/modules/projects/plan-figures";
import { MapSection } from "@/modules/projects/ui/MapSection";
import { RunProject } from "@/modules/projects/ui/RunProject";
import { MadeHere } from "@/modules/projects/ui/MadeHere";
import { PlanHead, PlanTimeline, brickLines } from "@/modules/projects/ui/PlanPage";
import { BrickRoutes } from "@/modules/projects/ui/BrickRoutes";
import { allFields } from "@/modules/companies/queries";
import { mySocieties } from "@/modules/societies/queries";
import { jobCards, brickLooks } from "../../cards";
import { sharesOf, shareKey } from "@/modules/outcomes/share-queries";
import { ShareResult } from "@/modules/outcomes/ui/ShareResult";
import { helpersForProject } from "@/modules/synergy/queries";
import { Helpers } from "@/modules/synergy/ui/Helpers";
import { Fold } from "@/modules/projects/ui/Fold";
import { AiResults } from "@/modules/projects/ui/AiResults";
import { OPEN_WORK } from "@/modules/agent/ui/useWorkLive";

export async function generateMetadata(): Promise<Metadata> { return { title: "Plan" }; }

// One plan's page (Checklist 52, 37.1): the plan's goal, success measure, pot and timeline, then its run and its brick map, which used to
// sit on the project page for every plan at once. The project's own company only.
export default async function PlanPage({ params, searchParams }: { params: Promise<{ code: string; id: string }>; searchParams: Promise<{ view?: string | string[] }> }) {
  const [{ code, id }, sp] = await Promise.all([params, searchParams]);
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/projects/${code}/plans/${id}`);
  const p = await projectView(code, actor);
  if (!p || !p.isOwner) notFound();
  const [all, metas, pots] = await Promise.all([workspaceOf(p.id, actor), plansMetaOf(p.id, actor), potsOf(p.id, actor)]);
  const w = all.find((x) => x.planId === id);
  const meta = metas.find((m) => m.id === id);
  if (!w || !meta) notFound();
  const ws = [w];
  const pieces = (w.bricks ?? [...w.done, ...w.market]).filter((b) => b.ai?.work).length;
  const bricks = w.bricks ?? [...w.done, ...w.market];
  const jobIds = new Set(bricks.flatMap((b) => (b.postedJobId ? [b.postedJobId] : [])));
  const pp = { ...p, jobs: p.jobs.filter((j) => jobIds.has(j.id)) };
  const canAct = allowed(actor, "company.act", null);
  const gate = sayOnce(canAct);
  const canEdit = canAct.ok;
  const tz = actor.settings;
  // eslint-disable-next-line react-hooks/purity -- the days left on each step are a snapshot of the moment the page was rendered
  const now = Date.now();
  const [cards, holds, fields, rooms, helpers] = await Promise.all([
    jobCards(pp, actor),
    holdsOfJobs([...jobIds], actor),
    canEdit ? allFields().then((f) => f.filter((x) => x.open).map((x) => ({ id: x.id, name: x.name }))) : [],
    canEdit && actor.companyId ? mySocieties(actor.companyId).then((r) => r.map((x) => ({ id: x.id, name: x.name }))) : [],
    helpersForProject(actor, p.id, id), // people the owner knows who could do this plan's pieces (Checklist 93.3)
  ]);
  const takers = new Map<string, string>();
  for (const j of pp.jobs) if (j.holder_name) takers.set(j.id, j.holder_name);
  const pot = pots?.pots.find((x) => x.planId === id) ?? null;
  const plansDone = new Set(all.filter((x) => { const b = x.bricks ?? [...x.done, ...x.market]; return b.length > 0 && b.every(brickDone); }).map((x) => x.planId));
  const card = planCard(meta, bricks, { dues: w.dues ?? {}, takers, pot: pot && { name: pot.name, currency: pot.currency, figures: pot.figures }, titleOf: (o) => headline(o, 120), plansDone, now: new Date(now) });
  const lines = brickLines(bricks, { dues: w.dues ?? {}, holds: new Map(holds.map((h) => [h.job_id, h.state])), takers, checks: cards.checks as Record<string, { met: boolean }[]>, now: new Date(now) });
  const nodes = mapOf(pp, ws, tz, { samples: false });
  const figures = planFigures(ws, pp.jobs, pp.jobs.filter((j) => j.state === "delivered"));
  const counts = nowOf(pp, figures, 0, 0);
  const others = metas.filter((m) => m.id !== id).map((m) => ({ id: m.id, goal: m.title ?? headline(m.objective, 120) }));
  return (
    <div className="grid gap-5 pt-2 w-full min-w-0">
      <PlanHead meta={meta} card={card} code={p.code} plans={others} canEdit={canEdit} gate={gate()} tz={tz} isOwner={actor.role === "owner"} />
      {/* a finished milestone can be shared by a link back to Pantara (Checklist Part 5 item 74); private until the owner shares it */}
      {card.status === "done" && <ShareResult kind="milestone" subject={id} shareId={(await sharesOf(actor.companyId)).get(shareKey("milestone", id)) ?? null} gate={allowed(actor, "company.share", null)} what="This milestone" />}
      {!canAct.ok && <WhyNot why={canAct.why} />}
      <MadeHere ws={ws} canEdit={canEdit} />
      {/* Open on a made piece opens it here, with Download and Run again: the plan has its own page since design/51, and the list was left on
          the project page, so Open on a plan page did nothing (live check 2026-12-18) */}
      {pieces > 0 && <Fold title="Pantara AI results" line={`${pieces} ${pieces === 1 ? "piece" : "pieces"} · open, download or run again`} short={String(pieces)} openOn={OPEN_WORK}><AiResults ws={ws} canEdit={canEdit} /></Fold>}
      <div id="run" className="scroll-mt-4"><RunProject planId={w.planId} at={w.at} dues={w.dues} locks={w.locks} bricks={bricks} canEdit={canEdit} openable rooms={rooms} /></div>
      <PlanTimeline lines={lines} tz={tz} code={p.code} planId={id} />
      <BrickRoutes bricks={bricks.filter((b) => !b.optional)} planId={w.planId} canEdit={canEdit} />
      {helpers.length > 0 && <section id="known" className="scroll-mt-4 grid gap-2 min-w-0"><h2 className="font-display font-[800] text-[18px] tracking-[-0.02em]">People you know who could do it</h2><Helpers rows={helpers} gate={gate()} /></section>}
      <div id="bricks" className="scroll-mt-4 grid gap-3 min-w-0">
        <MapSection p={pp} nodes={nodes} ws={ws} gate={canAct} listGate={gate} canEdit={canEdit} candidates={[]} fields={fields} tz={tz} now={now} view={sp.view === "list" ? "list" : "map"} looks={brickLooks(ws, cards.looks)} checks={cards.checks} counts={counts} />
      </div>
    </div>
  );
}
