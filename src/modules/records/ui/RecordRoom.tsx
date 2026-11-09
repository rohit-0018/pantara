// Settings → Record: what shows, to whom, in which order; documents, licences, credentials (SPEC §How a record looks · 1–7, 10).
import type { Actor } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { HIDEABLE_FIELDS, AUDIENCE_CHOICES, fieldWords } from "@/core/visibility";
import { recordFor, credentialsOf, licencesToConfirm, personCheckPassed } from "../queries";
import { COMPUTED_SECTIONS, SECTION_WORDS, confirmerWords } from "../schema";
import { fmtDate } from "@/core/when";
import { Field, Input, Select, Textarea, Mono, Pill } from "@/ui/prim";
import { FileInput } from "@/ui/FileInput";
import { PRoom, Label, H } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { InstantForm } from "@/ui/InstantForm";
import type { FormAction } from "@/ui/ActForm";
import { Switch } from "@/ui/Switch";
import { Tick } from "@/modules/accounts/ui/onboarding/Tick";
import { SectionOrder } from "./SectionOrder";
import * as A from "@/app/_actions/records";

const DOC_KINDS = [["licence", "Licence"], ["certificate", "Certificate"], ["insurance", "Insurance"], ["other", "Something else"]] as const;
const CRED_FIELDS = [["score", "Trust Score"], ["deliveries", "Delivered work"], ["fields", "Fields"], ["licences", "Licences"], ["identity", "Identity checks"]] as const;
const FILE_HINT = "PDF, PNG, JPEG or WebP";
const IMAGE_HINT = "PNG, JPEG or WebP, up to 10 MB.";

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
  return (
    <PRoom id="record" className="grid gap-6">
      <H mark="var(--color-d-in)" right={<><a className="underline text-[13px]" href={`/record/${r.company.handle}`}>See it</a><a className="underline text-[13px]" href={`/record/${r.company.handle}?as=public`}>See it as a stranger</a></>} sub="What shows, to whom, in which order; and what is attached to prove it.">Your record</H>
      <ActForm gate={gate()} action={A.setHeadlineAction} submit="Save headline" keep tone="dark" className="grid gap-3 rounded-[20px] bg-sunk p-5" follow={false}>
        <Field label="Headline"><Input name="headline" defaultValue={r.company.headline ?? ""} maxLength={160} /></Field>
        <Field label="Short summary"><Textarea name="summary" defaultValue={r.company.summary ?? ""} rows={2} maxLength={600} /></Field>
      </ActForm>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-[20px] bg-sunk p-5 min-w-0" style={{ boxShadow: "inset 0 4px 0 var(--color-d-in)" }}>
          <Label>Who sees each field</Label>
          <p className="text-[12.5px] text-ink-2 mt-1">Each one saves the moment you change it.</p>
          {/* one choice a field, saved as it changes: sixteen selects each with its own Set button read as a form to fill (2026-10-23) */}
          <div className="grid mt-2 [&>*+*]:border-t [&>*+*]:border-line-2">{HIDEABLE_FIELDS.map((f) => (
            <Instant open={canAct.ok} key={f} action={A.setVisibilityAction} className="grid min-[480px]:grid-cols-[minmax(0,1fr)_minmax(0,210px)] gap-x-3 gap-y-1 items-center py-1.5 text-[13.5px]" statusClassName="min-[480px]:col-span-2 justify-self-end min-h-0 empty:hidden">
              <input type="hidden" name="field" value={f} /><span className="min-w-0">{fieldWords(f)}</span>
              <Select name="audience" aria-label={`Who sees ${fieldWords(f).toLowerCase()}`} defaultValue={r.visibility[f] ?? "public"} className="py-1.5 w-full">{AUDIENCE_CHOICES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}</Select>
            </Instant>
          ))}
          {/* with a score, who reads it is chosen once, in the Trust Score room above; without one, here */}
          {!r.score && <Instant open={canAct.ok} action={A.setScoreAudienceAction} className="grid min-[480px]:grid-cols-[minmax(0,1fr)_minmax(0,210px)] gap-x-3 gap-y-1 items-center py-1.5 text-[13.5px]" statusClassName="min-[480px]:col-span-2 justify-self-end min-h-0 empty:hidden">
            <span>Trust Score</span><Select name="audience" aria-label="Who sees the Trust Score" defaultValue={r.company.score_audience} className="py-1.5 w-full">{AUDIENCE_CHOICES.filter((a) => a.value !== "nobody").map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}</Select>
          </Instant>}
          </div>
          <p className="text-[12px] text-ink-2 mt-2">Delivered work, its figures, who it was for and the date you joined are worked out by Pantara, so everyone who opens the record sees them.</p>
        </div>
        <div className="rounded-[20px] bg-sunk p-5 min-w-0 grid content-start gap-3" style={{ boxShadow: "inset 0 4px 0 var(--color-brand)" }}>
          <div><Label>Sections and order</Label><p className="text-[12.5px] text-ink-2 mt-1">Drag a section, or use its arrows, to change where it sits. Each change saves at once.</p></div>
          <Instant open={canAct.ok} action={A.setSectionsAction} className="grid gap-1.5">
            <SectionOrder disabled={!canAct.ok} items={r.sections.map((s) => ({ id: s.section, label: SECTION_WORDS[s.section], shown: s.shown, always: COMPUTED_SECTIONS.includes(s.section) }))} />
          </Instant>
          <p className="text-[12px] text-ink-2">Delivered work is worked out by Pantara, so it can be moved but never hidden.</p>
          <div className="grid rounded-[16px] bg-surface [&>*+*]:border-t [&>*+*]:border-line-2">
            <Instant open={canAct.ok} action={A.attachProfileAction} className="flex flex-wrap items-center gap-3 px-4 py-3 text-[13.5px]" statusClassName="basis-full justify-end min-h-0 empty:hidden">
              <span className="flex-1 min-w-0">{r.company.kind === "individual" ? "Show your personal profile on your record" : "Show personal profiles alongside the company record"}</span>
              <Switch name="on" label={r.company.kind === "individual" ? "Show your personal profile on your record" : "Show personal profiles alongside the company record"} defaultChecked={r.company.personal_profile_attached} />
            </Instant>
            <Instant open={canAct.ok} action={A.toggleViewersAction} className="flex flex-wrap items-center gap-3 px-4 py-3 text-[13.5px]" statusClassName="basis-full justify-end min-h-0 empty:hidden">
              <span className="flex-1 min-w-0">Tell me how many people opened my record, and from where</span>
              <Switch name="on" label="Show me how many people opened my record" defaultChecked={!!r.views} />
            </Instant>
          </div>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-[20px] bg-sunk p-5 min-w-0" style={{ boxShadow: "inset 0 4px 0 var(--color-d-le)" }}>
          <Label>Documents</Label>
          {r.documents.length > 0 && <ul className="mt-2 grid gap-1.5">{r.documents.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[14px] bg-surface px-3.5 py-2 text-[13px]">
              <a href={`/f/${d.file_id}`} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 truncate font-semibold hover:underline">{d.title}</a>
              <span className="text-ink-2">{DOC_KINDS.find(([v]) => v === d.kind)?.[1] ?? d.kind} · {fmtDate(d.created_at, actor.settings)}</span>
              <ActForm gate={gate()} action={A.removeDocumentAction} submit="Remove" tone="line" follow={false} confirm={`Remove ${d.title} from your record? The file is deleted.`} className="[&>div]:mt-0"><input type="hidden" name="documentId" value={d.id} /></ActForm>
            </li>))}</ul>}
          <ActForm gate={gate()} action={A.uploadDocumentAction} submit="Upload" tone="line" follow={false} className="mt-2 grid gap-2">
            <Field label="Kind"><Select name="kind" defaultValue="certificate">{DOC_KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
            <Field label="Title"><Input name="title" required maxLength={160} /></Field>
            <Field label="File" hint={`${FILE_HINT}, up to 10 MB.`}><FileInput name="file" required accept="application/pdf,image/png,image/jpeg,image/webp" /></Field>
          </ActForm>
          {(["logo", "photo"] as const).map((kind) => { const id = kind === "logo" ? r.company.logo_file_id : r.company.photo_file_id; return id && (
            <div key={kind} className="mt-3 flex flex-wrap items-center gap-3 rounded-[14px] bg-surface px-3.5 py-2 text-[13px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- served by our own /f route, as on the record (record/Hero.tsx) */}
              <img src={`/f/${id}`} alt={`Your ${kind}`} width={40} height={40} decoding="async" className="size-10 rounded-[10px] object-cover bg-sunk shrink-0" />
              <span className="flex-1 font-semibold">{kind === "logo" ? "Logo" : "Photo"} on your record</span>
              <ActForm gate={gate()} action={A.removeImageAction} submit="Remove" tone="line" follow={false} confirm={`Remove the ${kind}? The file is deleted.`} className="[&>div]:mt-0"><input type="hidden" name="kind" value={kind} /></ActForm>
            </div>); })}
          <ActForm gate={gate()} action={A.uploadImageAction} submit="Upload logo" tone="line" follow={false} className="mt-3 grid gap-2"><input type="hidden" name="kind" value="logo" /><Field label="Logo" hint={IMAGE_HINT}><FileInput name="file" required accept="image/png,image/jpeg,image/webp" /></Field></ActForm>
          <ActForm gate={gate()} action={A.uploadImageAction} submit="Upload photo" tone="line" follow={false} className="mt-3 grid gap-2"><input type="hidden" name="kind" value="photo" /><Field label="Photo" hint={`A person or a place, shown beside the logo. ${IMAGE_HINT}`}><FileInput name="file" required accept="image/png,image/jpeg,image/webp" /></Field></ActForm>
          <ActForm gate={gate()} action={A.declareLicenceAction} submit="Declare licence" tone="line" follow={false} className="mt-3 grid grid-cols-2 gap-2"><Field label="Kind of licence" hint="Who issued it, e.g. SRA, FCA, an audit firm"><Input name="kind" required placeholder="e.g. FCA" /></Field><Field label="Number"><Input name="number" required /></Field></ActForm>
          {r.licences.length > 0 && <ul className="mt-2 text-[12.5px] grid gap-1">{r.licences.map((l) => <li key={l.id}>{l.kind.toUpperCase()} <Mono className="whitespace-nowrap">{l.number}</Mono> · {l.confirmed_at ? `confirmed by ${confirmerWords(l.confirmed_by_name, l.confirmed_by_company) ?? "a person whose identity check passed"} on ${fmtDate(l.confirmed_at, actor.settings)}${l.confirmed_by_demo && !r.company.demo ? " · a demonstration company's confirmation, not counted" : ""}` : "waiting for somebody outside the company to confirm it"}</li>)}</ul>}
        </div>
        <div className="rounded-[20px] bg-sunk p-5 min-w-0" style={{ boxShadow: "inset 0 4px 0 var(--color-verified)" }}>
          <Label>Credential links</Label>
          <p className="text-[12.5px] text-ink-2 mt-1">A signed page that proves the facts you pick, for anyone outside Pantara; it stops working on the date you set.</p>
          <ActForm gate={gate()} action={A.makeCredentialAction} submit="Make a link" tone="line" follow={false} className="mt-2 grid gap-3 text-[13px]">
            {/* the name heads every credential, so it is not offered as a choice (walkthrough B5: unticking it changed nothing) */}
            <fieldset className="flex gap-2 flex-wrap"><legend className="sr-only">What the link proves</legend><input type="hidden" name="fields" value="name" />
              <span className="rounded-full bg-surface px-3.5 py-1.5 text-[13.5px] font-semibold text-ink-2">Name, always</span>
              {CRED_FIELDS.map(([f, l]) => <Tick key={f} name="fields" value={f} label={l} on={f !== "identity"} />)}</fieldset>
            <Field label="Stops working after" hint="A number of days, up to 365. Leave it empty and it works until you revoke it."><Input name="expiresInDays" type="number" min={1} max={365} placeholder="Days" /></Field>
          </ActForm>
          {creds.length > 0 && <ul className="mt-2 grid gap-1 text-[12.5px]">{creds.map((c) => <li key={c.id} className="flex items-center gap-2 flex-wrap"><a className="underline" href={`/c/${c.token}`}><Mono>/c/{c.token}</Mono></a> <a className="underline" href={`/c/${c.token}/file`} download>Download</a> <Pill>{c.revoked_at ? "Revoked" : c.expires_at && c.expires_at < new Date() ? "Expired" : "Working"}</Pill>{!c.revoked_at && <ActForm gate={gate()} action={A.revokeCredentialAction} submit="Revoke" tone="line" follow={false}><input type="hidden" name="credentialId" value={c.id} /></ActForm>}</li>)}</ul>}
          {toConfirm.length > 0 && <div className="mt-4"><Label>Licences you could confirm</Label><p className="text-[12px] text-ink-2 mt-1">Of companies yours has finished work with, for them or as their client.</p><ul className="mt-2 grid gap-1 text-[12.5px]">{toConfirm.slice(0, 5).map((l) => <li key={l.id} className="flex items-center gap-2 flex-wrap">{l.name} · {l.kind.toUpperCase()} <Mono className="whitespace-nowrap">{l.number}</Mono><ActForm gate={checked ? confirmAs : confirmGate()} action={A.confirmLicenceAction} submit="I confirm this" tone="line" follow={false}><input type="hidden" name="licenceId" value={l.id} /></ActForm></li>)}</ul></div>}
        </div>
      </div>
      <p className="text-[12.5px] text-ink-2">Every file is checked when it arrives, up to 10 MB, and its link never shows where it is stored.</p>
    </PRoom>
  );
}
