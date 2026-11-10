// What a project says about itself (client call 2026-11-07, P15): its business context, reference links, collaborators, and the counts of its jobs read from stored rows.
import { ActForm } from "@/ui/ActForm";
import { BriefFields } from "./BriefFields";
import { updateBriefAction } from "@/app/_actions/projects";
import type { Brief as Data, Insights } from "../workspace-queries";

function Count({ k, v }: { k: string; v: number }) {
  return <div className="rounded-[12px] bg-sunk px-3 py-2.5 grid gap-0.5"><span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-3">{k}</span><span className="font-display font-[800] text-[22px] leading-[1.1] tabular-nums">{v}</span></div>;
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

export function Brief({ projectId, brief, insights, members, serverDictation, canEdit, seo }: {
  projectId: string; brief: Data; insights: Insights; members: { personId: string; name: string }[]; serverDictation: boolean; canEdit: boolean;
  /** SEO & GEO as part of the project (client call 2026-11-07, 15:09): the scan for the project's site, included on House */
  seo?: { included: boolean; site: string | null } | null;
}) {
  const has = brief.existingBusiness || brief.references.length > 0 || brief.collaborators.length > 0;
  if (!has && !canEdit && insights.posted === 0 && !seo) return null;
  return (
    <section aria-labelledby="brief-h" className="grid gap-3">
      <h2 id="brief-h" className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-3">Details</h2>
      {insights.posted > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2"><Count k="Posted" v={insights.posted} /><Count k="Open" v={insights.open} /><Count k="In hand" v={insights.inHand + insights.delivered} /><Count k="Closed" v={insights.closed} /></div>
      )}
      {insights.posted > 0 && (
        <div className="rounded-[16px] border border-line bg-surface px-4 py-3 grid gap-1.5" aria-label="How its jobs do on the market">
          <span className="text-[12px] font-semibold text-ink-2">On the market</span>
          <p className="text-[13.5px] leading-snug">
            <b>{plural(insights.views, "view", "views")}</b> by {plural(insights.viewers, "company", "companies")}{insights.viewsWeek > 0 ? `, ${insights.viewsWeek.toLocaleString("en-GB")} this week` : ""} · saved by {plural(insights.saved, "company", "companies")} · {plural(insights.offers, "offer", "offers")} of other terms · {plural(insights.questions, "question", "questions")}
          </p>
          <span className="text-[11.5px] text-ink-3">A view is one company opening one of its jobs on one day; your own company&apos;s looks are not counted, and nobody is named.</span>
        </div>
      )}
      {seo && (
        <div className="rounded-[16px] border border-line bg-surface px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="grid gap-0.5 min-w-0"><span className="text-[12px] font-semibold text-ink-2">SEO &amp; GEO</span>
            <span className="text-[13px] text-ink-2">{seo.included ? `What search engines and AI assistants read about ${seo.site ? "this project's site" : "your site"}; each fix comes back as a job for this project.` : "Scans of the project's site are part of House."}</span></span>
          <a href={seo.included ? `/seo${seo.site ? `?site=${encodeURIComponent(seo.site)}` : ""}` : "/premium#plan-house"} className="inline-flex items-center h-9 rounded-full border border-line px-4 text-[13px] font-semibold hover:bg-sunk whitespace-nowrap">{seo.included ? "Scan its site" : "See House"}</a>
        </div>
      )}
      {has && (
        <div className="rounded-[16px] border border-line bg-surface p-4 grid gap-3 text-[13.5px]">
          {brief.existingBusiness && <p><b>Existing business.</b>{brief.context ? ` ${brief.context}` : ""}</p>}
          {brief.references.length > 0 && <ul className="grid gap-1">{brief.references.map((l) => <li key={l}><a href={l} target="_blank" rel="noopener noreferrer nofollow" className="text-brand-ink underline underline-offset-2 break-all">{l}</a></li>)}</ul>}
          {brief.collaborators.length > 0 && <p className="text-ink-2">With {brief.collaborators.map((c) => c.name).join(", ")}</p>}
        </div>
      )}
      {canEdit && (
        <details className="rounded-[16px] border border-line bg-surface p-4">
          <summary className="text-[13px] font-semibold cursor-pointer w-fit">Edit details</summary>
          <ActForm action={updateBriefAction} submit="Save details" tone="dark" follow={false} className="grid gap-4 mt-4">
            <input type="hidden" name="projectId" value={projectId} />
            <BriefFields withTitle={false} members={members} serverDictation={serverDictation} value={{ existingBusiness: brief.existingBusiness, context: brief.context ?? "", references: brief.references, collaboratorIds: brief.collaborators.map((c) => c.personId) }} />
          </ActForm>
        </details>
      )}
    </section>
  );
}
