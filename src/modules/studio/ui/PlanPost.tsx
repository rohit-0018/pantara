// Post (legacy/src/app/make "Post the block"): the rows ticked become jobs; two or more become a project with the dependencies
// above, a single row posts on its own. The same fields the act has always read: title, deadline, when funds are held, who
// sees the jobs, which rows go; the four that are rarely changed wait folded, with their current choice said on the fold.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { PRoom, H } from "@/ui/proto";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { postPlanAction } from "@/app/_actions/studio";
import { PickRows } from "./PickRows";
import { capWord } from "@/core/plan-shape";

type Row = { seq: number; title: string; price: bigint | null; currency: string; postedJobId?: string | null };

type Room = { plan: string; open: number; maxOpen: number; projects: number; maxProjects: number; maxRows: number };

/** The plan's caps said before Post, not only in its refusal (legacy MakeDesk): open jobs, and whether a new project fits. */
function Gates({ room, left, makesProject }: { room: Room; left: number; makesProject: boolean }) {
  const fit = Math.max(0, room.maxOpen - room.open);
  const notes: { tone: string; text: React.ReactNode }[] = [];
  if (left > fit) notes.push({ tone: "var(--color-disputed)", text: <><b>{room.plan} allows {room.maxOpen} open jobs at once and you have {room.open} open,</b> so {fit === 0 ? "none" : fit} of these {left} fit{fit === 0 ? "s" : ""}. Post fewer, close some, or move up on <Link href="/premium" className="underline font-semibold">Plans</Link>.</> });
  if (makesProject && left > 1 && room.projects >= room.maxProjects) notes.push({ tone: "var(--color-open)", text: <><b>You run {room.projects} open project{room.projects === 1 ? "" : "s"} and {room.plan} allows {room.maxProjects}.</b> Two or more rows make a project, so post one row at a time: each goes out as a single job, without the order between them.</> });
  if (!notes.length) return <p className="text-[12.5px] text-ink-2">{Number.isFinite(room.maxOpen) ? `${room.plan} allows ${capWord(room.maxOpen)} open jobs at once` : `${room.plan} has no limit on open jobs`}; you have {room.open}, so {left === 1 ? "this one fits" : `all ${left} fit`}.</p>;
  return <div className="grid gap-2">{notes.map((n, i) => <p key={i} className="text-[13px] leading-[1.5] pl-3.5 max-w-[84ch]" style={{ boxShadow: `inset 3px 0 0 ${n.tone}` }}>{n.text}</p>)}</div>;
}

export function PlanPost({ plan, actor, room, hasProject }: { plan: { id: string; objective: string; rows: Row[] }; actor: Actor; room: Room; hasProject: boolean }) {
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const left = plan.rows.filter((r) => !r.postedJobId).length;
  return (
    <PRoom tone="soft" className="grid gap-4">
      <H level={3} sub="Ticked jobs go on the market as last saved. Two or more become a project, each waiting on the ones before.">Post</H>
      <Gates room={room} left={left} makesProject={!hasProject} />
      {plan.rows.length >= room.maxRows && <p className="text-[12.5px] text-ink-2">{room.plan} breaks a brief into at most {capWord(room.maxRows)} jobs, and this plan is at that; a bigger plan on <Link href="/premium" className="underline font-semibold">Plans</Link> takes more.</p>}
      <ActForm gate={canAct} action={postPlanAction} submit="Post" tone="brand"
        after={<Link href="/premium" className="text-[12.5px] font-semibold text-ink-2 underline">Open-job caps by plan</Link>} /* the cap refusal names Premium; the link lives here, not in the sentence */
        className="grid gap-4">
        <input type="hidden" name="planId" value={plan.id} />
        <PickRows rows={plan.rows.map((r) => ({ seq: r.seq, title: r.title, price: r.price === null || r.price === undefined ? null : r.price.toString(), currency: r.currency, posted: !!r.postedJobId }))} />
        <details className="text-[13px] rounded-[14px] bg-surface px-3.5 py-2.5">
          <summary className="cursor-pointer"><span className="font-semibold">Options</span><span className="text-ink-2"> · project “{plan.objective.slice(0, 40)}{plan.objective.length > 40 ? "…" : ""}”, no deadline, funds held when somebody accepts, seen by everyone, kept as your trade</span></summary>
          <div className="grid gap-3 pt-3 lg:grid-cols-2">
            <Field label="Project title"><Input name="title" defaultValue={plan.objective.slice(0, 160)} maxLength={160} className="bg-paper" /></Field>
            <Field label="Deadline for every job (optional)"><Input name="deadline" type="datetime-local" className="bg-paper" /></Field>
            <Field label="Funds are held"><Select name="hold" defaultValue="on_accept" className="bg-paper"><option value="on_accept">when somebody accepts</option><option value="on_post">from posting</option><option value="none">not held</option></Select></Field>
            <Field label="Who can see the jobs"><Select name="visibility" defaultValue="public" className="bg-paper"><option value="public">everyone</option><option value="members">members only</option></Select></Field>
            {/* what goes out becomes this company's own trade, offered to it alone next time (client call 2026-10-19, item 34) */}
            <label className="flex items-start gap-2 cursor-pointer lg:col-span-2">
              <input type="checkbox" name="keep" defaultChecked className="mt-0.5 accent-[var(--color-brand-deep)]" />
              <span>Keep what I post as our trade for next time<span className="block text-[12px] text-ink-2">Offered to your company alone, by the project title; no prices are kept.</span></span>
            </label>
          </div>
        </details>
      </ActForm>
    </PRoom>
  );
}
