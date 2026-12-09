// What a project says about itself (client call 2026-11-07, P15), in one place, Edit details (Kirill, 2026-11-22): its objective, business
// context and an existing business's profile (0084), reference links and collaborators, and the form that changes them; then the documents
// it gives the Studio (client call 2026-11-07, 16:18 and 16:50), read once by Pantara AI and kept for the project's own company.
// 2026-12-08, in the house's look of 2026-12-07: headings with their count, what is said as ringed rows, state as chips in words, no
// explainer under a heading or a field. Whoever may edit reads in the rows only what the form below does not already show.
import { ActForm } from "@/ui/ActForm";
import { FileInput } from "@/ui/FileInput";
import { fmtDate, type Fmt } from "@/core/when";
import { BriefFields } from "./BriefFields";
import { profileFacts } from "../profile";
import { updateBriefAction, addProjectDocumentAction, removeProjectDocumentAction } from "@/app/_actions/projects";
import type { Brief as Data } from "../workspace-queries";
import type { ProjectDocument } from "../document-queries";
import { PROJECT_DOCS } from "../acts/documents";
import { CHIP, COUNT, SIDE_H } from "./look";
import "./list.css";

type Gate = { ok: true } | { ok: false; why: string };
const link = "text-brand-ink underline underline-offset-2 break-all";
/** A read-only list in a ringed card, rows parted by hairlines (Money's ROWS). */
const ROWS = "grid rounded-[18px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] overflow-hidden min-w-0";
const ROW = "min-w-0 px-4 py-3 border-b border-line last:border-0";

export function Brief({ projectId, objective, brief, members, serverDictation, canEdit }: {
  projectId: string; objective: string | null; brief: Data; members: { personId: string; name: string }[]; serverDictation: boolean; canEdit: boolean;
}) {
  const profile = profileFacts(brief.profile);
  const facts = [
    objective && { k: "Objective", v: <p className="leading-[1.55]">{objective}</p> },
    brief.existingBusiness && { k: "Existing business", v: <p className="leading-[1.55]">{brief.context ?? "Yes"}</p> },
    ...profile.map((f) => ({ k: f.label, v: f.label === "Website" ? <a href={f.value} target="_blank" rel="noopener noreferrer nofollow" className={link}>{f.value}</a> : <p className="leading-[1.55]">{f.value}</p> })),
    // the form below lists the links and the collaborators as they are: said once, there
    !canEdit && brief.references.length > 0 && { k: "References", v: <ul className="grid gap-1">{brief.references.map((l) => <li key={l}><a href={l} target="_blank" rel="noopener noreferrer nofollow" className={link}>{l}</a></li>)}</ul> },
    !canEdit && brief.collaborators.length > 0 && { k: "With", v: <p>{brief.collaborators.map((c) => c.name).join(", ")}</p> },
  ].filter((x): x is { k: string; v: React.ReactElement } => !!x);
  return (
    <section aria-labelledby="brief-h" className="grid gap-4 min-w-0">
      <h3 id="brief-h" className={SIDE_H}>About</h3>
      {facts.length > 0 ? (
        <dl className={`${ROWS} text-[13.5px] text-ink`}>{facts.map((f) => <div key={f.k} className={`${ROW} grid gap-1`}><dt className="text-[12.5px] font-semibold text-ink-3">{f.k}</dt><dd className="break-words">{f.v}</dd></div>)}</dl>
      ) : !canEdit && <p className={`${ROWS} px-4 py-3 text-[13.5px] text-ink-2`}>Nothing yet</p>}
      {canEdit && (
        <ActForm action={updateBriefAction} submit="Save details" tone="brand" follow={false} className="grid gap-4">
          <input type="hidden" name="projectId" value={projectId} />
          <BriefFields withTitle={false} members={members} serverDictation={serverDictation} value={{ existingBusiness: brief.existingBusiness, context: brief.context ?? "", profile: brief.profile, references: brief.references, collaboratorIds: brief.collaborators.map((c) => c.personId) }} />
        </ActForm>
      )}
    </section>
  );
}

const size = (b: number) => (b < 1024 ? "under 1 KB" : b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`);
const READ: Record<string, [string, string]> = {
  reading: ["Reading", "bg-sunk text-ink-2"],
  read: ["Read", "bg-verified-room text-verified-deep"],
  unread: ["Kept, not read", "bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink"],
};

/** The project's documents, beside what it says about itself in Edit details: shown to the project's own company only (the page passes none otherwise). */
export function Documents({ projectId, docs, canEdit, gate, price, tz }: { projectId: string; docs: ProjectDocument[]; canEdit: boolean; gate: () => Gate; /** credits a PDF read takes */ price: number; tz: Fmt }) {
  return (
    <section id="documents" aria-labelledby="docs-h" className="grid gap-4 scroll-mt-20 min-w-0">
      <h3 id="docs-h" className={SIDE_H}>Documents <span className={COUNT}>{docs.length} of {PROJECT_DOCS}</span></h3>
      {docs.length > 0 && (
        <ul className={ROWS}>
          {docs.map((d) => {
            const [word, tone] = READ[d.state] ?? READ.reading!;
            return (
              <li key={d.id} className={`${ROW} grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 text-[13px]`}>
                <span aria-hidden className="grid place-items-center size-8 shrink-0 rounded-[10px] bg-sunk text-[10.5px] font-bold text-ink">{d.kind === "pdf" ? "PDF" : "TXT"}</span>
                <span className="grid gap-0.5 min-w-0">
                  <a href={`/f/${d.file_id}`} title={d.name} className="font-semibold text-ink underline-offset-2 hover:underline min-w-0 truncate">{d.name}</a>
                  <span className="text-[12px] text-ink-3 truncate">{size(Number(d.bytes))} · {fmtDate(d.created_at, tz)}{d.added_by_name ? ` · ${d.added_by_name}` : ""}{d.state === "read" && d.credits ? ` · ${d.credits} credits` : ""}</span>
                </span>
                <span className={`${CHIP} !h-6 !text-[11.5px] ${tone}`}>{word}</span>
                {d.state === "unread" && d.says && <p className="col-start-2 col-span-2 text-[12.5px] text-ink-2">{d.says}</p>}
                {canEdit && <ActForm gate={gate()} action={removeProjectDocumentAction} submit="Remove" tone="line" follow={false} confirm={`Remove ${d.name}? The file is deleted and the Studio stops reading it.`} className="col-start-2 col-span-2 [&>div]:mt-0"><input type="hidden" name="documentId" value={d.id} /></ActForm>}
              </li>
            );
          })}
        </ul>
      )}
      {canEdit && docs.length < PROJECT_DOCS && (
        <ActForm gate={gate()} action={addProjectDocumentAction} submit="Add document" tone="line" follow={false} className="grid gap-2 rounded-[18px] bg-surface p-4 shadow-[inset_0_0_0_1px_var(--color-line)] min-w-0">
          <input type="hidden" name="projectId" value={projectId} />
          <span className="flex items-center gap-2 flex-wrap">
            <label htmlFor={`doc-${projectId}`} className="text-[13px] font-semibold text-ink-2">File</label>
            {price > 0 && <span className={`${CHIP} !h-6 !text-[11.5px] bg-sunk text-ink-2`}>PDF · {price} credits</span>}
          </span>
          <FileInput id={`doc-${projectId}`} name="file" required accept="application/pdf,.pdf,text/plain,.txt,.md,.csv" />
        </ActForm>
      )}
    </section>
  );
}
