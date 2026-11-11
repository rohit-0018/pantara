import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { projectByCode } from "@/modules/projects/queries";
import { projectView } from "@/modules/projects/project-queries";
import { postedBy } from "@/modules/jobs/queries";
import { ProjectHead, ProjectProgress } from "@/modules/projects/ui/ProjectHead";
import { Order } from "@/modules/projects/ui/Order";
import { Steps } from "@/modules/projects/ui/Steps";
import { Invitation, Companies, Timeline } from "@/modules/projects/ui/Companies";
import { Brief } from "@/modules/projects/ui/Brief";
import { ProjectDocuments } from "@/modules/projects/ui/ProjectDocuments";
import { projectDocuments, documentReadPrice } from "@/modules/projects/document-queries";
import { Workspace } from "@/modules/projects/ui/Workspace";
import { briefOf, projectInsightsOf, workspaceOf } from "@/modules/projects/workspace-queries";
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
  const [brief, insights, ws, members, plan, docs, readPrice] = await Promise.all([briefOf(p, p.isOwner), projectInsightsOf(p.isOwner ? p.id : null), p.isOwner ? workspaceOf(p.id, actor) : [], p.isOwner && actor.companyId ? membersOf(actor.companyId) : [], p.isOwner && actor.companyId ? premiumOf(actor.companyId) : null, projectDocuments(p.isOwner ? p.id : null), documentReadPrice()]);
  const site = brief.references.find((l) => /^https?:\/\//.test(l)) ?? null; // the project's first reference link is the site a scan reads
  const gate = sayOnce(canAct);
  // eslint-disable-next-line react-hooks/purity -- the days left on each step are a snapshot of the moment the page was rendered
  const now = Date.now(); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-8 pt-2 w-full">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-8 items-start">
        <div className="grid gap-8 min-w-0">
          <ProjectHead p={p} canAsk={p.isOwner && canAct.ok} />
          <Invitation p={p} gate={gate} />
          <Brief projectId={p.id} brief={brief} insights={insights} canEdit={p.isOwner && canAct.ok} serverDictation={sttConfigured()} seo={plan ? { included: !!plan.plan.features.seo_scan, site } : null} members={members.filter((m) => m.person_id !== actor.personId).map((m) => ({ personId: m.person_id, name: m.name ?? m.email }))} />
          {p.isOwner && <ProjectDocuments projectId={p.id} docs={docs} canEdit={canAct.ok} gate={gate} price={readPrice} tz={tz} />}
          <Workspace ws={ws} p={p} canEdit={p.isOwner && canAct.ok} tz={tz} />
          <Steps p={p} gate={gate} tz={tz} candidates={candidates} now={now} />
          <Order p={p} />
        </div>
        <aside aria-label="About this project" className="grid gap-6 lg:sticky lg:top-4">
          <ProjectProgress p={p} />
          <Companies p={p} gate={gate} />
          <Timeline p={p} tz={tz} />
        </aside>
      </div>
    </div>
  );
}
