import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { projectBoard } from "@/modules/projects/project-queries";
import { postedBy } from "@/modules/jobs/queries";
import { BlockCard } from "@/modules/projects/ui/BlockCard";
import { Faced } from "@/ui/FaceName";
import { Field, Input, ButtonLink } from "@/ui/prim";
import { PRoom, Label, Fig, Band, H, StateMark } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { createProjectAction, respondProjectAction } from "@/app/_actions/projects";
import { NightRoom } from "@/ui/NightRoom";

export const metadata = { title: "Projects" };

export default async function Projects() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/projects");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Projects" />;
  const [b, jobs] = await Promise.all([projectBoard(actor.companyId, actor), postedBy(actor.companyId)]);
  const free = jobs.filter((j) => ["open", "accepted", "delivered"].includes(j.state));
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const grid = "grid gap-3.5 md:grid-cols-2 xl:grid-cols-3";
  const none = b.yours.length + b.theirs.length === 0;
  // the page walks in (design/11 motion): the door, then each band's cards, the first dozen staggered; travel only
  let k = 0;
  const step = () => ({ "--delay": `${120 + Math.min(k++, 12) * 30}ms` } as React.CSSProperties);
  return (
    <div className="grid gap-9 pt-2">
      <NightRoom />
      {/* the dark counter (hamilton/uiexperiment): no `lit` — the pointer-following glow is gone everywhere — and the figures keep
          to the right where a counter keeps its till */}
      <PRoom tone="dark" className="arrive grid gap-7">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="grid gap-2.5 max-w-[56ch]">
            <div className="flex items-center gap-2.5">
              <span aria-hidden className="w-7 h-7 rounded-[8px] bg-brand grid place-items-center"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#1b1420" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="7" height="7" rx="1.5" /><rect x="14" y="13" width="7" height="7" rx="1.5" /><path d="M10 7.5h7v5.5" /></svg></span>
              <Label className="tracking-[0.18em]">Projects</Label>
            </div>
            <h1 className="font-display font-[800] text-[30px] md:text-[40px] leading-[0.95] tracking-[-0.04em] [text-wrap:balance]">Every project you are in</h1>
            <p className="text-[14.5px] md:text-[15.5px] leading-[1.5] max-w-[52ch]">A project is several jobs that run in order: a job waits until the one before it is confirmed. Make one from jobs you posted, or let the Studio cut a goal into one.</p>
            {canAct.ok && <div className="flex gap-2 flex-wrap pt-1"><ButtonLink href="#make" plain>Make a project</ButtonLink><ButtonLink href="/studio" tone="dark" className="border border-oline">Open the Studio</ButtonLink></div>}{/* a viewer is not offered doors that refuse; the form below says why */}
          </div>
          <div className="flex gap-8 md:gap-12 flex-wrap">
            <Fig size={44} value={b.figures.projects} label={b.figures.projects === 1 ? "project you run or joined" : "projects you run or joined"} />
            <Fig value={b.figures.jobs} label="jobs across them" />
            <Fig value={b.figures.blocked} label="waiting on an earlier job" />
            <Fig value={b.figures.done} label="closed" />
          </div>
        </div>
      </PRoom>
      {b.invites.length > 0 && (
        <div className="arrive" style={{ "--delay": "60ms" } as React.CSSProperties}>
        <Band title="You are invited" count={b.invites.length} sub="A company asked you to take a part in its project.">
          <div className="grid gap-3 md:grid-cols-2">{b.invites.map((i) => (
            <div key={i.id} className="rounded-[20px] bg-brand-soft p-5 grid gap-3 text-[13.5px]">
              <div><b>{i.title}</b> by <Faced face={i.owner_face}>{i.owner_name}</Faced> · your part: {i.part}</div>
              <div className="flex gap-2"><ActForm gate={canAct} action={respondProjectAction} submit="Join" tone="dark"><input type="hidden" name="projectId" value={i.id} /><input type="hidden" name="decision" value="join" /></ActForm><ActForm gate={canAct} action={respondProjectAction} submit="Decline" tone="line"><input type="hidden" name="projectId" value={i.id} /><input type="hidden" name="decision" value="decline" /></ActForm></div>
            </div>
          ))}</div>
        </Band>
        </div>
      )}
      {b.yours.length + b.theirs.length === 0 ? <EmptyState title="No projects yet" what="Make one from jobs you posted, or let the Studio cut an objective into a project for you." next={{ label: "Open the Studio", href: "/studio" }} /> : (
        <>
          {/* each card from its wrapper (house hover grammar): the wrapper's box never moves, the block inside lifts and rings */}
          {b.yours.length > 0 && <Band title="Yours" count={b.yours.length} sub="Projects you run.">
            <div className={grid}>{b.yours.map((p) => <div key={p.id} className="mk-cardwrap arrive grid min-w-0" style={step()}><BlockCard b={p} /></div>)}</div>
          </Band>}
          {b.theirs.length > 0 && <Band title="You are in" count={b.theirs.length} sub="Projects another company runs, where you took a part or hold a step.">
            <div className={grid}>{b.theirs.map((p) => <div key={p.id} className="mk-cardwrap arrive grid min-w-0" style={step()}><BlockCard b={p} /></div>)}</div>
          </Band>}
        </>
      )}
      {/* folded behind the hero's button (it was always open at the foot of the page); open from the start when there is nothing else */}
      <section id="make" className={`${none ? "grid" : "hidden target:grid"} gap-3.5 scroll-mt-20`}>
        <H right={!none && <a href="#" className="text-[13px] font-semibold text-ink-2 underline">Close</a>}>Make a project</H>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start">
          <div className="rounded-[20px] bg-surface p-5 md:p-6">
            <ActForm gate={canAct} action={createProjectAction} submit="Make it" tone="dark" className="grid gap-4">
              <div className="grid md:grid-cols-2 gap-4"><Field label="Title"><Input name="title" required maxLength={160} /></Field><Field label="Objective (optional)"><Input name="objective" maxLength={4000} /></Field></div>
              {free.length > 0 ? (
                <fieldset className="grid gap-2">
                  <legend className="mb-2"><Label>Jobs to include, in order</Label></legend>
                  <div className="grid sm:grid-cols-2 gap-1.5">{free.map((j) => (
                    <label key={j.id} className="flex gap-2.5 items-start rounded-[14px] bg-sunk px-3 py-2.5 text-[13px] cursor-pointer has-[:checked]:bg-brand-soft has-[:checked]:ring-2 has-[:checked]:ring-brand min-w-0">
                      <input type="checkbox" name="jobIds" value={j.id} className="mt-0.5 shrink-0" />
                      <span className="grid gap-1 min-w-0"><span className="font-semibold leading-[1.3]">{j.title}</span><span className="flex items-center gap-2"><span className="font-mono text-[11.5px] text-ink-2 whitespace-nowrap">{j.code}</span><StateMark state={j.state} size="sm" /></span></span>
                    </label>
                  ))}</div>
                </fieldset>
              ) : <p className="text-[13px] text-ink-2">You have no open or running job to put in it yet; you can add jobs on the project&apos;s page once you post them.</p>}
            </ActForm>
          </div>
          <ol className="rounded-[20px] bg-sunk p-5 grid gap-3 text-[13px] leading-[1.45]">
            {["Name it and tick the jobs, in the order they run.", "On its page, say which job waits on which.", "Invite the companies that take each part.", "It closes when every job in it is confirmed."].map((t, i) => (
              <li key={t} className="grid grid-cols-[26px_1fr] gap-2 items-start"><span className="w-[26px] h-[26px] rounded-full bg-surface grid place-items-center font-display font-[800] text-[13px]">{i + 1}</span><span className="pt-0.5">{t}</span></li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
