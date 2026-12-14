import { viewer } from "@/core/session";
import { fmtDate, fmtDateTime } from "@/core/when";
import { pendingChecks, decidedChecks, documentsOf } from "@/modules/verification/queries";
import { KIND_LABEL, checkRef } from "@/modules/verification/schema";
import { REGIONS, INVESTOR_BASES, BASIS_LABEL, RAISER_DOCUMENTS, US_MIN_INVESTMENT_MINOR } from "@/modules/verification/capital";
import { Room, Display, Lead, Card, Pill, Field, Textarea, Meta, Input } from "@/ui/prim";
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
                {c.needs_review ? <div className="text-ink-2 mt-1">{c.notes} Open session {c.provider_ref} in Stripe (Identity) to see the document and selfie, then record the result here.</div>
                  : c.notes && <div className="text-ink-2 mt-1">They said: {c.notes}</div>}
                {(c.kind === "investor" || c.kind === "raiser") && <div className="text-ink-2 mt-1">They gave: {[c.region, c.country, c.basis && c.basis !== "raiser" ? BASIS_LABEL[c.basis as keyof typeof BASIS_LABEL] : null, c.statement_at && `statement signed ${c.statement_at}`, c.min_investment_minor != null && `minimum $${(BigInt(c.min_investment_minor) / 100n).toLocaleString("en-US")}`].filter(Boolean).join(" · ") || "nothing yet"}</div>}
                {(() => { const ds = docs.filter((d) => d.check_id === c.id); return (
                  <div className="mt-2">{ds.length === 0 ? <span className="text-ink-2">No documents attached.</span> : (
                    <ul className="grid gap-0.5">{ds.map((d) => <li key={d.id}><a className="underline font-semibold" href={`/f/${d.file_id}`}>{d.label}</a> <span className="text-ink-2">· {d.mime === "application/pdf" ? "PDF" : "image"} · {fmtDateTime(d.created_at, when)}</span></li>)}</ul>
                  )}</div>
                ); })()}
                <div className="flex gap-2 mt-3 flex-wrap items-start">
                  <ActForm action={recordResultAction} submit="Record passed" tone="dark" follow={false} className="grid gap-2"><input type="hidden" name="checkId" value={c.id} /><input type="hidden" name="result" value="passed" />
                    {c.kind === "investor" && (/* what the proof rests on, as the member said it; correct it before passing (0090) */
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Field label="Region"><select name="region" defaultValue={c.region ?? ""} className="h-9 rounded-md border border-line bg-paper px-2"><option value="">Choose</option>{REGIONS.map((r) => <option key={r}>{r}</option>)}</select></Field>
                        <Field label="Country (two letters, needed for the EU)"><Input name="country" defaultValue={c.country ?? ""} maxLength={2} /></Field>
                        <Field label="Proof"><select name="basis" defaultValue={c.basis ?? ""} className="h-9 rounded-md border border-line bg-paper px-2"><option value="">Choose</option>{INVESTOR_BASES.map((b) => <option key={b} value={b}>{BASIS_LABEL[b]}</option>)}</select></Field>
                        <Field label="Statement signed on (UK, and the US minimum route)"><Input type="date" name="statementAt" defaultValue={c.statement_at ?? ""} /></Field>
                        <Field label={`Minimum investment in US dollars (US minimum route: ${c.company_kind === "individual" ? `$${(US_MIN_INVESTMENT_MINOR.person / 100n).toLocaleString("en-US")} for a person` : `$${(US_MIN_INVESTMENT_MINOR.company / 100n).toLocaleString("en-US")} for a company`})`}><Input name="minInvestmentUsd" inputMode="numeric" defaultValue={c.min_investment_minor != null ? String(BigInt(c.min_investment_minor) / 100n) : ""} /></Field>
                      </div>
                    )}
                    {c.kind === "raiser" && (
                      <div className="grid gap-2">
                        <Field label="Where the company is based (two letters: GB, US or an EU country)"><Input name="country" defaultValue={c.country ?? ""} maxLength={2} /></Field>
                        <label className="flex gap-2 items-start text-[13px]"><input type="checkbox" name="documentsChecked" className="mt-1" /> I read {RAISER_DOCUMENTS.join(", ").toLowerCase()}, and nobody behind the company is barred from raising money.</label>
                      </div>
                    )}
                  </ActForm>
                  <ActForm action={recordResultAction} submit="Record failed" tone="line" follow={false} className="grid gap-2 ops-danger"><input type="hidden" name="checkId" value={c.id} /><input type="hidden" name="result" value="failed" /><Field label="Why it did not pass (shown to them on Settings)"><Textarea name="notes" rows={2} minLength={3} maxLength={1000} required /></Field><Field label="Internal note (operators only, kept in the audit)"><Textarea name="internal" rows={2} maxLength={1000} /></Field></ActForm>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Room>
      <Room>
        <Meta>Decided</Meta>
        {decided.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None yet.</p> : <ul className="mt-2 grid gap-1 text-[13px]">{decided.map((c) => <li key={c.id}>{c.checked_at && fmtDateTime(c.checked_at, when)} · {KIND_LABEL[c.kind as keyof typeof KIND_LABEL]} · {c.company_name ?? c.person_email} · <Pill>{c.state}</Pill> by {c.checked_by_email ?? "provider"}{c.basis && c.basis !== "raiser" && <> · {BASIS_LABEL[c.basis as keyof typeof BASIS_LABEL]}</>}{c.expires_at && <> · lapses {fmtDate(c.expires_at, when)}</>} · <span className="font-mono">{checkRef(c.id)}</span>{c.notes && <> · {c.notes}</>}</li>)}</ul>}
      </Room>
    </div>
  );
}
