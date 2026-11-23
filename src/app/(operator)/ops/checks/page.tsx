import { viewer } from "@/core/session";
import { fmtDate, fmtDateTime } from "@/core/when";
import { pendingChecks, decidedChecks, documentsOf } from "@/modules/verification/queries";
import { KIND_LABEL, checkRef } from "@/modules/verification/schema";
import { Room, Display, Lead, Card, Pill, Field, Textarea, Meta } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { recordResultAction } from "@/app/_actions/verification";
import { operatorOnly } from "@/app/(operator)/ops/guard";

export const metadata = { title: "Identity checks" };

export default async function Checks() {
  await operatorOnly();
  const when = (await viewer())?.settings; // the operator reads dates in their own zone and format too
  const [pending, decided] = await Promise.all([pendingChecks(), decidedChecks(50)]);
  const docs = await documentsOf(pending.map((c) => c.id)); // opened from /f/, sealed at rest; an operator may read them (0048)
  return (
    <div className="grid gap-5">
      <Room>
        <Display>Identity checks</Display>
        <Lead className="mt-2">Waiting for a decision, oldest first. Your decision is recorded with the date and your name.</Lead>
        {pending.length === 0 ? <div className="mt-5"><EmptyState title="Nothing waiting" what="A member starts a check from Settings → Verification; it lands here." /></div> : (
          <div className="grid gap-2 mt-5">
            {pending.map((c) => (
              <Card key={c.id} tone="sunk" className="ops-st ops-st-warn py-3 text-[13px]">
                <div><b>{KIND_LABEL[c.kind as keyof typeof KIND_LABEL]}</b> · {c.company_name ? <>{c.company_name} (@{c.company_handle})</> : <>{c.person_name ?? c.person_email} ({c.person_email})</>} · asked {fmtDate(c.created_at, when)} · {c.provider === "manual" ? "checked by hand" : <>via {c.provider}</>}</div>
                {c.notes && <div className="text-ink-2 mt-1">They said: {c.notes}</div>}
                {(() => { const ds = docs.filter((d) => d.check_id === c.id); return (
                  <div className="mt-2">{ds.length === 0 ? <span className="text-ink-2">No documents attached.</span> : (
                    <ul className="grid gap-0.5">{ds.map((d) => <li key={d.id}><a className="underline font-semibold" href={`/f/${d.file_id}`}>{d.label}</a> <span className="text-ink-2">· {d.mime === "application/pdf" ? "PDF" : "image"} · {fmtDateTime(d.created_at, when)}</span></li>)}</ul>
                  )}</div>
                ); })()}
                <div className="flex gap-2 mt-3 flex-wrap items-start">
                  <ActForm action={recordResultAction} submit="Record passed" tone="dark" follow={false}><input type="hidden" name="checkId" value={c.id} /><input type="hidden" name="result" value="passed" /></ActForm>
                  <ActForm action={recordResultAction} submit="Record failed" tone="line" follow={false} className="grid gap-2 ops-danger"><input type="hidden" name="checkId" value={c.id} /><input type="hidden" name="result" value="failed" /><Field label="Why it did not pass (shown to them on Settings)"><Textarea name="notes" rows={2} minLength={3} maxLength={1000} required /></Field><Field label="Internal note (operators only, kept in the audit)"><Textarea name="internal" rows={2} maxLength={1000} /></Field></ActForm>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Room>
      <Room>
        <Meta>Decided</Meta>
        {decided.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None yet.</p> : <ul className="mt-2 grid gap-1 text-[13px]">{decided.map((c) => <li key={c.id}>{c.checked_at && fmtDateTime(c.checked_at, when)} · {KIND_LABEL[c.kind as keyof typeof KIND_LABEL]} · {c.company_name ?? c.person_email} · <Pill>{c.state}</Pill> by {c.checked_by_email ?? "provider"} · <span className="font-mono">{checkRef(c.id)}</span>{c.notes && <> · {c.notes}</>}</li>)}</ul>}
      </Room>
    </div>
  );
}
