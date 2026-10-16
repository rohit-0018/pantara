// Post (legacy/src/app/make "Post the block"): every row becomes a project with the dependencies above, or a single row posts on
// its own. The same fields the act has always read: title, deadline, when funds are held, who sees the jobs, which rows go.
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { PRoom, H } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { postPlanAction } from "@/app/_actions/studio";

export function PlanPost({ plan, actor }: { plan: { id: string; objective: string; rows: { seq: number; title: string }[] }; actor: Actor }) {
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <PRoom tone="soft" className="grid gap-4">
      <H level={3} sub="All rows become a project with the dependencies above; a single row posts on its own.">Post</H>
      <ActForm gate={canAct} action={postPlanAction} submit="Post" tone="brand" className="grid md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
        <input type="hidden" name="planId" value={plan.id} />
        <Field label="Project title"><Input name="title" defaultValue={plan.objective.slice(0, 160)} maxLength={160} /></Field>
        <Field label="Deadline for every job (optional)"><Input name="deadline" type="datetime-local" /></Field>
        <Field label="Funds are held"><Select name="hold" defaultValue="on_accept"><option value="on_accept">when somebody accepts</option><option value="on_post">from posting</option><option value="none">not held</option></Select></Field>
        <Field label="Who can see the jobs"><Select name="visibility" defaultValue="public"><option value="public">everyone</option><option value="members">members only</option></Select></Field>
        <div className="md:col-span-3 flex gap-2 flex-wrap text-[12.5px]">{plan.rows.map((r) => <label key={r.seq} title={r.title} className="inline-flex gap-1.5 items-center rounded-full bg-surface px-3 h-8"><input type="checkbox" name="seqs" value={r.seq} defaultChecked /> {r.seq}</label>)}<span className="self-center">untick to leave a row out</span></div>
      </ActForm>
    </PRoom>
  );
}
