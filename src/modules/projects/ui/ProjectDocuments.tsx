// A project's documents (client call 2026-11-07): what the business already has, given once, read by the Studio in this project's
// conversations. Shown to the project's own company only.
import { ActForm } from "@/ui/ActForm";
import { FileInput } from "@/ui/FileInput";
import { fmtDate, type Fmt } from "@/core/when";
import { addProjectDocumentAction, removeProjectDocumentAction } from "@/app/_actions/projects";
import type { ProjectDocument } from "../document-queries";
import { PROJECT_DOCS } from "../acts/documents";

type Gate = { ok: true } | { ok: false; why: string };
const size = (b: number) => (b < 1024 ? "under 1 KB" : b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`);
const STATE: Record<string, [string, string]> = {
  reading: ["Reading", "bg-sunk text-ink-2"],
  read: ["Read by the Studio", "bg-verified-room text-verified-deep"],
  unread: ["Kept, not read", "bg-held-room text-held-deep"],
};

export function ProjectDocuments({ projectId, docs, canEdit, gate, price, tz }: { projectId: string; docs: ProjectDocument[]; canEdit: boolean; gate: () => Gate; price: number; tz?: Fmt }) {
  return (
    <section id="documents" aria-labelledby="docs-h" className="grid gap-3 scroll-mt-20">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="docs-h" className="text-[12px] font-semibold text-ink-3">Documents</h2>
        <span className="text-[12px] text-ink-3 tabular-nums">{docs.length} of {PROJECT_DOCS}</span>
      </div>
      <div className="rounded-[20px] bg-surface p-4 grid gap-3">
        <p className="text-[13px] text-ink-2 leading-[1.4]">A business plan, accounts, a brief, a menu: whatever the work should know. Pantara AI reads each one once, and the Studio uses it whenever you ask about this project. Only your company can open them.</p>
        {docs.length > 0 && <ul className="grid gap-1.5">{docs.map((d) => { const [label, tone] = STATE[d.state] ?? STATE.reading!; return (
          <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[14px] bg-paper px-3.5 py-2 text-[13px]">
            <span aria-hidden className="text-[12px] font-semibold rounded-[6px] bg-sunk px-1.5 py-0.5">{d.kind === "pdf" ? "PDF" : "TXT"}</span>
            <a href={`/f/${d.file_id}`} title={d.name} className="font-semibold underline-offset-2 hover:underline min-w-0 [overflow-wrap:anywhere] line-clamp-2">{d.name}</a>
            <span className="text-ink-3">{size(Number(d.bytes))} · {fmtDate(d.created_at, tz ?? null)}{d.added_by_name ? ` · ${d.added_by_name}` : ""}{d.state === "read" && d.credits ? ` · ${d.credits} credits` : ""}</span>
            <span className={`ml-auto rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${tone}`}>{label}</span>
            {canEdit && <ActForm gate={gate()} action={removeProjectDocumentAction} submit="Remove" tone="line" follow={false} confirm={`Remove ${d.name}? The file is deleted and the Studio stops reading it.`} className="[&>div]:mt-0"><input type="hidden" name="documentId" value={d.id} /></ActForm>}
            {d.state === "unread" && d.says && <p className="basis-full text-[12px] text-ink-2">{d.says}</p>}
          </li>); })}</ul>}
        {canEdit && docs.length < PROJECT_DOCS && (
          <ActForm gate={gate()} action={addProjectDocumentAction} submit="Add document" tone="line" follow={false} className="grid gap-2">
            <input type="hidden" name="projectId" value={projectId} />
            <label className="grid gap-1.5"><span className="text-[13px] font-semibold">File</span>
              <FileInput name="file" required accept="application/pdf,.pdf,text/plain,.txt,.md,.csv" /></label>
            <span className="text-[12px] text-ink-3">A PDF, up to 10 MB, is read for {price ? `${price} credits` : "nothing"}; a text file (.txt, .md, .csv) for nothing.</span>
          </ActForm>
        )}
      </div>
    </section>
  );
}
