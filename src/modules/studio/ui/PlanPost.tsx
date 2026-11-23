// Post (legacy/src/app/make "Post the block"): the rows ticked become jobs; two or more become a project with the dependencies
// above, a single row posts on its own. The same fields the act has always read: title, deadline, when funds are held, who
// sees the jobs, which rows go.
import Link from "next/link";
import type { Actor } from "@/core/session";
import { allowed } from "@/core/authz";
import { Field, Input, Select } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { postPlanAction } from "@/app/_actions/studio";
import { PickRows } from "./PickRows";
import { RAISE_FEE } from "@/modules/agent/ui/BrickParts";
import { capWord } from "@/core/plan-shape";
import { headline } from "@/core/text";

type Row = { seq: number; title: string; price: bigint | null; currency: string; fieldId?: string; postedJobId?: string | null };

type Room = { plan: string; open: number; maxOpen: number; projects: number; maxProjects: number; maxRows: number };

/** The plan's caps said before Post, not only in its refusal (legacy MakeDesk): open jobs, and whether a new project fits. */
function Gates({ room, left, makesProject }: { room: Room; left: number; makesProject: boolean }) {
  const fit = Math.max(0, room.maxOpen - room.open);
  const notes: { tone: string; text: React.ReactNode }[] = [];
  if (left > fit) notes.push({ tone: "var(--color-disputed)", text: <><b>{room.plan} allows {room.maxOpen} open jobs at once and you have {room.open} open,</b> so {fit === 0 ? "none" : fit} of these {left} fit{fit === 0 ? "s" : ""}. Post fewer rows, close some, or move up on <Link href="/premium" className="underline font-semibold">Plans</Link>.</> });
  if (makesProject && left > 1 && room.projects >= room.maxProjects) notes.push({ tone: "var(--color-open)", text: <><b>You run {room.projects} open project{room.projects === 1 ? "" : "s"} and {room.plan} allows {room.maxProjects}.</b> Two or more rows posted together make a project, so that would be refused. There is a way through: tick one row at a time. A single job is not a project and is not capped this way; you lose the order between them, and that is all you lose.</> });
  if (!notes.length) return <p className="text-[12.5px] text-ink-2">{Number.isFinite(room.maxOpen) ? `${room.plan} allows ${capWord(room.maxOpen)} open jobs at once` : `${room.plan} has no limit on open jobs`}; you have {room.open}, so {left === 1 ? "this one fits" : `all ${left} fit`}.</p>;
  return <div className="grid gap-2">{notes.map((n, i) => <p key={i} className="text-[13px] leading-[1.5] pl-3.5 max-w-[84ch]" style={{ boxShadow: `inset 3px 0 0 ${n.tone}` }}>{n.text}</p>)}</div>;
}

export function PlanPost({ plan, actor, room, hasProject, capitalWhy = null }: { plan: { id: string; objective: string; rows: Row[] }; actor: Actor; room: Room; hasProject: boolean; /** why this company may not post capital rows yet (client call 2026-11-07, P13) */ capitalWhy?: string | null }) {
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const left = plan.rows.filter((r) => !r.postedJobId).length;
  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        <h2 className="font-display font-[800] text-[22px] tracking-[-0.03em] leading-none">Post all or some</h2>
        <p className="text-[13px] text-ink-2 max-w-[70ch]">Ticked jobs go on the market as they were last saved. Two or more become a project, each waiting on the jobs before it.</p>
      </div>
      <Gates room={room} left={left} makesProject={!hasProject} />
      {plan.rows.length >= room.maxRows && <p className="text-[12.5px] text-ink-2">{room.plan} breaks a brief into at most {capWord(room.maxRows)} jobs, and this plan is at that; a bigger plan on <Link href="/premium" className="underline font-semibold">Plans</Link> takes more.</p>}
      <ActForm gate={canAct} action={postPlanAction} submit="Post" tone="brand"
        after={<Link href="/premium" className="text-[12.5px] font-semibold text-ink-2 underline">Open-job caps by plan</Link>} /* the cap refusal names Premium; the link lives here, not in the sentence */
        className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start">
        <input type="hidden" name="planId" value={plan.id} />
        <div className="rounded-[20px] bg-surface p-4 shadow-[var(--lift-1)] min-w-0"><PickRows rows={plan.rows.map((r) => ({ seq: r.seq, title: r.title, price: r.fieldId === "CP" ? RAISE_FEE.minor.toString() : r.price === null || r.price === undefined ? null : r.price.toString(), currency: r.fieldId === "CP" ? RAISE_FEE.currency : r.currency, posted: !!r.postedJobId, locked: r.fieldId === "CP" ? capitalWhy : null }))} /></div>
        <div className="grid gap-3 rounded-[20px] bg-surface p-4 shadow-[var(--lift-1)]">
          <Field label="Project title"><Input name="title" defaultValue={headline(plan.objective, 160)} maxLength={160} className="bg-paper" /></Field>
          <Field label="Deadline for every job (optional)"><Input name="deadline" type="datetime-local" className="bg-paper" /></Field>
          <div className="grid gap-3">
            <Field label="Funds are held"><Select name="hold" defaultValue="on_accept" className="bg-paper"><option value="on_accept">when somebody accepts</option><option value="on_post">from posting</option><option value="none">not held</option></Select></Field>
            <Field label="Who can see the jobs"><Select name="visibility" defaultValue="public" className="bg-paper"><option value="public">everyone</option><option value="members">members only</option></Select></Field>
          </div>
          {/* what goes out becomes this company's own trade, offered to it alone next time (client call 2026-10-19, item 34) */}
          <label className="flex items-start gap-2 text-[13px] cursor-pointer">
            <input type="checkbox" name="keep" defaultChecked className="mt-0.5 accent-[var(--color-brand-deep)]" />
            <span>Keep what I post as our trade for next time<span className="block text-[12px] text-ink-2">Offered to your company alone, by the project title; no prices are kept.</span></span>
          </label>
        </div>
      </ActForm>
    </div>
  );
}
