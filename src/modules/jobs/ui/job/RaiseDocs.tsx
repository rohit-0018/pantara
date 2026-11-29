// A raise's documents on its page (Capital Tab: the full view carries the documents; completeness is shown): each needed one, there or
// missing, opened at its /f/ address (served only to the raiser and checked investors who may read the raise, core/files); the raiser
// adds or replaces one, and removes it.
import { ActForm } from "@/ui/ActForm";
import { attachRaiseDocumentAction, removeRaiseDocumentAction } from "@/app/_actions/jobs";
import { RAISE_DOC_WORDS, RAISE_DOCS_NEEDED } from "../../acts/raise-docs";
import type { RaiseDoc } from "../../queries";

type Gate = { ok: true } | { ok: false; why: string };

export function RaiseDocs({ jobId, docs, mine, gate }: { jobId: string; docs: RaiseDoc[]; /** the raiser's own raise: it adds and removes */ mine: boolean; gate: Gate }) {
  const have = new Set(docs.map((d) => d.kind));
  const done = RAISE_DOCS_NEEDED.filter((k) => have.has(k)).length;
  const missing = RAISE_DOCS_NEEDED.filter((k) => !have.has(k));
  return (
    <section id="raise-docs" aria-labelledby="raise-docs-h" className="grid gap-3 rounded-[20px] border border-line bg-surface p-5 scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="raise-docs-h" className="text-[16px] font-semibold text-ink">Documents</h2>
        <span className={`text-[12.5px] font-semibold tabular-nums ${done === RAISE_DOCS_NEEDED.length ? "text-verified-deep" : "text-ink-2"}`}>{done} of {RAISE_DOCS_NEEDED.length} needed{missing.length ? ` · missing ${missing.map((k) => RAISE_DOC_WORDS[k].toLowerCase()).join(", ")}` : " · complete"}</span>
      </div>
      {docs.length > 0 ? (
        <ul className="grid gap-1.5">{docs.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-2 rounded-[12px] bg-sunk px-3 py-2 text-[13.5px]">
            <span className="text-[11.5px] font-semibold text-ink-3 w-24 shrink-0">{RAISE_DOC_WORDS[d.kind as keyof typeof RAISE_DOC_WORDS] ?? d.kind}</span>
            <a href={`/f/${d.fileId}`} target="_blank" rel="noreferrer" className="flex-1 min-w-0 truncate underline text-ink">{d.title}</a>
            {mine && <ActForm action={removeRaiseDocumentAction} submit="Remove" tone="quiet" gate={gate} className="contents"><input type="hidden" name="documentId" value={d.id} /></ActForm>}
          </li>
        ))}</ul>
      ) : <p className="text-[13.5px] text-ink-2">{mine ? "None yet. Investors read the pitch deck, the financials and the cap table before they rate a raise." : "The raiser has not added any yet."}</p>}
      {mine && (
        <ActForm action={attachRaiseDocumentAction} submit="Add it" tone="dark" gate={gate} className="grid gap-2 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)_auto] items-end border-t border-line pt-3">
          <input type="hidden" name="jobId" value={jobId} />
          <label className="grid gap-1 text-[12.5px] font-semibold">Which<select name="kind" defaultValue={missing[0] ?? "other"} className="h-10 rounded-[10px] border border-line bg-paper px-2 text-[14px] font-normal">{Object.entries(RAISE_DOC_WORDS).map(([k, w]) => <option key={k} value={k}>{w}{have.has(k) && k !== "other" ? " (replaces)" : ""}</option>)}</select></label>
          <label className="grid gap-1 text-[12.5px] font-semibold">Its name<input name="title" required minLength={2} maxLength={160} placeholder="Seed deck, November" className="h-10 rounded-[10px] border border-line bg-paper px-3 text-[14px] font-normal" /></label>
          <label className="grid gap-1 text-[12.5px] font-semibold">File (PDF or picture)<input name="file" type="file" required accept="application/pdf,image/png,image/jpeg" className="text-[13px] font-normal" /></label>
        </ActForm>
      )}
    </section>
  );
}
