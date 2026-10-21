// Post (legacy/src/app/make "Post the block"): the rows ticked become jobs; two or more become a project with the dependencies
// above, a single row posts on its own. The same fields the act has always read: title, deadline, when funds are held, who
// sees the jobs, which rows go.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { PRoom, H } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { postPlanAction } from "@/app/_actions/studio";
import { PickRows } from "./PickRows";

type Row = { seq: number; title: string; price: bigint | null; currency: string; postedJobId?: string | null };

export function PlanPost({ plan, actor }: { plan: { id: string; objective: string; rows: Row[] }; actor: Actor }) {
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  return (
    <PRoom tone="soft" className="grid gap-5">
      <H level={3} sub="Ticked rows go on the market as they were last saved. Two or more become a project, each waiting on the rows before it.">Post all or some</H>
      <ActForm gate={canAct} action={postPlanAction} submit="Post" tone="brand"
        after={<Link href="/premium" className="text-[12.5px] font-semibold text-ink-2 underline">Open-job caps by plan</Link>} /* the cap refusal names Premium; the link lives here, not in the sentence */
        className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-start">
        <input type="hidden" name="planId" value={plan.id} />
        <PickRows rows={plan.rows.map((r) => ({ seq: r.seq, title: r.title, price: r.price === null || r.price === undefined ? null : r.price.toString(), currency: r.currency, posted: !!r.postedJobId }))} />
        <div className="grid gap-3">
          <Field label="Project title"><Input name="title" defaultValue={plan.objective.slice(0, 160)} maxLength={160} className="bg-surface" /></Field>
          <Field label="Deadline for every job (optional)"><Input name="deadline" type="datetime-local" className="bg-surface" /></Field>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Funds are held"><Select name="hold" defaultValue="on_accept" className="bg-surface"><option value="on_accept">when somebody accepts</option><option value="on_post">from posting</option><option value="none">not held</option></Select></Field>
            <Field label="Who can see the jobs"><Select name="visibility" defaultValue="public" className="bg-surface"><option value="public">everyone</option><option value="members">members only</option></Select></Field>
          </div>
          {/* what goes out becomes this company's own trade, offered to it alone next time (client call 2026-10-19, item 34) */}
          <label className="flex items-start gap-2 text-[13px] cursor-pointer">
            <input type="checkbox" name="keep" defaultChecked className="mt-0.5 accent-[var(--color-brand-deep)]" />
            <span>Keep what I post as our trade for next time<span className="block text-[12px] text-ink-2">Offered to your company alone, by the project title; no prices are kept.</span></span>
          </label>
        </div>
      </ActForm>
    </PRoom>
  );
}
