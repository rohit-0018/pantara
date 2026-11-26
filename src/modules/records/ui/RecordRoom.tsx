// Settings → Record: what shows, to whom, in which order; documents, licences, credentials (SPEC §How a record looks · 1–7, 10).
// Flat (2026-11-27): one room, its parts headed and cut by hairlines; every choice a row with its control on the right; files picked with
// the house's own field; a credential named in words with a Copy button, never its raw path.
import type { Actor } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { HIDEABLE_FIELDS, AUDIENCE_CHOICES, fieldWords } from "@/core/visibility";
import { recordFor, credentialsOf, licencesToConfirm, personCheckPassed } from "../queries";
import { COMPUTED_SECTIONS, SECTION_WORDS, confirmerWords } from "../schema";
import { fmtDate } from "@/core/when";
import { Field, Input, Select, Textarea } from "@/ui/prim";
import { FileInput } from "@/ui/FileInput";
import { ActForm } from "@/ui/ActForm";
import { InstantForm } from "@/ui/InstantForm";
import type { FormAction } from "@/ui/ActForm";
import { Switch } from "@/ui/Switch";
import { Tick } from "@/modules/accounts/ui/onboarding/Tick";
import { SettingsRoom, Well, Rows, LIST, FOOT } from "@/modules/accounts/ui/settings/SettingsRoom";
import { SectionOrder } from "./SectionOrder";
import { CopyLink } from "./CopyLink";
import * as A from "@/app/_actions/records";

const DOC_KINDS = [["licence", "Licence"], ["certificate", "Certificate"], ["insurance", "Insurance"], ["other", "Something else"]] as const;
const CRED_FIELDS = [["score", "Trust Score"], ["deliveries", "Delivered work"], ["fields", "Fields"], ["licences", "Licences"], ["identity", "Identity checks"]] as const;
const CRED_WORDS: Record<string, string> = { name: "Name", ...Object.fromEntries(CRED_FIELDS) };
const FILE_HINT = "PDF, PNG, JPEG or WebP";
const IMAGE_HINT = "PNG, JPEG or WebP, up to 10 MB.";
/** A secondary door drawn as the house's outlined button (prim's `line` tone), small, beside ActForm's own buttons. */
const LINE = "btn-depth inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap text-ink outline outline-1 -outline-offset-1 outline-line transition-colors hover:bg-[color:var(--tint-brand)]";
/** An ActForm's own button brought to the same small size, in a row of small doors. */
const SMALL = "[&>div]:mt-0 [&_button]:!px-3.5 [&_button]:!py-1.5 [&_button]:!text-[13px]";
const ROW = "bg-surface px-4 py-3 min-w-0";

/** A choice that saves as it changes; for a viewer, the same controls disabled (the reason is said once, on the first form). */
function Instant({ open, action, className, statusClassName, children }: { open: boolean; action: FormAction; className?: string; statusClassName?: string; children: React.ReactNode }) {
  return open ? <InstantForm action={action} className={className} statusClassName={statusClassName}>{children}</InstantForm>
    : <fieldset disabled className={className}>{children}</fieldset>;
}

