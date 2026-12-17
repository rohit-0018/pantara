import { redirect } from "next/navigation";
import { payBy } from "@/modules/studio/money";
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
import { stateHue } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import { H2, COUNT, CHIP, TILE, BOX } from "@/modules/projects/ui/look";
import "@/modules/projects/ui/list.css";
import { ActForm } from "@/ui/ActForm";
import { FileInput } from "@/ui/FileInput";
import { documentReadPrice } from "@/modules/projects/document-queries";
import { createProjectAction, respondProjectAction } from "@/app/_actions/projects";
import { studioThreads } from "@/modules/agent/queries";
import { log } from "@/core/log";
import { projectsInsightsOf } from "@/modules/projects/workspace-queries";
import { premiumOf } from "@/modules/premium/queries";
import { ProjectsPulse, showsPulse } from "@/modules/projects/ui/ProjectsPulse";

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
    id: p.id, code: p.code, title: p.title, total: p.total, done: p.done, blocked: p.blocked, mine: p.mine, unseen: p.unseen, worth: worth(p.plan ? payBy(p.plan.money) : p.cost) /* the project page's own total, fee in it (Checklist 28) */, segments: p.segments,
    ...(p.plan && { plan: { toPost: p.plan.toPost, capital: p.plan.capital, ai: p.plan.ai, planned: worth(p.plan.planned), yoursDone: p.plan.yoursDone, yours: p.plan.yours } }),
    owner: p.owner_name ?? null, part: p.part ?? null, theirs: p.theirs }));
  // a company's ask to take a part in its project: one card each, Join first
  const invites = b.invites.length > 0 && (
    <section aria-labelledby="invites-h" className="arrive grid gap-4 min-w-0">
      <h2 id="invites-h" className={H2}>Invitations <span className={COUNT}>{b.invites.length}</span></h2>
      <ul className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] items-stretch">{b.invites.map((i, n) => (
        <li key={i.id} className="arrive prj-card grid grid-rows-[auto_1fr_auto] gap-4 rounded-[20px] bg-surface p-5 min-w-0" style={{ "--delay": `${60 + Math.min(n, 6) * 50}ms` } as React.CSSProperties}>
          <div className="flex items-start gap-3 min-w-0">
            <span aria-hidden className="grid place-items-center size-11 shrink-0 rounded-[13px] bg-brand-soft text-brand-ink"><Icon name="folder" size={18} /></span>
            <div className="grid gap-0.5 min-w-0">
              <b className="font-display font-[800] text-[17px] tracking-[-0.025em] leading-tight break-words">{i.title}</b>
              <span className="text-[12.5px] text-ink-3 truncate">By <Faced face={i.owner_face}>{i.owner_name}</Faced></span>
            </div>
          </div>
          <span className="self-start flex min-w-0"><span className={`${CHIP} bg-brand-soft text-brand-ink max-w-full`}><span className="truncate">Your part: {i.part}</span></span></span>
          <div className="flex items-center gap-2 flex-wrap pt-4 border-t border-line">
            <ActForm gate={canAct} action={respondProjectAction} submit="Join" tone="brand" className="[&>div]:mt-0"><input type="hidden" name="projectId" value={i.id} /><input type="hidden" name="decision" value="join" /></ActForm>
            <ActForm gate={canAct} action={respondProjectAction} submit="Decline" tone="line" className="[&>div]:mt-0"><input type="hidden" name="projectId" value={i.id} /><input type="hidden" name="decision" value="decline" /></ActForm>
          </div>
        </li>
      ))}</ul>
    </section>
  );
  return (
    <div className="grid gap-10 pt-2 w-full min-w-0">
      {none ? (
        <div className="grid gap-7">
          <h1 className="arrive font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Projects</h1>
          {invites}
          <div data-empty="true" className="arrive prj-card grid justify-items-center gap-4 rounded-[20px] bg-surface px-6 py-12 text-center" style={{ "--delay": "60ms" } as React.CSSProperties}>
            <span aria-hidden className="grid place-items-center size-12 rounded-[14px] bg-brand-soft text-brand-ink"><Icon name="folder" size={22} /></span>
            <h2 className={H2}>No projects yet</h2>
            <ButtonLink href="/studio?new=1">Open the Studio</ButtonLink>
            <ButtonLink href="/projects/real" plain tone="line" size="sm">Or start from a real plan another business finished</ButtonLink>
          </div>
        </div>
      ) : <ProjectsGrid cards={cards} canMake={canAct.ok} invites={invites || null} recent={threads.slice(0, 4).map((t) => ({ id: t.id, title: t.title?.replace(/^["“]+|["”]+$/g, "") || "A conversation" }))}
          side={showsPulse(pulse) && pulse ? <ProjectsPulse insights={pulse} seo={!!plan?.plan.features.seo_scan} /> : null} />}
      {/* Real plans (Checklist Part 5 item 73): finished projects other businesses chose to share, to start from */}
      {!none && <div className="-mt-6"><ButtonLink href="/projects/real" plain tone="line" size="sm">Start from a real plan another business finished</ButtonLink></div>}
      {/* folded behind the head's New project (it was always open at the foot of the page); open from the start when there is nothing else */}
      <section id="make" aria-labelledby="make-h" className={`${none ? "grid" : "hidden target:grid"} arrive gap-4 scroll-mt-20 min-w-0`}>
        <div className="flex items-end justify-between gap-3">
          <h2 id="make-h" className={H2}>Make a project</h2>
          {!none && <ButtonLink href="#" plain tone="line" size="sm">Close</ButtonLink>}
        </div>
        <ActForm gate={canAct} action={createProjectAction} submit="Make it" tone="brand" className="prj-card grid gap-6 rounded-[20px] bg-surface p-5 md:p-6 min-w-0">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] items-start min-w-0">
            <div className="grid gap-5 min-w-0">
              <BriefFields emailDomain={workDomain(actor.email)} members={members.filter((m) => m.person_id !== actor.personId).map((m) => ({ personId: m.person_id, name: m.name ?? m.email }))} serverDictation={sttConfigured()} />
              <div className="grid gap-1.5 min-w-0">
                <span className="flex items-center gap-2 flex-wrap">
                  <label htmlFor="make-doc" className="text-[13px] font-semibold text-ink-2">Document (optional)</label>
                  {readPrice > 0 && <span className={`${CHIP} !h-6 !text-[11.5px] bg-sunk text-ink-2`}>PDF · {readPrice} credits</span>}
                </span>
                <FileInput id="make-doc" name="file" accept="application/pdf,.pdf,text/plain,.txt,.md,.csv" />
              </div>
            </div>
            <fieldset className="grid gap-3 content-start min-w-0 rounded-[18px] bg-sunk p-4">
              <legend className="sr-only">Jobs to include, in order</legend>
              <span aria-hidden className="text-[13px] font-semibold text-ink-2">Jobs to include <span className={COUNT}>{free.length}</span></span>
              {free.length > 0 ? (
                <div className="grid gap-1.5">{free.map((j) => (
                  <label key={j.id} className={TILE.replace("items-center", "items-start")}>
                    <input type="checkbox" name="jobIds" value={j.id} className="peer sr-only" />
                    <span aria-hidden className={`${BOX} mt-px`}><Icon name="check" size={13} /></span>
                    <span className="grid gap-0.5 min-w-0"><span className="leading-[1.3] text-ink break-words">{j.title}</span><span className="text-[12px] font-normal text-ink-3">{stateHue(j.state).label}</span></span>
                  </label>
                ))}</div>
              ) : <p className="rounded-[14px] bg-surface px-4 py-3 text-[13.5px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">No open jobs</p>}
            </fieldset>
          </div>
        </ActForm>
      </section>
    </div>
  );
}
