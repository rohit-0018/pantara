// What a project says about itself (client call 2026-11-07, P15): its business context, reference links, collaborators, and the counts of its jobs read from stored rows.
import { ActForm } from "@/ui/ActForm";
import { BriefFields } from "./BriefFields";
import { updateBriefAction } from "@/app/_actions/projects";
import type { Brief as Data, Insights } from "../workspace-queries";

function Count({ k, v }: { k: string; v: number }) {
  return <div className="rounded-[12px] bg-sunk px-3 py-2.5 grid gap-0.5"><span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-3">{k}</span><span className="font-display font-[800] text-[22px] leading-[1.1] tabular-nums">{v}</span></div>;
}

export function Brief({ projectId, brief, insights, members, serverDictation, canEdit }: {
  projectId: string; brief: Data; insights: Insights; members: { personId: string; name: string }[]; serverDictation: boolean; canEdit: boolean;
}) {
  const has = brief.existingBusiness || brief.references.length > 0 || brief.collaborators.length > 0;
  if (!has && !canEdit && insights.posted === 0) return null;
  return (
    <section aria-labelledby="brief-h" className="grid gap-3">
      <h2 id="brief-h" className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-3">Details</h2>
      {insights.posted > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2"><Count k="Posted" v={insights.posted} /><Count k="Open" v={insights.open} /><Count k="In hand" v={insights.inHand + insights.delivered} /><Count k="Closed" v={insights.closed} /></div>
      )}
      {insights.posted > 0 && <p className="text-[12.5px] text-ink-3">Saved by {insights.saved} {insights.saved === 1 ? "company" : "companies"} · {insights.questions} {insights.questions === 1 ? "question" : "questions"} asked. Views and clicks are not counted yet.</p>}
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
