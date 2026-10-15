import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { instantToWall } from "@/core/when";
import { allowed } from "@/core/authz";
import { jobByCode, jobTypes } from "@/modules/jobs/queries";
import { allFields } from "@/modules/companies/queries";
import { mySocieties, societyById } from "@/modules/societies/queries";
import { JobForm } from "@/modules/jobs/ui/JobForm";
import { Room, Display, Lead } from "@/ui/prim";
import { WhyNot } from "@/ui/WhyNot";
import { editAction } from "@/app/_actions/jobs";
import { STATE_LABEL } from "@/modules/jobs/schema";

export default async function EditJob({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/jobs/${code}/edit`);
  const job = await jobByCode(code, actor);
  if (!job) notFound();
  const can = allowed(actor, "job.poster", { companyId: job.company_id });
  if (!can.ok && actor.companyId !== job.company_id) notFound(); // another company has no such page
  if (!can.ok) return <div className="grid gap-6 pt-2 max-w-[860px]"><Room><Display>Edit {job.code}</Display><WhyNot why={can.why} className="mt-3" /></Room></div>; // a viewer on the posting company reads why
  const [fields, types, mine] = await Promise.all([allFields(), jobTypes(), actor.companyId ? mySocieties(actor.companyId) : []]);
  // the job's own room stays on the list even if the poster has left it, so saving never moves or exposes the job by accident
  const own = job.society_id && !mine.some((r) => r.id === job.society_id) ? await societyById(job.society_id) : null;
  const rooms = own ? [{ id: own.id, name: own.name }, ...mine] : mine;
  const editable = job.state === "open" && !job.holder_company_id;
  const local = instantToWall(job.deadline, actor.settings.timezone); // shown in the member's zone, as it was typed
  return (
    <div className="grid gap-6 pt-2 max-w-[860px]">
      <Room>
        <Display>Edit {job.code}</Display>
        <Lead className="mt-2">{editable ? "Every change is written to the job's history with your name and the time." : job.holder_company_id ? "Somebody holds this job; talk to them in the job room." : `This job is ${(STATE_LABEL[job.state] ?? job.state).toLowerCase()}; it cannot be edited.`}</Lead>
        {editable && <div className="mt-6"><JobForm action={editAction} submit="Save changes" hidden={{ jobId: job.id }} fields={fields} jobTypes={types} societies={rooms} values={{ title: job.title, description: job.description, fieldId: job.field_id, jobTypeCode: job.job_type_code, price: (Number(job.price) / 100).toFixed(2), currency: job.currency, deadline: local, criteria: job.criteria, paymentTerms: job.paymentTerms, visibility: job.visibility, societyId: job.society_id }} /></div>}
      </Room>
    </div>
  );
}
