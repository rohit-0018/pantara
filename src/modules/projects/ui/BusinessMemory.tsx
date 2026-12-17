// The business memory (Checklist 51): facts, preferences, rules and brand, filled in from every conversation by rule, each with where it
// came from; the owner corrects or deletes any line, or adds one. The Venture brief sits inside it (Checklist 37.5). The Studio reads it
// on every turn. Server component; the forms are ActForms.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { correctFactAction, deleteFactAction, correctNoteAction, deleteNoteAction, addNoteAction } from "@/app/_actions/project-page";

export type MemoryLine = { label: string; value: string; said: string; threadId: string | null; /** the founder fact's kind, for correcting it */ kind?: string };
export type NoteLine = { id: string; kind: string; body: string; said: string | null; source: string; threadId: string | null };
type Gate = { ok: true } | { ok: false; why: string };

const KIND: Record<string, string> = { fact: "Fact", preference: "Preference", rule: "Rule", brand: "Brand" };
const SOURCE: Record<string, string> = { conversation: "From a conversation", owner: "You wrote it", plan: "From a plan", venture_brief: "From the venture brief" };
const field = "rounded-[10px] border border-line bg-paper px-2.5 py-1.5 text-[13px] min-w-0";

function From({ said, threadId, source }: { said: string | null; threadId: string | null; source?: string }) {
  return <span className="text-[12px] text-ink-3">{source && source !== "conversation" ? SOURCE[source] : said ? <>From: &ldquo;{said}&rdquo;</> : SOURCE.conversation}{threadId && <> · <Link href={`/studio?c=${threadId}`} className="underline underline-offset-2">the conversation</Link></>}</span>;
}

function Edit({ canEdit, gate, correct, remove, value, name, hidden }: { canEdit: boolean; gate: Gate; correct: typeof correctFactAction; remove: typeof deleteFactAction; value: string; name: string; hidden: Record<string, string> }) {
  if (!canEdit) return null;
  return (
    <span className="flex flex-wrap gap-2 items-start">
      <details>
        <summary className="cursor-pointer text-[12px] font-semibold text-ink-2 underline underline-offset-2">Correct</summary>
        <ActForm action={correct} submit="Save" gate={gate} className="mt-1.5 flex gap-2 items-start">
          {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <input name={name} required defaultValue={value} maxLength={300} className={`${field} flex-1`} />
        </ActForm>
      </details>
      <ActForm action={remove} submit="Delete" tone="quiet" gate={gate} confirm="Delete this line from the business memory?">{Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</ActForm>
    </span>
  );
}

export function BusinessMemory({ lines, notes = [], canEdit = false, gate = { ok: true }, children }: { lines: MemoryLine[]; notes?: NoteLine[]; canEdit?: boolean; gate?: Gate; children?: React.ReactNode }) {
  const empty = !lines.length && !notes.length;
  return (
    <div className="grid gap-3">
      {empty && <p className="text-[13px] text-ink-2">Nothing yet. What you tell the Studio about the business, how you like to work, your rules and your brand is kept here.</p>}
      {(lines.length > 0 || notes.length > 0) && (
        <ul className="grid gap-1.5">
          {lines.map((l) => (
            <li key={l.label} className="grid gap-1 rounded-[12px] bg-paper px-3.5 py-2.5">
              <span className="text-[12px] text-ink-3">{l.label}</span>
              <b className="text-[14px] font-semibold text-ink">{l.value}</b>
              <From said={l.said} threadId={l.threadId} />
              {l.kind && <Edit canEdit={canEdit} gate={gate} correct={correctFactAction} remove={deleteFactAction} value={l.value} name="value" hidden={{ kind: l.kind }} />}
            </li>
          ))}
          {notes.map((n) => (
            <li key={n.id} className="grid gap-1 rounded-[12px] bg-paper px-3.5 py-2.5" data-memory-note={n.kind}>
              <span className="text-[12px] text-ink-3">{KIND[n.kind] ?? n.kind}</span>
              <b className="text-[14px] font-semibold text-ink [overflow-wrap:anywhere]">{n.body}</b>
              <From said={n.said} threadId={n.threadId} source={n.source} />
              <Edit canEdit={canEdit} gate={gate} correct={correctNoteAction} remove={deleteNoteAction} value={n.body} name="body" hidden={{ id: n.id }} />
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <details data-fold-action>
          <summary className="cursor-pointer text-[13px] font-semibold text-ink-2">Add a line</summary>
          <ActForm action={addNoteAction} submit="Keep it" gate={gate} className="mt-2 grid gap-2 sm:grid-cols-[auto_1fr]">
            <select name="kind" defaultValue="fact" className={field}><option value="fact">Fact</option><option value="preference">Preference</option><option value="rule">Rule</option><option value="brand">Brand</option></select>
            <input name="body" required minLength={3} maxLength={300} placeholder="Never spend more than £200 on one job without asking me" className={field} />
          </ActForm>
        </details>
      )}
      {children && <div className="grid gap-2 border-t border-line pt-3"><h3 className="text-[13.5px] font-semibold text-ink">Venture brief</h3>{children}</div>}
    </div>
  );
}
