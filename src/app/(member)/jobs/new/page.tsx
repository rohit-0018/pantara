import { routingOf } from "@/modules/jobs/route-queries";
import { fmtDate } from "@/core/when";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { draftById, draftsOf, templatesOf, jobTypes, typicalPrices, bulkPostAllowed } from "@/modules/jobs/queries";
import { BulkPost } from "@/modules/jobs/ui/post/BulkPost";
import { safeValues } from "@/modules/jobs/form";
import { allFields, companyById } from "@/modules/companies/queries";
import { mySocieties } from "@/modules/societies/queries";
import { JobForm, type FormValues } from "@/modules/jobs/ui/JobForm";
import { StartFrom } from "@/modules/jobs/ui/post/StartFrom";
import { Display, Lead, Button } from "@/ui/prim";
import { PRoom } from "@/ui/proto";
import "@/modules/jobs/ui/post/post.css";
import { WhyNot } from "@/ui/WhyNot";
import { postAction } from "@/app/_actions/jobs";
import { readParams, uuid, postCurrency } from "@/core/params";
import { toDecimalString, CURRENCIES } from "@/core/money";
import { currenciesOn } from "@/core/rail-words";

export const metadata = { title: "Post a job" };

export default async function NewJob({ searchParams }: { searchParams: Promise<{ draft?: string; template?: string; price?: string; field?: string; currency?: string; society?: string; invite?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/jobs/new");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Posting a job" />;
  const can = allowed(actor, "job.post", null);
  const quiet = can.ok ? can : { ok: false as const, why: "" }; // the page says why once, above the form
  const [fields, types, drafts, templates, rooms, typical, routing] = await Promise.all([allFields(), jobTypes(), draftsOf(actor.companyId), templatesOf(actor.companyId), mySocieties(actor.companyId), typicalPrices(), routingOf(actor)]);
  const draft = uuid(sp.draft) ? await draftById(sp.draft!, actor.companyId) : null;
  const template = sp.template ? templates.find((t) => t.id === sp.template) : null;
  const values = safeValues(draft?.body ?? template?.body ?? {}) as FormValues;
  // a carried price keeps its currency: a USD median is not £650. One in a currency the form does not take is not carried at all (27 S-12)
  const carried = postCurrency(sp.currency);
  if (sp.price && !values.price && (!sp.currency || (carried && currenciesOn().includes(carried)))) { values.price = sp.price; if (carried) values.currency = carried; }
  if (sp.field && !values.fieldId) values.fieldId = sp.field;
  if (!values.currency) values.currency = actor.settings.currency; // the member's currency, from settings, unless the draft or template says otherwise
  if (sp.society && rooms.some((r) => r.id === sp.society)) { values.visibility = "society"; values.societyId = sp.society; }
  const bulk = await bulkPostAllowed(actor.companyId); // House: post many from a spreadsheet (Plans doc)
  const invitee = sp.invite && /^[0-9a-f-]{36}$/.test(sp.invite) ? await companyById(sp.invite) : null; // post it to one company (SPEC §Posting · 5)
  if (values.price && /^\d+$/.test(values.price) && template) values.price = toDecimalString(values.price);
  return (
    <div className="grid gap-5 pt-2">
      {/* the title alone, no box (user 2026-11-27: "just post a job is enough"); a job offered to one company says where it goes */}
      <header className="grid gap-2">
        <Display>Post a job</Display>
        {invitee && <Lead>It goes to <b className="text-ink">{invitee.name}</b> directly, visible to members only, and is theirs the moment they accept.</Lead>}
      </header>
      {can.ok && <StartFrom gate={quiet} current={draft?.id ?? template?.id} templates={templates.map((t) => ({ id: t.id, name: t.name }))}
        drafts={drafts.map((d) => ({ id: d.id, title: (d.body as FormValues).title || "Untitled draft", when: fmtDate(d.updated_at, actor.settings) }))} />}
      {can.ok && bulk && !invitee && <BulkPost fields={fields.map((f) => ({ id: f.id, name: f.name }))} currencies={CURRENCIES} currency={actor.settings.currency ?? "GBP"} />}
      {!can.ok ? <WhyNot why={can.why} /> : (
        <div id="job-form" tabIndex={-1} className="outline-none scroll-mt-4"><PRoom tone="sunk" flush className="max-sm:!bg-transparent sm:p-5 md:p-7">
          {/* keyed by draft or template: its fields keep their first values when a chip changes the URL (QA W2 2026-10-22) */}
          <JobForm key={draft?.id ?? template?.id ?? "blank"} offer={!invitee} routing={routing} ownHandle={actor.companyHandle} societies={rooms} action={postAction} submit={invitee ? `Post it to ${invitee.name}` : "Post it"} values={values} fields={fields} jobTypes={types} typical={typical}
            hidden={{ ...(draft ? { draftId: draft.id } : {}), ...(template ? { templateId: template.id } : {}), ...(invitee ? { inviteCompanyId: invitee.id } : {}) }}
            secondary={<Button type="submit" name="intent" value="draft" formNoValidate tone="line">{draft ? "Save draft again" : "Save as draft"}</Button>} />
        </PRoom></div>
      )}
    </div>
  );
}
