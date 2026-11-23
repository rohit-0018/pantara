// What a project says about itself (client call 2026-11-07, P15), now in one place, Edit details (Kirill, 2026-11-22): its objective,
// business context, reference links and collaborators, and the form that changes them.
import { ActForm } from "@/ui/ActForm";
import { BriefFields } from "./BriefFields";
import { updateBriefAction } from "@/app/_actions/projects";
import type { Brief as Data } from "../workspace-queries";

const label = "text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-3";

export function Brief({ projectId, objective, brief, members, serverDictation, canEdit }: {
  projectId: string; objective: string | null; brief: Data; members: { personId: string; name: string }[]; serverDictation: boolean; canEdit: boolean;
}) {
  const facts = [
    objective && { k: "Objective", v: <p className="leading-[1.55]">{objective}</p> },
    brief.existingBusiness && { k: "Existing business", v: <p className="leading-[1.55]">{brief.context ?? "Yes"}</p> },
    brief.references.length > 0 && { k: "References", v: <ul className="grid gap-1">{brief.references.map((l) => <li key={l}><a href={l} target="_blank" rel="noopener noreferrer nofollow" className="text-brand-ink underline underline-offset-2 break-all">{l}</a></li>)}</ul> },
    brief.collaborators.length > 0 && { k: "With", v: <p>{brief.collaborators.map((c) => c.name).join(", ")}</p> },
  ].filter((x): x is { k: string; v: React.ReactElement } => !!x);
  return (
    <section aria-labelledby="brief-h" className="grid gap-4">
      <h3 id="brief-h" className="text-[15px] font-semibold text-ink">About</h3>
      {facts.length > 0 ? (
        <dl className="grid gap-3 text-[13.5px] text-ink">{facts.map((f) => <div key={f.k} className="grid gap-1"><dt className={label}>{f.k}</dt><dd>{f.v}</dd></div>)}</dl>
      ) : <p className="text-[13px] text-ink-2">Nothing said about it yet.</p>}
      {canEdit && (
        <ActForm action={updateBriefAction} submit="Save details" tone="dark" follow={false} className="grid gap-4 rounded-[16px] border border-line p-4">
          <input type="hidden" name="projectId" value={projectId} />
          <BriefFields withTitle={false} members={members} serverDictation={serverDictation} value={{ existingBusiness: brief.existingBusiness, context: brief.context ?? "", references: brief.references, collaboratorIds: brief.collaborators.map((c) => c.personId) }} />
        </ActForm>
      )}
    </section>
  );
}
