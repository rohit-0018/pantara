// Settings → Record: what shows, to whom, in which order; documents, licences, credentials (SPEC §How a record looks · 1–7, 10).
import type { Actor } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { HIDEABLE_FIELDS, fieldWords } from "@/core/visibility";
import { recordFor, credentialsOf, licencesToConfirm, personCheckPassed } from "../queries";
import { SECTIONS, COMPUTED_SECTIONS, SECTION_WORDS, confirmerWords } from "../schema";
import { fmtDate } from "@/core/when";
import { Field, Input, Select, Textarea, Mono, Pill } from "@/ui/prim";
import { PRoom, Label, H } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { OrderList } from "@/ui/OrderList";
import * as A from "@/app/_actions/records";

export async function RecordRoom({ actor }: { actor: Actor }) {
  if (!actor.companyHandle || !actor.companyId) return null;
  const canAct = allowed(actor, "company.act", null); // a viewer reads the record room; the forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page
  const [r, creds, toConfirm, checked] = await Promise.all([recordFor(actor.companyHandle, actor), credentialsOf(actor.companyId), actor.verified ? licencesToConfirm(actor.personId) : [], personCheckPassed(actor.personId)]);
  // confirming names the person, so the act wants their passed identity check; without one the button gives way to the reason, once
  const confirmGate = sayOnce(checked ? { ok: true } : { ok: false, why: "Pass an identity check before confirming somebody's licence; the confirmation names you (Settings → Verification)." });
  if (!r) return null;
  return (
    <PRoom id="record" className="grid gap-6">
      <H right={<><a className="underline text-[13px]" href={`/record/${r.company.handle}`}>see it</a><a className="underline text-[13px]" href={`/record/${r.company.handle}?as=public`}>as a stranger</a></>} sub="What shows, to whom, in which order; and what is attached to prove it.">Your record</H>
      <ActForm gate={gate()} action={A.setHeadlineAction} submit="Save headline" keep tone="dark" className="grid gap-3 rounded-[20px] bg-sunk p-5" follow={false}>
        <Field label="Headline"><Input name="headline" defaultValue={r.company.headline ?? ""} maxLength={160} /></Field>
        <Field label="Short summary"><Textarea name="summary" defaultValue={r.company.summary ?? ""} rows={2} maxLength={600} /></Field>
      </ActForm>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-[20px] bg-sunk p-5 min-w-0">
          <Label>Who sees each field</Label>
          <div className="grid gap-1.5 mt-2">{HIDEABLE_FIELDS.map((f) => (
            <ActForm gate={gate()} key={f} action={A.setVisibilityAction} submit="Set" keep tone="line" follow={false} className="grid grid-cols-[1fr_130px_auto] gap-2 items-center text-[13px]">
              <input type="hidden" name="field" value={f} /><span>{fieldWords(f)}</span>
              <Select name="audience" aria-label={`Who sees ${fieldWords(f).toLowerCase()}`} defaultValue={r.visibility[f] ?? "public"} className="py-1.5"><option value="public">everyone</option><option value="members">members</option><option value="counterparties">counterparties</option><option value="nobody">nobody</option></Select>
            </ActForm>
          ))}</div>
          <p className="text-[12px] text-ink-2 mt-2">The score, deliveries, concentration and &quot;since&quot; are computed and cannot be hidden.</p>
          <ActForm gate={gate()} action={A.setScoreAudienceAction} submit="Set" keep tone="line" follow={false} className="mt-3 grid grid-cols-[1fr_130px_auto] gap-2 items-center text-[13px]"><span>score</span><Select name="audience" aria-label="Who sees the score" defaultValue={r.company.score_audience} className="py-1.5"><option value="public">everyone</option><option value="members">members</option><option value="counterparties">counterparties</option></Select></ActForm>
        </div>
        <div className="rounded-[20px] bg-sunk p-5 min-w-0">
          <Label>Sections and order</Label>
          <ActForm gate={gate()} action={A.setSectionsAction} submit="Save order" tone="line" follow={false} className="mt-2 grid gap-2 text-[13px]">
            <div><div className="text-[12.5px] text-ink-2 mb-1">Order, first to last</div><OrderList name="order" items={r.sections.map((s) => ({ id: s.section, label: SECTION_WORDS[s.section] }))} /></div>
            <div className="grid gap-1"><div className="text-[12.5px] text-ink-2">Shown on your record</div>{SECTIONS.map((s) => COMPUTED_SECTIONS.includes(s)
              ? <label key={s} className="flex gap-2 text-ink-2"><input type="checkbox" checked disabled readOnly />{SECTION_WORDS[s]}, always shown</label>
              : <label key={s} className="flex gap-2"><input type="checkbox" name="shown" value={s} defaultChecked={r.sections.find((x) => x.section === s)?.shown ?? true} />{SECTION_WORDS[s]}</label>)}</div>
            <p className="text-[12px] text-ink-2">Your delivered work, its figures and concentration, and the score are computed by Pantara, so they cannot be hidden to flatter the record. You choose only who reads the score, under Who sees each field.</p>
          </ActForm>
          <ActForm gate={gate()} action={A.attachProfileAction} submit="Save" keep tone="line" follow={false} className="mt-3"><label className="flex gap-2 text-[13px]"><input type="checkbox" name="on" defaultChecked={r.company.personal_profile_attached} /> {r.company.kind === "individual" ? "Show your personal profile on your record" : "Show personal profiles alongside the company record"}</label></ActForm>
          <ActForm gate={gate()} action={A.toggleViewersAction} submit="Save" keep tone="line" follow={false} className="mt-2"><label className="flex gap-2 text-[13px]"><input type="checkbox" name="on" defaultChecked={!!r.views} /> Show me how many people opened my record, and from where</label></ActForm>
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-[20px] bg-sunk p-5 min-w-0">
          <Label>Documents</Label>
          <ActForm gate={gate()} action={A.uploadDocumentAction} submit="Upload" tone="line" follow={false} className="mt-2 grid gap-2">
            <Field label="Kind"><Select name="kind" defaultValue="certificate"><option value="licence">licence</option><option value="certificate">certificate</option><option value="insurance">insurance</option><option value="other">other</option></Select></Field>
            <Field label="Title"><Input name="title" required maxLength={160} /></Field>
            <Field label="File (PDF, PNG, JPEG, WebP; 10 MB)"><input type="file" name="file" required accept="application/pdf,image/png,image/jpeg,image/webp" className="text-[13px]" /></Field>
          </ActForm>
          <ActForm gate={gate()} action={A.uploadImageAction} submit="Upload logo" tone="line" follow={false} className="mt-3 grid gap-2"><input type="hidden" name="kind" value="logo" /><Field label="Logo (PNG, JPEG, WebP)"><input type="file" name="file" required accept="image/png,image/jpeg,image/webp" className="text-[13px]" /></Field></ActForm>
          <ActForm gate={gate()} action={A.uploadImageAction} submit="Upload photo" tone="line" follow={false} className="mt-3 grid gap-2"><input type="hidden" name="kind" value="photo" /><Field label="Photo (PNG, JPEG, WebP): a person or a place, shown beside the logo"><input type="file" name="file" required accept="image/png,image/jpeg,image/webp" className="text-[13px]" /></Field></ActForm>
          <ActForm gate={gate()} action={A.declareLicenceAction} submit="Declare licence" tone="line" follow={false} className="mt-3 grid grid-cols-2 gap-2"><Field label="Kind (sra, fca, audit-firm…)"><Input name="kind" required /></Field><Field label="Number"><Input name="number" required /></Field></ActForm>
          {r.licences.length > 0 && <ul className="mt-2 text-[12.5px] grid gap-1">{r.licences.map((l) => <li key={l.id}>{l.kind.toUpperCase()} <Mono className="whitespace-nowrap">{l.number}</Mono> · {l.confirmed_at ? `confirmed by ${confirmerWords(l.confirmed_by_name, l.confirmed_by_company) ?? "a person whose identity check passed"} on ${fmtDate(l.confirmed_at, actor.settings)}${l.confirmed_by_demo && !r.company.demo ? " · a demonstration company's confirmation, not counted" : ""}` : "waiting for somebody outside the company to confirm"}</li>)}</ul>}
        </div>
        <div className="rounded-[20px] bg-sunk p-5 min-w-0">
          <Label>Credential links</Label>
          <p className="text-[12.5px] text-ink-2 mt-1">A signed page that proves the facts you tick, for anyone outside Pantara; it stops working on the date you set.</p>
          <ActForm gate={gate()} action={A.makeCredentialAction} submit="Make a link" tone="line" follow={false} className="mt-2 grid gap-2 text-[13px]">
            {/* the name heads every credential, so it is not offered as a choice (walkthrough B5: unticking it changed nothing) */}
            <div className="flex gap-3 flex-wrap"><input type="hidden" name="fields" value="name" /><label className="flex gap-1 text-ink-2"><input type="checkbox" checked disabled readOnly />name, always</label>{(["score", "deliveries", "fields", "licences", "identity"] as const).map((f) => <label key={f} className="flex gap-1"><input type="checkbox" name="fields" value={f} defaultChecked={f !== "identity"} />{f === "identity" ? "identity checks" : f}</label>)}</div>
            <Field label="Expires in days (optional)"><Input name="expiresInDays" type="number" min={1} max={365} /></Field>
          </ActForm>
          {creds.length > 0 && <ul className="mt-2 grid gap-1 text-[12.5px]">{creds.map((c) => <li key={c.id} className="flex items-center gap-2 flex-wrap"><a className="underline" href={`/c/${c.token}`}><Mono>/c/{c.token}</Mono></a> <a className="underline" href={`/c/${c.token}/file`} download>file</a> <Pill>{c.revoked_at ? "revoked" : c.expires_at && c.expires_at < new Date() ? "expired" : "valid"}</Pill>{!c.revoked_at && <ActForm gate={gate()} action={A.revokeCredentialAction} submit="Revoke" tone="line" follow={false}><input type="hidden" name="credentialId" value={c.id} /></ActForm>}</li>)}</ul>}
          {toConfirm.length > 0 && <div className="mt-4"><Label>Licences you could confirm</Label><ul className="mt-2 grid gap-1 text-[12.5px]">{toConfirm.slice(0, 5).map((l) => <li key={l.id} className="flex items-center gap-2 flex-wrap">{l.name} · {l.kind.toUpperCase()} <Mono className="whitespace-nowrap">{l.number}</Mono><ActForm gate={checked ? gate() : confirmGate()} action={A.confirmLicenceAction} submit="I confirm this" tone="line" follow={false}><input type="hidden" name="licenceId" value={l.id} /></ActForm></li>)}</ul></div>}
        </div>
      </div>
      <p className="text-[12.5px] text-ink-2">Upload instead of typing: documents are checked by their bytes, capped at 10 MB, and served without exposing where they are stored.</p>
    </PRoom>
  );
}
