// What a project says about itself (client call 2026-11-07, P15): its business context, reference links, collaborators, and the form that edits them.
import { ActForm } from "@/ui/ActForm";
import { Fold } from "@/ui/PageTabs";
import { BriefFields } from "./BriefFields";
import { profileFacts } from "../profile";
import { updateBriefAction } from "@/app/_actions/projects";
import type { Brief as Data } from "../workspace-queries";

export function Brief({ projectId, brief, members, serverDictation, canEdit }: {
  projectId: string; brief: Data; members: { personId: string; name: string }[]; serverDictation: boolean; canEdit: boolean;
}) {
  const facts = profileFacts(brief.profile);
  const has = brief.existingBusiness || brief.references.length > 0 || brief.collaborators.length > 0;
  if (!has && !canEdit) return null;
  return (
    <section aria-labelledby="brief-h" className="grid gap-3">
      <h2 id="brief-h" className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-3">Details</h2>
      {has && (
        <Fold open title="About the business" meta={brief.existingBusiness ? "existing business" : undefined}>
          <div className="grid gap-3 text-[13.5px]">
            {brief.existingBusiness && <p><b>Existing business.</b>{brief.context ? ` ${brief.context}` : ""}</p>}
            {facts.length > 0 && <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3">{facts.map((f) => <div key={f.label} className="grid gap-0.5 min-w-0"><dt className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-3">{f.label}</dt><dd className="break-words">{f.label === "Website" ? <a href={f.value} target="_blank" rel="noopener noreferrer nofollow" className="text-brand-ink underline underline-offset-2">{f.value}</a> : f.value}</dd></div>)}</dl>}
            {brief.references.length > 0 && <ul className="grid gap-1">{brief.references.map((l) => <li key={l}><a href={l} target="_blank" rel="noopener noreferrer nofollow" className="text-brand-ink underline underline-offset-2 break-all">{l}</a></li>)}</ul>}
            {brief.collaborators.length > 0 && <p className="text-ink-2">With {brief.collaborators.map((c) => c.name).join(", ")}</p>}
          </div>
        </Fold>
      )}
      {canEdit && (
        <Fold id="edit-details" title="Edit details" meta="business, links, people">
          <ActForm action={updateBriefAction} submit="Save details" tone="dark" follow={false} className="grid gap-4">
            <input type="hidden" name="projectId" value={projectId} />
            <BriefFields withTitle={false} members={members} serverDictation={serverDictation} value={{ existingBusiness: brief.existingBusiness, context: brief.context ?? "", profile: brief.profile, references: brief.references, collaboratorIds: brief.collaborators.map((c) => c.personId) }} />
          </ActForm>
        </Fold>
      )}
    </section>
  );
}
