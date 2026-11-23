import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { projectByCode } from "@/modules/projects/queries";
import { projectView, ownerScore } from "@/modules/projects/project-queries";
import { postedBy } from "@/modules/jobs/queries";
import { briefOf, projectInsightsOf, workspaceOf } from "@/modules/projects/workspace-queries";
import { membersOf } from "@/modules/companies/queries";
import { mapOf } from "@/modules/projects/map-of";
import { projectSpan, nextAsks } from "@/modules/projects/glance";
import { ProjectHead } from "@/modules/projects/ui/ProjectHead";
import { Invitation } from "@/modules/projects/ui/Companies";
import { Brief } from "@/modules/projects/ui/Brief";
import { Order } from "@/modules/projects/ui/Order";
import { MapSection } from "@/modules/projects/ui/MapSection";
import { ProjectPanel } from "@/modules/projects/ui/ProjectPanel";
import { RunProvider } from "@/modules/projects/ui/run-context";
import { StickySide } from "@/modules/projects/ui/StickySide";
import { sttConfigured } from "@/core/ports/stt";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const actor = await viewer();
  const p = actor ? await projectByCode(code, actor) : null;
  return { title: p ? p.title : "Project" };
}

// One project page (Kirill, 2026-11-22): the head, the map as the main view with the run over it, and the project's context beside it.
export default async function Project({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ view?: string | string[] }> }) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/projects/${code}`);
  const p = await projectView(code, actor);
  if (!p) notFound();
  const tz = actor.settings;
  const candidates = p.isOwner && actor.companyId ? (await postedBy(actor.companyId)).filter((j) => !p.jobs.some((x) => x.id === j.id) && ["open", "accepted", "delivered"].includes(j.state)) : [];
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const [brief, insights, ws, members, score] = await Promise.all([
    briefOf(p, p.isOwner), p.isOwner ? projectInsightsOf(p.id) : null, p.isOwner ? workspaceOf(p.id, actor) : [],
    p.isOwner && actor.companyId ? membersOf(actor.companyId) : [], ownerScore(p.company_id, actor),
  ]);
  const gate = sayOnce(canAct);
  // eslint-disable-next-line react-hooks/purity -- the days left on each step are a snapshot of the moment the page was rendered
  const now = Date.now();
  const canEdit = p.isOwner && canAct.ok;
  // the plan's own bricks are the owner's; two marked samples stand in where the plan has none of Pantara AI's, so the run can be seen
  const nodes = mapOf(p, ws, tz, { samples: p.isOwner });
  const made = nodes.filter((n) => n.ai?.state === "done" && !n.sample).map((n) => ({ id: n.id, title: n.title, href: n.ai!.href }));
  const edit = (
    <>
      <Brief projectId={p.id} objective={p.objective} brief={brief} canEdit={canEdit} serverDictation={sttConfigured()} members={members.filter((m) => m.person_id !== actor.personId).map((m) => ({ personId: m.person_id, name: m.name ?? m.email }))} />
      {canEdit && <Order p={p} />}
    </>
  );
  return (
    <div className="grid gap-5 pt-2 w-full">
      <ProjectHead p={p} score={score} span={projectSpan(p.jobs, now)} tz={tz} edit={edit} canEdit={canEdit} aiWorking={nodes.some((n) => n.ai?.state === "running")} />
      <Invitation p={p} gate={gate} />
      <RunProvider nodes={nodes.map((n) => ({ id: n.id, title: n.title, href: n.ai?.href ?? n.href }))}>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
          <StickySide className="min-w-0 lg:sticky"><MapSection p={p} nodes={nodes} ws={ws} gate={canAct} listGate={gate} canEdit={canEdit} candidates={candidates} tz={tz} now={now} view={sp.view === "list" ? "list" : "map"} /></StickySide>
          <ProjectPanel p={p} tz={tz} gate={gate} insights={insights} canAsk={canEdit} asks={nextAsks(p.jobs, now)} made={made} />
        </div>
      </RunProvider>
    </div>
  );
}
