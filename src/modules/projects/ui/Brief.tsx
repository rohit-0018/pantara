// What a project says about itself (client call 2026-11-07, P15), now in one place, Edit details (Kirill, 2026-11-22): its objective,
// business context and an existing business's profile (0084), reference links and collaborators, and the form that changes them; then the
// documents it gives the Studio (client call 2026-11-07, 16:18 and 16:50), read once by Pantara AI and kept for the project's own company.
import { ActForm } from "@/ui/ActForm";
import { FileInput } from "@/ui/FileInput";
import { fmtDate, type Fmt } from "@/core/when";
import { BriefFields } from "./BriefFields";
import { profileFacts } from "../profile";
import { updateBriefAction, addProjectDocumentAction, removeProjectDocumentAction } from "@/app/_actions/projects";
import type { Brief as Data } from "../workspace-queries";
import type { ProjectDocument } from "../document-queries";
import { PROJECT_DOCS } from "../acts/documents";

type Gate = { ok: true } | { ok: false; why: string };
const label = "text-[10.5px] font-bold uppercase tracking-[0.12em] text-ink-3";
const link = "text-brand-ink underline underline-offset-2 break-all";

export function Brief({ projectId, objective, brief, members, serverDictation, canEdit }: {
  projectId: string; objective: string | null; brief: Data; members: { personId: string; name: string }[]; serverDictation: boolean; canEdit: boolean;
}) {
  const profile = profileFacts(brief.profile);
  const facts = [
    objective && { k: "Objective", v: <p className="leading-[1.55]">{objective}</p> },
    brief.existingBusiness && { k: "Existing business", v: <p className="leading-[1.55]">{brief.context ?? "Yes"}</p> },
    ...profile.map((f) => ({ k: f.label, v: f.label === "Website" ? <a href={f.value} target="_blank" rel="noopener noreferrer nofollow" className={link}>{f.value}</a> : <p className="leading-[1.55]">{f.value}</p> })),
    brief.references.length > 0 && { k: "References", v: <ul className="grid gap-1">{brief.references.map((l) => <li key={l}><a href={l} target="_blank" rel="noopener noreferrer nofollow" className={link}>{l}</a></li>)}</ul> },
    brief.collaborators.length > 0 && { k: "With", v: <p>{brief.collaborators.map((c) => c.name).join(", ")}</p> },
  ].filter((x): x is { k: string; v: React.ReactElement } => !!x);
  return (
    <section aria-labelledby="brief-h" className="grid gap-4">
      <h3 id="brief-h" className="text-[15px] font-semibold text-ink">About</h3>
      {facts.length > 0 ? (
        <dl className="grid gap-3 text-[13.5px] text-ink">{facts.map((f) => <div key={f.k} className="grid gap-1"><dt className={label}>{f.k}</dt><dd className="break-words">{f.v}</dd></div>)}</dl>
      ) : <p className="text-[13px] text-ink-2">Nothing said about it yet.</p>}
      {canEdit && (
        <ActForm action={updateBriefAction} submit="Save details" tone="dark" follow={false} className="grid gap-4 rounded-[16px] border border-line p-4">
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
  read: ["Read", "bg-[color-mix(in_srgb,var(--color-verified)_16%,var(--color-surface))] text-verified-deep"],
  unread: ["Kept, not read", "bg-[color-mix(in_srgb,var(--color-delivered)_16%,var(--color-surface))] text-delivered-deep"],
};

/** The project's documents, beside what it says about itself in Edit details: shown to the project's own company only (the page passes none otherwise). */
export function Documents({ projectId, docs, canEdit, gate, price, tz }: { projectId: string; docs: ProjectDocument[]; canEdit: boolean; gate: () => Gate; /** credits a PDF read takes */ price: number; tz: Fmt }) {
  return (
    <section id="documents" aria-labelledby="docs-h" className="grid gap-3 scroll-mt-20">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="docs-h" className="text-[15px] font-semibold text-ink">Documents</h3>
        <span className="text-[12px] text-ink-3 tabular-nums">{docs.length} of {PROJECT_DOCS}</span>
      </div>
      <p className="text-[12.5px] text-ink-2 leading-[1.5]">What the work should know: a plan, accounts, a menu. Pantara AI reads each once for the Studio. Only your company can open them.</p>
      {docs.length > 0 && (
        <ul className="grid gap-1.5">
          {docs.map((d) => {
            const [word, tone] = READ[d.state] ?? READ.reading!;
            return (
              <li key={d.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-[12px] bg-sunk px-3 py-2 text-[13px] min-w-0">
                <span aria-hidden className="font-mono text-[10.5px] font-bold uppercase rounded-[6px] bg-surface px-1.5 py-0.5 text-ink-2">{d.kind === "pdf" ? "PDF" : "TXT"}</span>
                <a href={`/f/${d.file_id}`} className="font-semibold text-ink underline-offset-2 hover:underline min-w-0 truncate">{d.name}</a>
                <span className={`ml-auto shrink-0 rounded-full px-2 h-[22px] inline-flex items-center text-[11px] font-semibold ${tone}`}>{word}</span>
                <span className="basis-full text-[11.5px] text-ink-3">{size(Number(d.bytes))} · {fmtDate(d.created_at, tz)}{d.added_by_name ? ` · ${d.added_by_name}` : ""}{d.state === "read" && d.credits ? ` · ${d.credits} credits` : ""}</span>
                {d.state === "unread" && d.says && <p className="basis-full text-[12px] text-ink-2">{d.says}</p>}
                {canEdit && <ActForm gate={gate()} action={removeProjectDocumentAction} submit="Remove" tone="line" follow={false} confirm={`Remove ${d.name}? The file is deleted and the Studio stops reading it.`} className="[&>div]:mt-0"><input type="hidden" name="documentId" value={d.id} /></ActForm>}
              </li>
            );
          })}
        </ul>
      )}
      {canEdit && docs.length < PROJECT_DOCS && (
        <ActForm gate={gate()} action={addProjectDocumentAction} submit="Add document" tone="line" follow={false} className="grid gap-2 rounded-[16px] border border-line p-4">
          <input type="hidden" name="projectId" value={projectId} />
          <label className="grid gap-1.5"><span className="text-[13px] font-semibold">File</span>
            <FileInput name="file" required accept="application/pdf,.pdf,text/plain,.txt,.md,.csv" /></label>
          <span className="text-[12px] text-ink-3">A PDF up to 10 MB is read for {price ? `${price} credits` : "nothing"}; a text file (.txt, .md, .csv) for nothing.</span>
        </ActForm>
      )}
    </section>
  );
}
