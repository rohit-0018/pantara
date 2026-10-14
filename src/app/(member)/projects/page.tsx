import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { allowed } from "@/core/authz";
import { projectsOf, invitationsFor } from "@/modules/projects/queries";
import { postedBy } from "@/modules/jobs/queries";
import { Room, Display, Lead, Card, Meta, Mono, Pill, Field, Input, Textarea } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { createProjectAction, respondProjectAction } from "@/app/_actions/projects";

export const metadata = { title: "Projects" };

export default async function Projects() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/projects");
  if (!actor.companyId) redirect("/settings");
  const [mine, invites, jobs] = await Promise.all([projectsOf(actor.companyId), invitationsFor(actor.companyId), postedBy(actor.companyId)]);
  const free = jobs.filter((j) => ["open", "accepted", "delivered"].includes(j.state));
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <div className="grid gap-5 pt-2">
      <Room><Display>Projects</Display><Lead className="mt-2">Several jobs with an order between them. Which are blocked, open or done is read from the jobs.</Lead></Room>
      {invites.filter((i) => i.state === "invited").length > 0 && (
        <Room tone="soft"><Meta>You are invited</Meta><div className="grid gap-2 mt-3">{invites.filter((i) => i.state === "invited").map((i) => (
          <Card key={i.id} tone="paper" className="py-3 flex items-center justify-between gap-3 flex-wrap text-[13.5px]"><div><b>{i.title}</b> by {i.owner_name} · your part: {i.part}</div><div className="flex gap-2"><ActForm gate={canAct} action={respondProjectAction} submit="Join" tone="dark"><input type="hidden" name="projectId" value={i.id} /><input type="hidden" name="decision" value="join" /></ActForm><ActForm gate={canAct} action={respondProjectAction} submit="Decline" tone="line"><input type="hidden" name="projectId" value={i.id} /><input type="hidden" name="decision" value="decline" /></ActForm></div></Card>
        ))}</div></Room>
      )}
      {mine.length === 0 ? <EmptyState title="No projects yet" what="Make one from jobs you posted, or let the Studio cut an objective into a project for you." next={{ label: "Open the Studio", href: "/studio" }} /> : (
        <Room><Meta>Yours · {mine.length}</Meta><div className="grid gap-2 mt-3">{mine.map((p) => <Link key={p.id} href={`/projects/${p.code}`} className="block"><Card tone="sunk" className="py-3 text-[13.5px]"><Mono>{p.code}</Mono> · <b>{p.title}</b> · {Number(p.n ?? 0)} job{Number(p.n ?? 0) === 1 ? "" : "s"}</Card></Link>)}</div></Room>
      )}
      <Room>
        <Meta>Make a project</Meta>
        <ActForm gate={canAct} action={createProjectAction} submit="Make it" tone="dark" className="mt-3 grid gap-3 max-w-[640px]">
          <Field label="Title"><Input name="title" required maxLength={160} /></Field>
          <Field label="Objective (optional)"><Textarea name="objective" rows={2} maxLength={4000} /></Field>
          {free.length > 0 && <div><Meta>Jobs to include, in order</Meta><div className="grid gap-1 mt-2 text-[13px]">{free.map((j) => <label key={j.id} className="flex gap-2"><input type="checkbox" name="jobIds" value={j.id} /><Mono>{j.code}</Mono> {j.title} <Pill>{STATE_LABEL[j.state] ?? j.state}</Pill></label>)}</div></div>}
        </ActForm>
      </Room>
    </div>
  );
}
