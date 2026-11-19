import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { projectByCode } from "@/modules/projects/queries";
import { projectView } from "@/modules/projects/project-queries";
import { postedBy } from "@/modules/jobs/queries";
import { ProjectHead } from "@/modules/projects/ui/ProjectHead";
import { Order } from "@/modules/projects/ui/Order";
import { Jobs } from "@/modules/projects/ui/Jobs";
import { Rail, Invitation } from "@/modules/projects/ui/Rail";
import { ReorderForm } from "@/modules/projects/ui/ReorderForm";
import { PageTabs } from "@/ui/PageTabs";
import { Brief } from "@/modules/projects/ui/Brief";
import { ProjectDocuments } from "@/modules/projects/ui/ProjectDocuments";
import { projectDocuments, documentReadPrice } from "@/modules/projects/document-queries";
import { ProjectMap } from "@/modules/projects/ui/ProjectMap";
import { AiResults } from "@/modules/projects/ui/AiResults";
import { Overview } from "@/modules/projects/ui/Overview";
import { briefOf, projectInsightsOf, workspaceOf, overviewOf } from "@/modules/projects/workspace-queries";
import { membersOf } from "@/modules/companies/queries";
import { sttConfigured } from "@/core/ports/stt";
import { premiumOf } from "@/modules/premium/queries";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const actor = await viewer();
  const p = actor ? await projectByCode(code, actor) : null;
  return { title: p ? p.title : "Project" };
}
export default async function Project({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/projects/${code}`);
  const p = await projectView(code, actor);
  if (!p) notFound();
  const tz = actor.settings;
  const candidates = p.isOwner && actor.companyId ? (await postedBy(actor.companyId)).filter((j) => !p.jobs.some((x) => x.id === j.id) && ["open", "accepted", "delivered"].includes(j.state)) : [];
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const [brief, insights, ws, members, plan, docs, readPrice, overview] = await Promise.all([briefOf(p, p.isOwner), projectInsightsOf(p.isOwner ? p.id : null), p.isOwner ? workspaceOf(p.id, actor) : [], p.isOwner && actor.companyId ? membersOf(actor.companyId) : [], p.isOwner && actor.companyId ? premiumOf(actor.companyId) : null, projectDocuments(p.isOwner ? p.id : null), actor.companyId ? documentReadPrice(actor.companyId) : 0, overviewOf(p.id, p.company_id, p.jobs.map((j) => j.id), actor, p.isOwner)]);
  const site = brief.references.find((l) => /^https?:\/\//.test(l)) ?? null; // the project's first reference link is the site a scan reads
  const gate = sayOnce(canAct);
  // eslint-disable-next-line react-hooks/purity -- the days left on each step are a snapshot of the moment the page was rendered
  const now = Date.now(); // the viewer reads the reason once on this page
  const canEdit = p.isOwner && canAct.ok;
  const planned = ws.length > 0;
  const unposted = ws.flatMap((w) => w.bricks ?? [...w.done, ...w.market]).filter((b) => !b.postedJobId).length;
  const map = planned ? (
    <>
      {ws.map((w) => <ProjectMap key={w.planId} w={w} canEdit={canEdit} />)}
      <AiResults ws={ws} canEdit={canEdit} />
    </>
  ) : p.jobs.length > 1 ? <Order p={p} reorder={canEdit ? <ReorderForm p={p} /> : undefined} /> : (
    <p className="rounded-[18px] border border-dashed border-line bg-surface p-6 text-[13.5px] text-ink-2">The map draws itself once the project has two jobs or more.</p>
  );
  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "map", label: "Map & run", hint: "The jobs in the order they happen; run them from here" },
    { id: "jobs", label: "Jobs", count: p.jobs.length + unposted },
    ...(p.isOwner ? [{ id: "documents", label: "Documents", count: docs.length }] : []),
  ];
  return (
    <div className="grid gap-6 pt-2 w-full">
      <ProjectHead p={p} canAsk={canEdit} />
      <Invitation p={p} gate={gate} />
      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div className="min-w-0">
          <PageTabs key={p.code} label="Project" tabs={tabs} initial={planned ? "map" : "overview"} panels={{
            overview: (
              <>
                <Overview p={p} o={overview} insights={insights} ws={ws} seo={plan ? { included: !!plan.plan.features.seo_scan, site } : null} />
                <Brief projectId={p.id} brief={brief} canEdit={canEdit} serverDictation={sttConfigured()} members={members.filter((m) => m.person_id !== actor.personId).map((m) => ({ personId: m.person_id, name: m.name ?? m.email }))} />
              </>
            ),
            map,
            jobs: <Jobs p={p} ws={ws} gate={gate} tz={tz} candidates={candidates} now={now} canEdit={canEdit} />,
            documents: p.isOwner ? <ProjectDocuments projectId={p.id} docs={docs} canEdit={canAct.ok} gate={gate} price={readPrice} tz={tz} /> : null,
          }} />
        </div>
        <div className="order-first lg:order-none lg:sticky lg:top-[68px]"><Rail p={p} gate={gate} tz={tz} /></div>
      </div>
    </div>
  );
}
