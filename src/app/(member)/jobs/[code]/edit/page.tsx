import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { instantToWall } from "@/core/when";
import { allowed } from "@/core/authz";
import { jobByCode, jobTypes, typicalPrices } from "@/modules/jobs/queries";
import { allFields } from "@/modules/companies/queries";
import { mySocieties, societyById } from "@/modules/societies/queries";
import { JobForm } from "@/modules/jobs/ui/JobForm";
import { Room, Display, Lead } from "@/ui/prim";
import { PRoom } from "@/ui/proto";
import "@/modules/jobs/ui/post/post.css";
import { WhyNot } from "@/ui/WhyNot";
import { editAction } from "@/app/_actions/jobs";
import { STATE_LABEL } from "@/modules/jobs/schema";
import { toDecimalString } from "@/core/money";

/** "Edit J-PRAAACT", not just "Pantara" (25 X-5). */
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  return { title: /^J-[A-Z0-9]{2,8}$/i.test(code) ? `Edit ${code.toUpperCase()}` : "Edit a job" };
}

export default async function EditJob({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/jobs/${code}/edit`);
  const job = await jobByCode(code, actor);
  if (!job) notFound();
  const can = allowed(actor, "job.poster", { companyId: job.company_id });
  if (!can.ok && actor.companyId !== job.company_id) notFound(); // another company has no such page
  if (!can.ok) return <div className="grid gap-6 pt-2 max-w-[860px]"><Room><Display>Edit {job.code}</Display><WhyNot why={can.why} className="mt-3" /></Room></div>; // a viewer on the posting company reads why
  const [fields, types, mine, typical] = await Promise.all([allFields(), jobTypes(), actor.companyId ? mySocieties(actor.companyId) : [], typicalPrices()]);
  // the job's own room stays on the list even if the poster has left it, so saving never moves or exposes the job by accident
  const own = job.society_id && !mine.some((r) => r.id === job.society_id) ? await societyById(job.society_id) : null;
  const rooms = own ? [{ id: own.id, name: own.name }, ...mine] : mine;
  const editable = job.state === "open" && !job.holder_company_id;
  const local = instantToWall(job.deadline, actor.settings.timezone); // shown in the member's zone, as it was typed
  return (
    <div className="grid gap-5 pt-2">
      <header className="post-hero room-grain grid gap-2">
        <Display>Edit {job.code}</Display>
        <Lead>{editable ? "Every change is written to the job's history with your name and the time." : job.holder_company_id ? <>{job.holder_name ?? "Somebody"} holds this job, so its terms are fixed. {job.room_id ? <>Talk to them in <Link className="underline" href={`/inbox/${job.room_id}`}>the job room</Link>.</> : "Talk to them in the job room."}</> : `This job is ${(STATE_LABEL[job.state] ?? job.state).toLowerCase()}; it cannot be edited.`}</Lead>
        {!editable && <p className="text-[13.5px]"><Link className="underline font-semibold" href={`/jobs/${job.code}`}>Back to {job.code}</Link></p> /* the page was a dead end once somebody held the job */}
      </header>
      {editable && (
        <PRoom tone="sunk" flush className="max-sm:!bg-transparent sm:p-5 md:p-7">
          <JobForm action={editAction} submit="Save changes" hidden={{ jobId: job.id }} fields={fields} jobTypes={types} societies={rooms} typical={typical} code={job.code} values={{ title: job.title, description: job.description, fieldId: job.field_id, jobTypeCode: job.job_type_code, price: toDecimalString(job.price), currency: job.currency, deadline: local, criteria: job.criteria, paymentTerms: job.paymentTerms, visibility: job.visibility, societyId: job.society_id, cardBg: job.card_bg === null ? "" : String(job.card_bg) }} />
        </PRoom>
      )}
    </div>
  );
}
