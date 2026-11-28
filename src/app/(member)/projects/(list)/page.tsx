import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { projectBoard } from "@/modules/projects/project-queries";
import { postedBy } from "@/modules/jobs/queries";
import { ProjectsGrid } from "@/modules/projects/ui/ProjectsGrid";
import { fmt } from "@/core/money";
import { Faced } from "@/ui/FaceName";
import { BriefFields } from "@/modules/projects/ui/BriefFields";
import { workDomain } from "@/modules/projects/profile";
import { membersOf } from "@/modules/companies/queries";
import { sttConfigured } from "@/core/ports/stt";
import { Label, Band, H, StateMark } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { FileInput } from "@/ui/FileInput";
import { documentReadPrice } from "@/modules/projects/document-queries";
import { EmptyState } from "@/ui/EmptyState";
import { createProjectAction, respondProjectAction } from "@/app/_actions/projects";
import { studioThreads } from "@/modules/agent/queries";
import { log } from "@/core/log";
import { projectsInsightsOf } from "@/modules/projects/workspace-queries";
import { premiumOf } from "@/modules/premium/queries";
import { ProjectsPulse } from "@/modules/projects/ui/ProjectsPulse";

export const metadata = { title: "Projects" };

export default async function Projects() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/projects");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Projects" />;
  const [b, jobs, members, readPrice, threads] = await Promise.all([projectBoard(actor.companyId, actor), postedBy(actor.companyId), membersOf(actor.companyId), documentReadPrice(actor.companyId), studioThreads(actor).catch((e) => { log.error({ err: String(e) }, "projects: latest conversations failed"); return []; })]); // the side panel never takes the list down
  const [pulse, plan] = b.yours.length ? await Promise.all([projectsInsightsOf(actor.companyId), premiumOf(actor.companyId)]) : [null, null];
  const free = jobs.filter((j) => ["open", "accepted", "delivered"].includes(j.state));
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const none = b.yours.length + b.theirs.length === 0;
  const worth = (c: Record<string, bigint>) => Object.entries(c).filter(([, v]) => v > 0n).map(([cur, v]) => fmt(v, cur)).join(" + ");
  const cards = [...b.yours.map((p) => ({ ...p, theirs: false })), ...b.theirs.map((p) => ({ ...p, theirs: true }))].map((p) => ({
    id: p.id, code: p.code, title: p.title, total: p.total, done: p.done, blocked: p.blocked, mine: p.mine, unseen: p.unseen, worth: worth(p.cost), segments: p.segments,
    ...(p.plan && { plan: { toPost: p.plan.toPost, ai: p.plan.ai, planned: worth(p.plan.planned) } }),
    owner: p.owner_name ?? null, part: p.part ?? null, theirs: p.theirs }));
  return (
    <div className="grid gap-8 pt-2 w-full">
      {b.invites.length > 0 && (
        <div className="arrive" style={{ "--delay": "60ms" } as React.CSSProperties}>
        <Band title="You are invited" count={b.invites.length} sub="A company asked you to take a part in its project.">
          <div className="grid gap-3 md:grid-cols-2">{b.invites.map((i) => (
            <div key={i.id} className="rounded-[18px] border border-brand bg-brand-soft p-4 grid gap-3 text-[13.5px]">
              <div><b>{i.title}</b> by <Faced face={i.owner_face}>{i.owner_name}</Faced> · your part: {i.part}</div>
              <div className="flex gap-2"><ActForm gate={canAct} action={respondProjectAction} submit="Join" tone="dark"><input type="hidden" name="projectId" value={i.id} /><input type="hidden" name="decision" value="join" /></ActForm><ActForm gate={canAct} action={respondProjectAction} submit="Decline" tone="line"><input type="hidden" name="projectId" value={i.id} /><input type="hidden" name="decision" value="decline" /></ActForm></div>
            </div>
          ))}</div>
        </Band>
        </div>
      )}
      {none ? (
        <div className="grid gap-5">
          <h1 className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Projects</h1>
          <EmptyState title="No projects yet" what="A project is several jobs that run in order: a job waits until the one before it is confirmed. Make one from jobs you posted, or let the Studio cut a goal into one." next={{ label: "Open the Studio", href: "/studio?new=1" }} />
        </div>
      ) : <><ProjectsGrid cards={cards} canMake={canAct.ok} recent={threads.slice(0, 4).map((t) => ({ id: t.id, title: t.title?.replace(/^["“]+|["”]+$/g, "") || "A conversation" }))} />{pulse && pulse.posted > 0 && <ProjectsPulse insights={pulse} seo={!!plan?.plan.features.seo_scan} />}</>}
      {/* folded behind the hero's button (it was always open at the foot of the page); open from the start when there is nothing else */}
      <section id="make" className={`${none ? "grid" : "hidden target:grid"} gap-3.5 scroll-mt-20`}>
        <H right={!none && <a href="#" className="text-[13px] font-semibold text-ink-2 underline">Close</a>}>Make a project</H>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start">
          <div className="rounded-[20px] bg-surface p-5 md:p-6">
            <ActForm gate={canAct} action={createProjectAction} submit="Make it" tone="dark" className="grid gap-4">
              <BriefFields emailDomain={workDomain(actor.email)} members={members.filter((m) => m.person_id !== actor.personId).map((m) => ({ personId: m.person_id, name: m.name ?? m.email }))} serverDictation={sttConfigured()} />
              <div className="grid gap-1.5"><label className="grid gap-1.5"><span className="text-[13px] font-semibold">A document (optional)</span>
                <FileInput name="file" aria-describedby="make-doc-hint" accept="application/pdf,.pdf,text/plain,.txt,.md,.csv" /></label>
                <span id="make-doc-hint" className="text-[12px] text-ink-3">A business plan, accounts or a brief for the Studio to read. A PDF, up to 10 MB, is read for {readPrice ? `${readPrice} credits` : "nothing"}; a text file for nothing. Add more on the project.</span></div>
              {free.length > 0 ? (
                <fieldset className="grid gap-2">
                  <legend className="mb-2"><Label>Jobs to include, in order</Label></legend>
                  <div className="grid sm:grid-cols-2 gap-1.5">{free.map((j) => (
                    <label key={j.id} className="flex gap-2.5 items-start rounded-[14px] bg-sunk px-3 py-2.5 text-[13px] cursor-pointer has-[:checked]:bg-brand-soft has-[:checked]:ring-2 has-[:checked]:ring-brand min-w-0">
                      <input type="checkbox" name="jobIds" value={j.id} className="mt-0.5 shrink-0" />
                      <span className="grid gap-1 min-w-0"><span className="font-semibold leading-[1.3] break-words">{j.title}</span><span className="flex items-center gap-2"><StateMark state={j.state} size="sm" /></span></span>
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
