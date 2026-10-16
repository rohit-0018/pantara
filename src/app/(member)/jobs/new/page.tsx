import { fmtDate } from "@/core/when";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { draftById, draftsOf, templatesOf, jobTypes } from "@/modules/jobs/queries";
import { safeValues } from "@/modules/jobs/form";
import { allFields, companyById } from "@/modules/companies/queries";
import { mySocieties } from "@/modules/societies/queries";
import { JobForm, type FormValues } from "@/modules/jobs/ui/JobForm";
import { Room, Display, Lead, Card, Meta, Field, Input, Button } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { postAction, deleteDraftAction, postFromTemplateAction, deleteTemplateAction } from "@/app/_actions/jobs";

export const metadata = { title: "Post a job" };

export default async function NewJob({ searchParams }: { searchParams: Promise<{ draft?: string; template?: string; price?: string; field?: string; society?: string; invite?: string }> }) {
  const sp = await searchParams;
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/jobs/new");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Posting a job" />;
  const can = allowed(actor, "job.post", null);
  const quiet = can.ok ? can : { ok: false as const, why: "" }; // the page says why once, above the form
  const [fields, types, drafts, templates, rooms] = await Promise.all([allFields(), jobTypes(), draftsOf(actor.companyId), templatesOf(actor.companyId), mySocieties(actor.companyId)]);
  const draft = sp.draft ? await draftById(sp.draft, actor.companyId) : null;
  const template = sp.template ? templates.find((t) => t.id === sp.template) : null;
  const values = safeValues(draft?.body ?? template?.body ?? {}) as FormValues;
  if (sp.price && !values.price) values.price = sp.price;
  if (sp.field && !values.fieldId) values.fieldId = sp.field;
  if (!values.currency) values.currency = actor.settings.currency; // the member's currency, from settings, unless the draft or template says otherwise
  if (sp.society && rooms.some((r) => r.id === sp.society)) { values.visibility = "society"; values.societyId = sp.society; }
  const invitee = sp.invite && /^[0-9a-f-]{36}$/.test(sp.invite) ? await companyById(sp.invite) : null; // post it to one company (SPEC §Posting · 5)
  if (values.price && /^\d+$/.test(values.price) && template) values.price = (Number(values.price) / 100).toFixed(2);
  return (
    <div className="grid gap-6 pt-2 max-w-[860px]">
      <Room>
        <Display>Post a job</Display>
        <Lead className="mt-2">{invitee ? <>Say what you need, what it pays, and when. It goes to <b>{invitee.name}</b> directly, visible to members only, and is theirs the moment they accept.</> : "Say what you need, what it pays, and when. It is on the market the moment you post it."}</Lead>
        {!can.ok ? <p className="mt-4 text-[14px] text-disputed-deep">{can.why}</p> : (
          <div className="mt-6">
            <JobForm societies={rooms} action={postAction} submit={invitee ? `Post it to ${invitee.name}` : "Post it"} values={values} fields={fields} jobTypes={types} hidden={{ ...(draft ? { draftId: draft.id } : {}), ...(template ? { templateId: template.id } : {}), ...(invitee ? { inviteCompanyId: invitee.id } : {}) }} secondary={<div className="flex items-center gap-3 flex-wrap"><Button type="submit" name="intent" value="draft" formNoValidate tone="quiet">{draft ? "Save draft again" : "Save as draft"}</Button><span className="text-[12.5px] text-ink-3">Not ready? A draft keeps everything typed here under Drafts.</span></div>} />
          </div>
        )}
      </Room>
      {(drafts.length > 0 || templates.length > 0) && (
        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <Meta>Drafts</Meta>
            {drafts.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None.</p> : <ul className="mt-2 grid gap-2 text-[13px]">{drafts.map((d) => <li key={d.id} className="flex items-center justify-between gap-2"><a className="underline" href={`/jobs/new?draft=${d.id}`}>{((d.body as FormValues).title || "Untitled draft")}</a><span className="text-ink-3">{fmtDate(d.updated_at, actor.settings)}</span><ActForm gate={quiet} action={deleteDraftAction} submit="Discard" tone="line" follow={false}><input type="hidden" name="draftId" value={d.id} /></ActForm></li>)}</ul>}
          </Card>
          <Card>
            <Meta>Templates</Meta>
            {templates.length === 0 ? <p className="text-[13px] text-ink-3 mt-2">None. Save one from a posted job.</p> : <ul className="mt-2 grid gap-3 text-[13px]">{templates.map((t) => (
              <li key={t.id}>
                <div className="flex items-center justify-between gap-2"><b>{t.name}</b><a className="underline" href={`/jobs/new?template=${t.id}`}>Open in the form</a></div>
                <ActForm gate={quiet} action={postFromTemplateAction} submit="Post now" tone="line" className="mt-1 grid grid-cols-[1fr_1fr_auto] gap-2 items-end"><input type="hidden" name="templateId" value={t.id} /><Field label="Deadline"><Input name="deadline" type="datetime-local" /></Field><Field label="Price (optional)"><Input name="price" inputMode="decimal" /></Field></ActForm>
                <ActForm gate={quiet} action={deleteTemplateAction} submit="Remove" tone="line" follow={false} className="mt-1"><input type="hidden" name="templateId" value={t.id} /></ActForm>
              </li>
            ))}</ul>}
          </Card>
        </div>
      )}
    </div>
  );
}
