import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { projectByCode } from "@/modules/projects/queries";
import { projectView } from "@/modules/projects/project-queries";
import { postedBy } from "@/modules/jobs/queries";
import { ProjectHero } from "@/modules/projects/ui/ProjectHero";
import { Order } from "@/modules/projects/ui/Order";
import { Steps } from "@/modules/projects/ui/Steps";
import { Invitation, Companies, Timeline } from "@/modules/projects/ui/Companies";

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
  const gate = sayOnce(canAct);
  // eslint-disable-next-line react-hooks/purity -- the days left on each step are a snapshot of the moment the page was rendered
  const now = Date.now(); // the viewer reads the reason once on this page
  return (
    <div className="grid gap-9 pt-2">
      <ProjectHero p={p} />
      <Invitation p={p} gate={gate} />
      <Order p={p} />
      <Steps p={p} gate={gate} tz={tz} candidates={candidates} now={now} />
      <div className="grid md:grid-cols-2 gap-6 items-start">
        <Companies p={p} gate={gate} />
        <Timeline p={p} tz={tz} />
      </div>
    </div>
  );
}