export async function RecordRoom({ actor }: { actor: Actor }) {
  if (!actor.companyHandle || !actor.companyId) return null;
  const canAct = allowed(actor, "company.record", null); // a viewer or a manager reads the record room; the forms give way to the reason (Spec l.35)
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const confirmAs = allowed(actor, "company.act", null); // confirming another company's licence is a company act, not a change to this record
  const [r, creds, toConfirm, checked] = await Promise.all([recordFor(actor.companyHandle, actor), credentialsOf(actor.companyId), actor.verified ? licencesToConfirm(actor.personId, actor.companyId) : [], personCheckPassed(actor.personId)]);
  // confirming names the person, so the act wants their passed identity check; without one the button gives way to the reason, once
  const confirmGate = sayOnce(checked ? { ok: true } : { ok: false, why: "Pass an identity check before confirming somebody's licence; the confirmation names you (Settings → Verification)." });
  if (!r) return null;
  const individual = r.company.kind === "individual";
  const fieldRow = "bg-surface grid @xs:grid-cols-[minmax(0,1fr)_minmax(0,200px)] gap-x-3 gap-y-1.5 items-center px-4 py-2.5 text-[14px] min-w-0";
  const fieldSaid = "@xs:col-span-2 justify-self-end min-h-0 empty:hidden";
  const credState = (c: (typeof creds)[number]) => (c.revoked_at ? "Revoked" : c.expires_at && c.expires_at < new Date() ? "Expired" : "Working");
  const proves = (c: (typeof creds)[number]) => (Array.isArray(c.fields) ? c.fields : []).map((f) => CRED_WORDS[String(f)] ?? String(f)).join(", ");
  return (
    <SettingsRoom id="record" title="Your record" sub="What shows, to whom, in which order; and what is attached to prove it."
      right={<><a className={LINE} href={`/record/${r.company.handle}`}>See it</a><a className={LINE} href={`/record/${r.company.handle}?as=public`}>See it as a stranger</a></>}>
      <div className="@container grid gap-6 min-w-0">
        <ActForm gate={gate()} action={A.setHeadlineAction} submit="Save headline" keep follow={false} className={`grid gap-4 max-w-[760px] ${FOOT}`}>
          <Field label="Headline"><Input name="headline" defaultValue={r.company.headline ?? ""} maxLength={160} /></Field>
          <Field label="Short summary"><Textarea name="summary" defaultValue={r.company.summary ?? ""} rows={2} maxLength={600} /></Field>
        </ActForm>

        <div className="grid gap-8 @3xl:grid-cols-2 @3xl:gap-6 items-start border-t border-line pt-6">
          <Well label="Who sees each field" sub="Each one saves the moment you change it." className="@container">
            {/* one choice a field, saved as it changes: sixteen selects each with its own Set button read as a form to fill (2026-10-23) */}
            <div className={LIST}>
              {HIDEABLE_FIELDS.map((f) => (
                <Instant open={canAct.ok} key={f} action={A.setVisibilityAction} className={fieldRow} statusClassName={fieldSaid}>
                  <input type="hidden" name="field" value={f} /><span className="min-w-0">{fieldWords(f)}</span>
                  <Select name="audience" aria-label={`Who sees ${fieldWords(f).toLowerCase()}`} defaultValue={r.visibility[f] ?? "public"} className="py-1.5 w-full">{AUDIENCE_CHOICES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}</Select>
                </Instant>
              ))}
              {/* with a score, who reads it is chosen once, in the Trust Score room above; without one, here */}
              {!r.score && <Instant open={canAct.ok} action={A.setScoreAudienceAction} className={fieldRow} statusClassName={fieldSaid}>
                <span>Trust Score</span><Select name="audience" aria-label="Who sees the Trust Score" defaultValue={r.company.score_audience} className="py-1.5 w-full">{AUDIENCE_CHOICES.filter((a) => a.value !== "nobody").map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}</Select>
              </Instant>}
            </div>
            <p className="text-[12.5px] text-ink-2">Delivered work, its figures, who it was for and the date you joined are worked out by Pantara, so everyone who opens the record sees them.</p>
          </Well>

          <Well label="Sections and order" sub="Drag a section, or use its arrows, to change where it sits. Each change saves at once.">
            <Instant open={canAct.ok} action={A.setSectionsAction} className="grid gap-2" statusClassName="justify-self-end min-h-0 empty:hidden">
              <SectionOrder disabled={!canAct.ok} items={r.sections.map((s) => ({ id: s.section, label: SECTION_WORDS[s.section], shown: s.shown, always: COMPUTED_SECTIONS.includes(s.section) }))} />
            </Instant>
            <p className="text-[12.5px] text-ink-2">Delivered work is worked out by Pantara, so it can be moved but never hidden.</p>
            <Rows>
              <Instant open={canAct.ok} action={A.attachProfileAction} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5" statusClassName="basis-full justify-end min-h-0 empty:hidden">
                <span className="grid gap-0.5 flex-1 min-w-0"><b className="text-[14.5px] font-[650]">{individual ? "Your personal profile" : "Personal profiles"}</b><span className="text-[13px] text-ink-2">{individual ? "Shown on your record." : "Shown alongside the company record."}</span></span>
                <Switch name="on" label={individual ? "Show your personal profile on your record" : "Show personal profiles alongside the company record"} defaultChecked={r.company.personal_profile_attached} />
              </Instant>
              <Instant open={canAct.ok} action={A.toggleViewersAction} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5" statusClassName="basis-full justify-end min-h-0 empty:hidden">
                <span className="grid gap-0.5 flex-1 min-w-0"><b className="text-[14.5px] font-[650]">Who opened your record</b><span className="text-[13px] text-ink-2">Tell me how many people opened it, and from where.</span></span>
                <Switch name="on" label="Show me how many people opened my record" defaultChecked={!!r.views} />
              </Instant>
            </Rows>
          </Well>
        </div>

        <div className="grid gap-8 @3xl:grid-cols-2 @3xl:gap-6 items-start border-t border-line pt-6">
          <div className="grid gap-8 min-w-0">
            <Well label="Documents" sub="A licence, a certificate or insurance, attached to your record." className="@container">
              {r.documents.length > 0 && <ul className={LIST}>{r.documents.map((d) => (
                <li key={d.id} className={`${ROW} flex flex-wrap items-center gap-x-3 gap-y-2`}>
                  <span className="grid gap-0.5 flex-1 min-w-0 text-[13.5px]">
                    <a href={`/f/${d.file_id}`} target="_blank" rel="noopener noreferrer" className="truncate font-semibold hover:underline">{d.title}</a>
                    <span className="text-[12.5px] text-ink-2">{DOC_KINDS.find(([v]) => v === d.kind)?.[1] ?? d.kind} · {fmtDate(d.created_at, actor.settings)}</span>
                  </span>
                  <ActForm gate={gate()} action={A.removeDocumentAction} submit="Remove" tone="line" follow={false} confirm={`Remove ${d.title} from your record? The file is deleted.`} className={SMALL}><input type="hidden" name="documentId" value={d.id} /></ActForm>
                </li>))}</ul>}
              <ActForm gate={gate()} action={A.uploadDocumentAction} submit="Upload" tone="line" follow={false} className={`grid gap-3 @md:grid-cols-[minmax(0,180px)_minmax(0,1fr)] ${FOOT}`}>
                <Field label="Kind"><Select name="kind" defaultValue="certificate">{DOC_KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
                <Field label="Title"><Input name="title" required maxLength={160} /></Field>
                <div className="col-span-full min-w-0"><Field label="File" hint={`${FILE_HINT}, up to 10 MB.`}><FileInput boxed name="file" required accept="application/pdf,image/png,image/jpeg,image/webp" /></Field></div>
              </ActForm>
            </Well>

            <Well label="Logo and photo" sub="Shown at the head of your record." className="@container">
              <div className="grid gap-3 @md:grid-cols-2">
                {(["logo", "photo"] as const).map((kind) => {
                  const id = kind === "logo" ? r.company.logo_file_id : r.company.photo_file_id;
                  return (
                    <div key={kind} className="grid gap-3 content-start rounded-[18px] border border-line p-4 min-w-0">
                      {id && (
                        <div className="flex flex-wrap items-center gap-3 min-w-0 text-[13.5px]">
                          {/* eslint-disable-next-line @next/next/no-img-element -- served by our own /f route, as on the record (record/Hero.tsx) */}
                          <img src={`/f/${id}`} alt={`Your ${kind}`} width={40} height={40} decoding="async" className="size-10 rounded-[10px] object-cover bg-sunk shrink-0" />
                          <span className="flex-1 min-w-0 font-semibold">{kind === "logo" ? "Logo" : "Photo"} on your record</span>
                          <ActForm gate={gate()} action={A.removeImageAction} submit="Remove" tone="line" follow={false} confirm={`Remove the ${kind}? The file is deleted.`} className={SMALL}><input type="hidden" name="kind" value={kind} /></ActForm>
                        </div>
                      )}
                      <ActForm gate={gate()} action={A.uploadImageAction} submit={kind === "logo" ? "Upload logo" : "Upload photo"} tone="line" follow={false} className={`grid gap-3 ${FOOT}`}>
                        <input type="hidden" name="kind" value={kind} />
                        <Field label={kind === "logo" ? "Logo" : "Photo"} hint={kind === "logo" ? IMAGE_HINT : `A person or a place, shown beside the logo. ${IMAGE_HINT}`}><FileInput boxed name="file" required accept="image/png,image/jpeg,image/webp" /></Field>
                      </ActForm>
                    </div>
                  );
                })}
              </div>
            </Well>

            <Well label="Licences" sub="Declared here; counted once somebody outside the company confirms it." className="@container">
              {r.licences.length > 0 && <ul className={LIST}>{r.licences.map((l) => (
                <li key={l.id} className={`${ROW} grid gap-0.5`}>
                  <span className="text-[13.5px] font-semibold [overflow-wrap:anywhere]">{l.kind} <span className="tabular-nums">{l.number}</span></span>
                  <span className="text-[12.5px] text-ink-2">{l.confirmed_at ? `Confirmed by ${confirmerWords(l.confirmed_by_name, l.confirmed_by_company) ?? "a person whose identity check passed"} on ${fmtDate(l.confirmed_at, actor.settings)}${l.confirmed_by_demo && !r.company.demo ? " · a demonstration company's confirmation, not counted" : ""}` : "Waiting for somebody outside the company to confirm it"}</span>
                </li>))}</ul>}
              <ActForm gate={gate()} action={A.declareLicenceAction} submit="Declare licence" tone="line" follow={false} className={`grid gap-3 @md:grid-cols-2 ${FOOT}`}>
                <Field label="Kind of licence" hint="Who issued it, e.g. SRA, FCA, an audit firm"><Input name="kind" required placeholder="e.g. FCA" /></Field>
                <Field label="Number"><Input name="number" required /></Field>
              </ActForm>
              {toConfirm.length > 0 && (
                <div className="grid gap-2.5 min-w-0">
                  <div className="grid gap-0.5"><h4 className="text-[14px] font-[650]">Licences you could confirm</h4><p className="text-[12.5px] text-ink-2">Of companies yours has finished work with, for them or as their client.</p></div>
                  <ul className={LIST}>{toConfirm.slice(0, 5).map((l) => (
                    <li key={l.id} className={`${ROW} flex flex-wrap items-center gap-x-3 gap-y-2`}>
                      <span className="flex-1 min-w-0 text-[13.5px] [overflow-wrap:anywhere]"><b className="font-semibold">{l.name}</b> · {l.kind} <span className="tabular-nums">{l.number}</span></span>
                      <ActForm gate={checked ? confirmAs : confirmGate()} action={A.confirmLicenceAction} submit="I confirm this" tone="line" follow={false} className={SMALL}><input type="hidden" name="licenceId" value={l.id} /></ActForm>
                    </li>))}</ul>
                </div>
              )}
            </Well>
          </div>

          <Well label="Credential links" sub="A signed page that proves the facts you pick, for anyone outside Pantara; it stops working on the date you set.">
            <ActForm gate={gate()} action={A.makeCredentialAction} submit="Make a link" tone="line" follow={false} className={`grid gap-4 ${FOOT}`}>
              {/* the name heads every credential, so it is not offered as a choice (walkthrough B5: unticking it changed nothing) */}
              <fieldset className="grid gap-2 min-w-0"><legend className="text-[13px] font-semibold text-ink-2 mb-2">What the link proves</legend><input type="hidden" name="fields" value="name" />
                <div className="flex gap-2 flex-wrap">
                  <span className="rounded-full border border-dashed border-line px-3.5 py-1.5 text-[13.5px] font-semibold text-ink-2">Name, always</span>
                  {CRED_FIELDS.map(([f, l]) => <Tick key={f} name="fields" value={f} label={l} on={f !== "identity"} />)}
                </div>
              </fieldset>
              <Field label="Stops working after" hint="A number of days, up to 365. Leave it empty and it works until you revoke it."><Input name="expiresInDays" type="number" min={1} max={365} placeholder="Days" /></Field>
            </ActForm>
            {creds.length > 0 && <ul className={LIST}>{creds.map((c) => {
              const state = credState(c);
              return (
                <li key={c.id} className={`${ROW} grid gap-3 py-3.5`}>
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid gap-0.5 min-w-0">
                      <b className="text-[14px] font-[650]">Link made {fmtDate(c.created_at, actor.settings)}</b>
                      <span className="text-[12.5px] text-ink-2">Proves {proves(c) || "the name"}{c.revoked_at ? "" : c.expires_at ? ` · ${state === "Expired" ? "stopped" : "stops"} ${fmtDate(c.expires_at, actor.settings)}` : " · no end date"}</span>
                    </span>
                    <span className={`shrink-0 inline-flex items-center h-6 px-2.5 rounded-full text-[12px] font-semibold ${state === "Working" ? "bg-verified-room text-verified-deep" : "bg-sunk text-ink-2"}`}>{state}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <a className={LINE} href={`/c/${c.token}`}>Open<span className="sr-only"> the link made {fmtDate(c.created_at, actor.settings)}</span></a>
                    {state === "Working" && <CopyLink path={`/c/${c.token}`} className={LINE} />}
                    <a className={LINE} href={`/c/${c.token}/file`} download>Download</a>
                    {!c.revoked_at && <ActForm gate={gate()} action={A.revokeCredentialAction} submit="Revoke" tone="line" follow={false} className={SMALL}><input type="hidden" name="credentialId" value={c.id} /></ActForm>}
                  </div>
                </li>
              );
            })}</ul>}
          </Well>
        </div>
        <p className="text-[12.5px] text-ink-2">Every file is checked when it arrives, up to 10 MB, and its link never shows where it is stored.</p>
      </div>
    </SettingsRoom>
  );
}
