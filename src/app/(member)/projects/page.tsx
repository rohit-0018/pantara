import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { projectBoard } from "@/modules/projects/project-queries";
import { postedBy } from "@/modules/jobs/queries";
import { BlockCard } from "@/modules/projects/ui/BlockCard";
import { Field, Input, Textarea, ButtonLink } from "@/ui/prim";
import { PRoom, Label, Fig, Band, H, StateMark } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { createProjectAction, respondProjectAction } from "@/app/_actions/projects";

export const metadata = { title: "Projects" };

export default async function Projects() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/projects");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Projects" />;
  const [b, jobs] = await Promise.all([projectBoard(actor.companyId), postedBy(actor.companyId)]);
  const free = jobs.filter((j) => ["open", "accepted", "delivered"].includes(j.state));
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const grid = "grid gap-3.5 md:grid-cols-2 xl:grid-cols-3";
  return (
    <div className="grid gap-9 pt-2">
      <PRoom tone="dark" lit className="grid gap-7">
        <div className="grid gap-3 max-w-[640px]">
          <Label tone="var(--color-oink-2)" className="tracking-[0.18em]">Projects</Label>
          <h1 className="font-display font-[800] text-[32px] md:text-[48px] leading-[0.95] tracking-[-0.04em]">Every project you are in</h1>
          <p className="text-[15px] leading-[1.5] text-oink-2">Several jobs with an order between them. Each one shows whether it is blocked, open or done.</p>
          <div className="flex gap-2 flex-wrap pt-1"><ButtonLink href="#make">Make a project</ButtonLink><ButtonLink href="/studio" tone="dark" className="border border-oline">Open the Studio</ButtonLink></div>
        </div>
        <div className="flex gap-8 md:gap-12 flex-wrap">
          <Fig value={b.figures.projects} label={b.figures.projects === 1 ? "project you run or joined" : "projects you run or joined"} />
          <Fig value={b.figures.jobs} label="jobs across them" />
          <Fig value={b.figures.blocked} label="waiting on an earlier job" />
          <Fig value={b.figures.done} label="closed" />
        </div>
      </PRoom>
      {b.invites.length > 0 && (
        <Band title="You are invited" count={b.invites.length} sub="A company asked you to take a part in its project.">
          <div className="grid gap-3 md:grid-cols-2">{b.invites.map((i) => (
            <div key={i.id} className="rounded-[20px] bg-brand-soft p-5 grid gap-3 text-[13.5px]">
              <div><b>{i.title}</b> by {i.owner_name} · your part: {i.part}</div>
              <div className="flex gap-2"><ActForm gate={canAct} action={respondProjectAction} submit="Join" tone="dark"><input type="hidden" name="projectId" value={i.id} /><input type="hidden" name="decision" value="join" /></ActForm><ActForm gate={canAct} action={respondProjectAction} submit="Decline" tone="line"><input type="hidden" name="projectId" value={i.id} /><input type="hidden" name="decision" value="decline" /></ActForm></div>
            </div>
          ))}</div>
        </Band>
      )}
      {b.yours.length + b.theirs.length === 0 ? <EmptyState title="No projects yet" what="Make one from jobs you posted, or let the Studio cut an objective into a project for you." next={{ label: "Open the Studio", href: "/studio" }} /> : (
        <>
          {b.yours.length > 0 && <Band title="Yours" count={b.yours.length} sub="Projects you run.">
            <div className={grid}>{b.yours.map((p) => <BlockCard key={p.id} b={p} />)}</div>
          </Band>}
          {b.theirs.length > 0 && <Band title="You are in" count={b.theirs.length} sub="Projects another company runs, where you took a part.">
            <div className={grid}>{b.theirs.map((p) => <BlockCard key={p.id} b={p} />)}</div>
          </Band>}
        </>
      )}
      <section id="make" className="grid gap-3.5 scroll-mt-20">
        <H sub="Pick the jobs in the order they run; you can set what waits on what on the project's page.">Make a project</H>
        <div className="rounded-[20px] bg-surface p-6">
          <ActForm gate={canAct} action={createProjectAction} submit="Make it" tone="dark" className="grid gap-3 max-w-[640px]">
            <Field label="Title"><Input name="title" required maxLength={160} /></Field>
            <Field label="Objective (optional)"><Textarea name="objective" rows={2} maxLength={4000} /></Field>
            {free.length > 0 && <div><Label>Jobs to include, in order</Label><div className="grid gap-1.5 mt-2 text-[13px]">{free.map((j) => <label key={j.id} className="flex gap-2 items-center flex-wrap"><input type="checkbox" name="jobIds" value={j.id} /><span className="font-mono text-[12px] text-ink-2">{j.code}</span> {j.title} <StateMark state={j.state} size="sm" /></label>)}</div></div>}
          </ActForm>
        </div>
      </section>
    </div>
  );
}
